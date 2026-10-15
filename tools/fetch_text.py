"""
抓取网页或原始文件并转成纯文本，用来读一手来源的原文（版本号、日期、数字、引文），不要用网页转述代替。
用法：
  python3 tools/fetch_text.py URL                               打印全文纯文本
  python3 tools/fetch_text.py URL -k 关键词 [-k 关键词 ...] [-w 300]  只打印每个关键词附近的原文（不区分大小写），找不到时打印 NOT FOUND
  python3 tools/fetch_text.py URL --raw                         不去 HTML 标签（Markdown、JSON、源码）
  python3 tools/fetch_text.py URL -o 文件                       另存一份原始内容（放 scratchpad，不要写进仓库）
用 curl 抓取：跟随跳转、浏览器 UA、单次超时 90 秒、失败重试 3 次。HTML 去掉 script、style 和标签，按段落换行。
GitHub 上的版本、标签、目录优先用 api.github.com，源码用 raw.githubusercontent.com，比网页稳定。
"""

import argparse
import html
import re
import subprocess
import sys


def fetch(url):
    for _ in range(3):
        r = subprocess.run(
            ["curl", "-sL", "-A", "Mozilla/5.0", "--max-time", "90", url],
            capture_output=True,
        )
        if r.returncode == 0 and r.stdout:
            return r.stdout.decode("utf-8", "replace")
    return ""


def to_text(body):
    body = re.sub(r"<script.*?</script>|<style.*?</style>", "", body, flags=re.S | re.I)
    body = re.sub(r"<br\s*/?>|</(p|li|h\d|div|tr|pre|section|article)>", "\n", body, flags=re.I)
    body = html.unescape(re.sub(r"<[^>]+>", " ", body))
    lines = (re.sub(r"[ \t\r\f\v]+", " ", l).strip() for l in body.splitlines())
    return "\n".join(l for l in lines if l)


def main():
    p = argparse.ArgumentParser(description="抓取网页原文并转成纯文本")
    p.add_argument("url")
    p.add_argument("-k", "--keyword", action="append", default=[])
    p.add_argument("-w", "--width", type=int, default=300)
    p.add_argument("--raw", action="store_true")
    p.add_argument("-o", "--output")
    a = p.parse_args()

    body = fetch(a.url)
    if not body:
        print(f"抓取失败：{a.url}", file=sys.stderr)
        return 1
    if a.output:
        with open(a.output, "w", encoding="utf-8") as f:
            f.write(body)
    text = body if a.raw else to_text(body)
    if not a.keyword:
        print(text)
        return 0
    flat = re.sub(r"\s+", " ", text)
    low = flat.lower()
    print(f"=== {a.url}（{len(flat)} 字符）")
    for k in a.keyword:
        i = low.find(k.lower())
        if i < 0:
            print(f"[{k}] NOT FOUND")
        else:
            print(f"[{k}] …{flat[max(0, i - a.width // 3):i + a.width]}…")
    return 0


if __name__ == "__main__":
    sys.exit(main())
