"""
检查公开文档里能机械判断的规则，提交前由 tools/hooks/pre-commit 自动运行。
启用钩子（每个克隆执行一次）：git config core.hooksPath tools/hooks
用法：python3 tools/check_docs.py        有问题时逐条打印“文件:行  问题”，并以 1 退出

检查项
1. 本地链接与路径：Markdown 链接、反引号里带 / 的仓库路径、.agent-learning.json 的 paths 都必须存在。
   CHANGELOG.md 是历史记录，不检查。.learning/、.agents/、.claude/ 不进 Git，克隆里没有这些目录时跳过对它们的检查。
2. 小节号引用：“第 N 节”“第 2、3、9 节”“N.M 节”“§N”必须对应章节里真实存在的标题。
   章节文件里不带“第 N 章”的引用指本章；experiments/chNN_*.py 里的引用指第 NN 章；其他文件只检查带“第 N 章”的引用。
   同一句里前面出现过“第 N 章”的引用（例如“第 1 章 3.4 节和 7.3、7.4 节”）沿用那一章。
   同一句里前面有斜体书名（例如 *Modern Robotics* 第 8 章、11.4 节）的引用指外部书籍，跳过。
   “附录 A 第 3 节”指 docs/chapters/appendix-a.md 的第 3 节；附录文件里不带前缀的引用指本附录。
3. 章节结构（仍是骨架、含“_待写_”的章节跳过）：
   题目不是必需项；以“必做”开头的小标题最多一个，有“自测题”或“必做”就要有“参考答案”一节；
   正文没有行内证据标注：[S]、[R]、[?]、[R12] 这类方括号来源编号。
"""

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

NUM = r"\d+(?:\.\d+)?"
SEP = r" ?[、和与及] ?"
REF = re.compile(
    rf"(?:(?:第 ?(?P<ch>\d+) ?章|附录 ?(?P<app>[A-Z])) ?(?:的 ?)?)?"
    rf"(?:第 ?(?P<list1>{NUM}(?:{SEP}{NUM})*) ?节"
    rf"|(?P<list2>\d+\.\d+(?:{SEP}{NUM})*) ?节"
    rf"|§ ?(?P<sec>{NUM}))"
)
HEADING = re.compile(r"^#{2,4} (?:[A-Z]\. )?(\d+(?:\.\d+)?)[.\s]")
ITALIC_TITLE = re.compile(r"(?<!\*)\*(?!\*)[^*\n]+(?<!\*)\*(?!\*)[^。；]*$")
SENTENCE_BREAK = re.compile(r"[。；]|本章")
INLINE_MARK = re.compile(r"\[(?:S|R|\?)\]|\[R\d+\]")
MD_LINK = re.compile(r"\]\(([^)\s]+)\)")
CODE_PATH = re.compile(r"`([^`\s]+/[^`\s]*)`")
LOCAL_ONLY = (".learning/", ".agents/", ".claude/")
PATH_PREFIXES = ("docs/", "experiments/", "tools/") + LOCAL_ONLY


def public_markdown():
    names = ["README.md", "AGENTS.md", "CONTRIBUTING.md", "experiments/README.md"]
    files = [ROOT / n for n in names if (ROOT / n).exists()]
    return files + sorted((ROOT / "docs").rglob("*.md"))


def rel(path):
    return path.relative_to(ROOT).as_posix()


def check_paths(errors):
    for path in public_markdown():
        for no, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
            for m in MD_LINK.finditer(line):
                target = m.group(1).split("#")[0]
                if not target or re.match(r"[a-z][a-z0-9+.-]*:", target):
                    continue
                if not (path.parent / target).exists():
                    errors.append(f"{rel(path)}:{no}  链接指向不存在的路径：{target}")
            for m in CODE_PATH.finditer(line):
                target = m.group(1).split("#")[0].split(":")[0]
                if not target.startswith(PATH_PREFIXES) or re.search(r"[<>*{}]|NN|\.\.\.", target):
                    continue
                if target.startswith(LOCAL_ONLY) and not (ROOT / target.split("/")[0]).exists():
                    continue
                if not (ROOT / target).exists():
                    errors.append(f"{rel(path)}:{no}  提到的仓库路径不存在：{target}")
    config = json.loads((ROOT / ".agent-learning.json").read_text(encoding="utf-8"))
    for key, value in config.get("paths", {}).items():
        if value.startswith(LOCAL_ONLY) and not (ROOT / value.split("/")[0]).exists():
            continue
        if not (ROOT / value).exists():
            errors.append(f".agent-learning.json  paths.{key} 指向不存在的路径：{value}")


