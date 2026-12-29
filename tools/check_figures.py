"""
检查配图规范里能机械判断的规则，提交前由 tools/hooks/pre-commit 和 check_docs.py 一起运行。规范见 docs/agents/figures.md。
用法：python3 tools/check_figures.py            有问题时逐条打印“文件:行  问题”，并以 1 退出
      python3 tools/check_figures.py --rebuild  另外把全部代码生成图重画到临时目录，和 docs/assets 逐字节比较，
                                                找出“改了源文件或数据却没重画”的图（需要系统 Pango，否则文字测量不同）

检查项
1. 图片与图注：Markdown 里每张 docs/assets 下的图都要有替代文字（至少 8 个字），下一个非空行是图注
   “*图 N.M　结论句。……*”（全角空格），N.M 与文件名 fig-N-M-*.ext 一致；课程地图 fig-0-* 的图注以“*课程地图　”开头。
2. 编号顺序：章节文件 chN.md 里第 N 章自己的图按 N.1、N.2……的顺序首次出现，不跳号。
3. 正文引用：公开文档里每个“图 N.M”都要对应 docs/assets 里存在的 fig-N-M-* 文件。
4. 登记：docs/assets 下每个 fig-* 文件都至少被一篇公开文档引用，并在 docs/assets/FIGURES.md 里有一行。
5. SVG：代码生成的图（含生成说明注释）只用 tools/figstyle.py 允许的颜色，字号不小于 MIN_FONT，并有 <title> 和 <desc>。
"""

import re
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "docs" / "assets"
sys.path.insert(0, str(ROOT / "tools"))
import figstyle  # noqa: E402

IMAGE = re.compile(r"!\[([^\]]*)\]\(([^)\s]+)\)")
CAPTION = re.compile(r"^\*图 (\d+)\.(\d+)　\S.*\*$")
MAP_CAPTION = re.compile(r"^\*课程地图　\S.*\*$")
ASSET_NAME = re.compile(r"fig-(\d+)(?:-(\d+))?-[a-z0-9-]+\.(svg|png|jpg)$")
MENTION = re.compile(r"图 ?(\d+)\.(\d+)")
HEX = re.compile(r"#[0-9A-Fa-f]{6}\b")
FONT_SIZE = re.compile(r'font-size="([\d.]+)"')
GENERATED = "由 figures/ 或 experiments/ 中的源文件生成"


def public_markdown():
    names = ["README.md", "experiments/README.md"]
    files = [ROOT / n for n in names if (ROOT / n).exists()]
    return files + sorted((ROOT / "docs").rglob("*.md"))


def rel(path):
    return path.relative_to(ROOT).as_posix()


def strip_code(lines):
    inside = False
    for no, line in enumerate(lines, 1):
        if line.strip().startswith("```"):
            inside = not inside
            continue
        yield no, ("" if inside else line)


def check_markdown(errors):
    used = set()
    existing = {p.name for p in ASSETS.glob("fig-*")}
    for path in public_markdown():
        lines = path.read_text(encoding="utf-8").splitlines()
        chapter = re.match(r"ch(\d+)$", path.stem)
        own_seen = []
        for no, line in strip_code(lines):
            for m in IMAGE.finditer(line):
                target = m.group(2)
                if "assets/" not in target:
                    continue
                name = target.rsplit("/", 1)[-1]
                used.add(name)
                am = ASSET_NAME.match(name)
                if not am:
                    errors.append(f"{rel(path)}:{no}  图片文件名不符合 fig-N-M-名称：{name}")
                    continue
                if len(m.group(1).strip()) < 8:
                    errors.append(f"{rel(path)}:{no}  替代文字太短或缺失：{name}")
                nxt = next((lines[i] for i in range(no, len(lines)) if lines[i].strip()), "")
                if am.group(1) == "0":
                    if not MAP_CAPTION.match(nxt):
                        errors.append(f"{rel(path)}:{no}  课程地图下一行应是“*课程地图　……*”")
                    continue
                cm = CAPTION.match(nxt)
                if not cm:
                    errors.append(f"{rel(path)}:{no}  图片下一行应是图注“*图 N.M　结论句。……*”（全角空格）：{name}")
                    continue
                if (cm.group(1), cm.group(2)) != (am.group(1), am.group(2)):
                    errors.append(f"{rel(path)}:{no}  图注编号 {cm.group(1)}.{cm.group(2)} 与文件名 {name} 不一致")
                if chapter and int(am.group(1)) == int(chapter.group(1)) and int(am.group(2)) not in own_seen:
                    own_seen.append(int(am.group(2)))
            for m in MENTION.finditer(line):
                if not any(n.startswith(f"fig-{m.group(1)}-{m.group(2)}-") for n in existing):
                    errors.append(f"{rel(path)}:{no}  提到的 {m.group(0)} 在 docs/assets 里没有对应文件")
        if chapter and own_seen != list(range(1, len(own_seen) + 1)):
            errors.append(f"{rel(path)}  本章图的首次出现顺序应为 1、2、3……，现为 {own_seen}")
    return used


def check_registry(errors, used):
    registry = (ASSETS / "FIGURES.md").read_text(encoding="utf-8")
    for path in sorted(ASSETS.glob("fig-*")):
        if path.name not in used:
            errors.append(f"{rel(path)}  没有被任何公开文档引用")
        if path.name not in registry:
            errors.append(f"{rel(path)}  没有在 docs/assets/FIGURES.md 登记")


def check_svgs(errors):
    allowed = {c.upper() for c in figstyle.ALLOWED_COLORS}
    for path in sorted(ASSETS.glob("fig-*.svg")):
        text = path.read_text(encoding="utf-8")
        if GENERATED not in text:
            errors.append(f"{rel(path)}  不是由代码生成的（缺少生成说明注释）；结构图和数据图都要有源文件")
            continue
        bad = sorted({c.upper() for c in HEX.findall(text)} - allowed)
        if bad:
            errors.append(f"{rel(path)}  用了色板以外的颜色：{', '.join(bad)}")
        small = sorted({float(s) for s in FONT_SIZE.findall(text) if float(s) < figstyle.MIN_FONT})
        if small:
            errors.append(f"{rel(path)}  字号小于 {figstyle.MIN_FONT}：{small}")
        if "<title" not in text or "<desc" not in text:
            errors.append(f"{rel(path)}  缺少 <title> 或 <desc>")


def check_rebuild(errors):
    with tempfile.TemporaryDirectory() as tmp:
        res = subprocess.run([sys.executable, "-I", str(ROOT / "figures" / "build.py"), tmp], capture_output=True, text=True)
        if res.returncode != 0:
            errors.append("figures/build.py 失败：\n" + res.stdout + res.stderr)
            return
        for new in sorted(Path(tmp).glob("*.svg")):
            old = ASSETS / new.name
            if not old.exists():
                errors.append(f"docs/assets/{new.name}  构建会生成这张图，但仓库里没有")
            elif old.read_bytes() != new.read_bytes():
                errors.append(f"docs/assets/{new.name}  与重新构建的结果不同：改了源文件或数据后没有运行 figures/build.py")


def main():
    errors = []
    used = check_markdown(errors)
    check_registry(errors, used)
    check_svgs(errors)
    if "--rebuild" in sys.argv:
        check_rebuild(errors)
    for e in errors:
        print(e)
    if errors:
        print(f"\ncheck_figures：{len(errors)} 个问题", file=sys.stderr)
        return 1
    print("check_figures：通过")
    return 0


if __name__ == "__main__":
    sys.exit(main())
