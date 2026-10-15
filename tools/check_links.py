"""
检查 Markdown 文件里的外部链接能否打开。需要联网，所以不在提交钩子里运行；发布章节前或改了资料索引后手动运行。
用法：python3 tools/check_links.py [文件 ...]      不给文件时检查 docs/ 下全部 Markdown
做法：去重后用 curl 并行请求（8 路，跟随跳转，单次超时 60 秒，连不上或 5xx 时重试 2 次），打印状态码不是 2xx/3xx 的链接和它们出现的位置；全部正常时以 0 退出。
已知限制：少数站点对脚本返回 403（例如 projects.blender.org 的网页），这类结果要在浏览器里人工确认，或改用该站的 API 地址。
"""

import concurrent.futures as cf
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
URL = re.compile(r"https?://[^\s)\]>\"'`，。；、）】」]+")


def status(url):
    code = "000"
    for _ in range(3):
        r = subprocess.run(
            ["curl", "-sL", "-o", "/dev/null", "-w", "%{http_code}", "-A", "Mozilla/5.0", "--max-time", "60", url],
            capture_output=True, text=True,
        )
        code = r.stdout.strip() or "000"
        if code != "000" and not code.startswith("5"):
            break
    return url, code


def main():
    files = [Path(f) for f in sys.argv[1:]] or sorted((ROOT / "docs").rglob("*.md"))
    where = {}
    for path in files:
        for no, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
            for m in URL.finditer(line):
                url = m.group(0).rstrip(".,:;")
                where.setdefault(url, []).append(f"{path}:{no}")
    with cf.ThreadPoolExecutor(8) as pool:
        results = sorted(pool.map(status, where))
    bad = [(u, c) for u, c in results if not c.startswith(("2", "3"))]
    for url, code in bad:
        print(f"{code}  {url}\n      {', '.join(where[url][:3])}")
    print(f"\n共 {len(results)} 个链接，{len(bad)} 个打不开", file=sys.stderr)
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