def chapter_headings():
    result = {}
    for path in (ROOT / "docs" / "chapters").rglob("*.md"):
        key = own_chapter(path)
        if key is None:
            continue
        result[key] = {m.group(1) for line in path.read_text(encoding="utf-8").splitlines() if (m := HEADING.match(line))}
    return result


def own_chapter(path):
    a = re.match(r"docs/chapters/appendix-([a-z])\.md$", rel(path))
    if a:
        return a.group(1).upper()
    pilot = re.match(r"docs/chapters/pilot/ch(\d+)\.md$", rel(path))
    if pilot:
        return f"pilot-{int(pilot[1])}"
    m = re.match(r"docs/chapters/ch(\d+)\.md$", rel(path)) or re.match(r"experiments/ch(\d+)_", rel(path))
    return int(m.group(1)) if m else None


def check_section_refs(errors):
    headings = chapter_headings()
    files = public_markdown() + sorted((ROOT / "experiments").glob("ch*_*.py"))
    for path in files:
        default_ch = own_chapter(path)
        for no, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
            last_ch, last_end = None, 0
            for m in REF.finditer(line):
                before = line[:m.start()]
                named = m.group("ch") or m.group("app")
                if m.group("ch") and ITALIC_TITLE.search(before):
                    continue
                if named:
                    ch = int(m.group("ch")) if m.group("ch") else m.group("app")
                    if isinstance(ch, int) and str(default_ch).startswith("pilot-"):
                        ch = f"pilot-{ch}"
                elif last_ch is not None and not SENTENCE_BREAK.search(line[last_end:m.start()]):
                    ch = last_ch
                else:
                    ch = default_ch
                    if ITALIC_TITLE.search(before):
                        continue
                if ch is None:
                    continue
                if named:
                    last_ch, last_end = ch, m.end()
                raw = m.group("list1") or m.group("list2") or m.group("sec")
                for sec in re.split(SEP, raw):
                    name = f"附录 {ch}" if isinstance(ch, str) else f"第 {ch} 章"
                    if str(ch).startswith("pilot-"):
                        name = f"新版第 {ch[6:]} 章"
                    if ch not in headings:
                        errors.append(f"{rel(path)}:{no}  引用了不存在的{name}")
                    elif sec not in headings[ch]:
                        errors.append(f"{rel(path)}:{no}  {name}没有 {sec} 节：{m.group(0)}")


def section(lines, title):
    start = next((i for i, l in enumerate(lines) if re.match(rf"^## \d+\. {title}", l)), None)
    if start is None:
        return None
    end = next((i for i in range(start + 1, len(lines)) if lines[i].startswith("## ")), len(lines))
    return lines[start + 1:end]


def check_chapters(errors):
    for path in sorted((ROOT / "docs" / "chapters").rglob("ch[0-9]*.md")):
        text = path.read_text(encoding="utf-8")
        if "_待写_" in text:
            continue
        lines = text.splitlines()
        tests = section(lines, "自测题")
        if tests is not None and not any(re.match(r"^\d+\. ", l) for l in tests):
            errors.append(f"{rel(path)}  “自测题”一节里没有题目")
        count = sum(bool(re.match(r"^#{3,4} 必做", l)) for l in lines)
        if count > 1:
            errors.append(f"{rel(path)}  以“必做”开头的小标题最多 1 个，现有 {count} 个")
        if (tests is not None or count) and section(lines, "参考答案") is None:
            errors.append(f"{rel(path)}  有题目却缺少“参考答案”一节")
        for no, line in enumerate(lines, 1):
            for m in INLINE_MARK.finditer(line):
                errors.append(f"{rel(path)}:{no}  正文里有行内证据标注 {m.group(0)}，核验状态记在 docs/resources.md")


def main():
    errors = []
    check_paths(errors)
    check_section_refs(errors)
    check_chapters(errors)
    for e in errors:
        print(e)
    if errors:
        print(f"\ncheck_docs：{len(errors)} 个问题", file=sys.stderr)
        return 1
    print("check_docs：通过")
    return 0


if __name__ == "__main__":
    sys.exit(main())
