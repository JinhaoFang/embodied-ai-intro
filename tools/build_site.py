"""
把手册整理成站点源文件，再交给 Zensical 生成网站。GitHub Actions 和本地预览都用它，规范见 docs/agents/guidelines.md。
用法：python3 tools/build_site.py            只整理到 build/site-src/（随后运行 zensical build 生成 build/site/）
      python3 tools/build_site.py --build    整理后直接调用 zensical build --clean --strict（有警告即失败；需要已安装 zensical）
      python3 tools/build_site.py --serve    整理后启动 zensical serve 本地预览（改了 docs/ 要重新运行本命令）

做什么
1. 复制 docs/ 到 build/site-src/，跳过只给维护者看的 docs/agents/ 和 docs/templates/。
2. 叠加 website/ 里只属于站点的文件：首页 index.md、样式、脚本、图标。
3. 改写链接：指向 docs/ 以外（experiments/、tools/、CHANGELOG.md 等）或指向被跳过目录的相对链接，
   改成 GitHub 仓库里的地址（文件用 blob，目录用 tree），这样站点上不会出现断链；docs/ 里的源文件不改。
"""

import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DOCS = ROOT / "docs"
WEBSITE = ROOT / "website"
OUT = ROOT / "build" / "site-src"
SKIP = ("agents", "templates")
REPO = "https://github.com/JinhaoFang/embodied-ai-intro"
BRANCH = "main"
LINK = re.compile(r"(!?\[[^\]]*\]\()([^)\s]+)(\))")


def published(path):
    try:
        rel = path.relative_to(DOCS)
    except ValueError:
        return False
    return not rel.parts or rel.parts[0] not in SKIP


def rewrite(md_source, text):
    def fix(m):
        target = m.group(2)
        if re.match(r"[a-z][a-z0-9+.-]*:", target) or target.startswith(("#", "/")):
            return m.group(0)
        path, _, anchor = target.partition("#")
        resolved = (md_source.parent / path).resolve()
        if published(resolved):
            return m.group(0)
        rel = resolved.relative_to(ROOT).as_posix()
        kind = "tree" if resolved.is_dir() else "blob"
        url = f"{REPO}/{kind}/{BRANCH}/{rel}" + (f"#{anchor}" if anchor else "")
        return f"{m.group(1)}{url}{m.group(3)}"

    out, fenced = [], False
    for line in text.split("\n"):
        if line.lstrip().startswith("```"):
            fenced = not fenced
        out.append(line if fenced else LINK.sub(fix, line))
    return "\n".join(out)


def stage():
    if OUT.exists():
        shutil.rmtree(OUT)
    for src in DOCS.rglob("*"):
        rel = src.relative_to(DOCS)
        if src.is_dir() or (rel.parts and rel.parts[0] in SKIP):
            continue
        dst = OUT / rel
        dst.parent.mkdir(parents=True, exist_ok=True)
        if src.suffix == ".md":
            dst.write_text(rewrite(src, src.read_text(encoding="utf-8")), encoding="utf-8")
        else:
            shutil.copy2(src, dst)
    for src in WEBSITE.rglob("*"):
        if src.is_file():
            dst = OUT / src.relative_to(WEBSITE)
            dst.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(src, dst)
    print(f"站点源文件已整理到 {OUT.relative_to(ROOT)}")


def main():
    stage()
    if "--build" in sys.argv:
        return subprocess.call(["zensical", "build", "--clean", "--strict"], cwd=ROOT)
    if "--serve" in sys.argv:
        return subprocess.call(["zensical", "serve"], cwd=ROOT)
    return 0


if __name__ == "__main__":
    sys.exit(main())
