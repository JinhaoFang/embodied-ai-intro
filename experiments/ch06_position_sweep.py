#!/usr/bin/env python3
# 第 6 章：方块初始位置扫描与成功率统计（手册仓库原创，仅依赖 Python 3 标准库）。
#
# 做什么：按随机种子（或网格）生成 N 个方块初始位置，每个位置调用一次第 5 章的
# ch05_pick_place_variants.py（每局一个新的 Isaac Sim 进程，从头开始跑），从它打印的
# "[w05]" 行解析结果，每局写一行 CSV。其他条件（控制器、放置目标、物理设置、判分）全部不变。
#
# 运行（Windows，在 Isaac Sim 安装目录下，用 Isaac Sim 自带的 Python 即可）：
#   python.bat <仓库>\experiments\ch06_position_sweep.py run --isaac-python <安装目录>\python.bat
#       --script <仓库>\experiments\ch05_pick_place_variants.py
#       --seed 0 --n 50 --x 0.30 0.60 --y -0.20 0.20 --out results.csv [--log-dir 目录]
#   python3 ch06_position_sweep.py summary results.csv [更多 CSV] [--fixed]
# 子命令：
#   run      逐局运行并追加写 CSV。中断后用同一条命令重跑即可续上：已完整记录、且位置与本次计划一致的局会跳过；
#            位置对不上（换了种子、范围或 --from 文件）时拒绝续跑；末尾写坏的行（空字节、字段不全）会被丢弃后重跑。
#            无效局（RESULT ERROR 或没有结果）的 reason 记下退出码和输出的最后一行；完整输出请用 --log-dir 保存。
#   plan     只打印将要运行的位置，不运行
#   summary  统计成功率、Wilson 95% 区间、按关 / 阶段分类的失败。区间假设每局的位置是独立随机抽出来的；
#            网格或照搬旧位置的结果加 --fixed，只报通过比例，不报区间
#   figure   画俯视图：每个 --panel 一个面板，标出机器人底座、放置目标、抽样矩形和每局结果（SVG，样式来自 tools/figstyle.py）
#            python3 ch06_position_sweep.py figure out.svg --panel a.csv 标题 [x0 x1 y0 y1] [--panel b.csv 标题 ...]
#                [--title 结论句 --subtitle 读法 --evidence 证据标签]；图 6.2、6.3 的完整参数见 figures/build.py
# 位置：--seed S --n N 在矩形 --x、--y 内均匀抽样（坐标取到毫米）；或 --grid NX NY 取等距网格；
#       或 --from 旧结果.csv [--where-phase 阶段名]：照搬旧结果里的位置（可只取在该阶段失败的局），用于消融重跑。
# --extra 之后的参数原样传给第 5 章脚本，例如 --extra --timeout-scale 3。
# --wsl-cmd：从 WSL 调用 Windows 的 Isaac Sim 时使用，此时 --isaac-python 与 --script 写 Windows 路径。
# 同一个种子、同样的 --n 和范围，总是得到同样的位置序列；局号 i 的位置只取决于种子和 i。

from __future__ import annotations

import argparse
import csv
import math
import os
import random
import re
import subprocess
import sys
import time

FIELDS = [
    "index", "x", "y", "result", "gate", "phase", "reason",
    "done_step", "settle_step", "final_x", "final_y", "final_z", "seconds",
]
PICK_Z = 0.025
PLACE = (0.45, 0.35)


def positions(args) -> list[tuple[float, float]]:
    if args.source:
        with open(args.source, newline="", encoding="utf-8") as f:
            rows = [r for r in csv.DictReader(f) if not args.where_phase or r["phase"] == args.where_phase]
        return [(float(r["x"]), float(r["y"])) for r in rows]
    if args.grid:
        nx, ny = args.grid
        xs = [args.x[0] + (args.x[1] - args.x[0]) * i / max(nx - 1, 1) for i in range(nx)]
        ys = [args.y[0] + (args.y[1] - args.y[0]) * j / max(ny - 1, 1) for j in range(ny)]
        return [(round(x, 3), round(y, 3)) for x in xs for y in ys]
    rng = random.Random(args.seed)
    return [(round(rng.uniform(*args.x), 3), round(rng.uniform(*args.y), 3)) for _ in range(args.n)]


def command(args, x: float, y: float) -> tuple[list[str], str | None]:
    extra = ["--headless", "--test", "--pick", f"{x:.3f}", f"{y:.3f}", f"{PICK_Z:.3f}"] + args.extra
    if args.wsl_cmd:
        folder, exe = args.isaac_python.rsplit("\\", 1)
        line = f"cd /d {folder} && {exe} {args.script} " + " ".join(extra)
        return ["/mnt/c/Windows/System32/cmd.exe", "/c", line], None
    return [args.isaac_python, args.script] + extra, os.path.dirname(os.path.abspath(args.isaac_python))


def parse(lines: list[str]) -> dict:
    row = {"result": "ERROR", "gate": "", "phase": "", "reason": "", "done_step": "", "settle_step": "",
           "final_x": "", "final_y": "", "final_z": ""}
    vec = r"\((-?[\d.]+), (-?[\d.]+), (-?[\d.]+)\)"
    for line in lines:
        if m := re.search(r"step=(\d+) .*gate 1 passed", line):
            row["done_step"] = m.group(1)
        if m := re.search(r"step=(\d+) .*gate 3 passed.* at " + vec, line):
            row["settle_step"] = m.group(1)
            row["final_x"], row["final_y"], row["final_z"] = m.group(2, 3, 4)
        if m := re.search(r"phase (\w+) -> (\w+)", line):
            row["phase"] = m.group(2)
        if "RESULT SUCCESS" in line:
            row["result"] = "SUCCESS"
        elif m := re.search(r"RESULT FAIL gate=(\w+) reason=(.*)", line):
            row["result"], row["gate"], row["reason"] = "FAIL", m.group(1), m.group(2).strip()
            if t := re.match(r"(\w+) timed out", row["reason"]):
                row["phase"] = t.group(1)
            if c := re.search(r"cube at " + vec, row["reason"]):
                row["final_x"], row["final_y"], row["final_z"] = c.group(1, 2, 3)
    if row["result"] == "SUCCESS":
        row["phase"] = ""
    return row


def read_rows(path: str) -> list[dict]:
    with open(path, encoding="utf-8", errors="replace") as f:
        text = f.read().replace("\x00", "")
    return list(csv.DictReader(text.splitlines()))


def complete(row: dict) -> bool:
    return (row.get("result") in ("SUCCESS", "FAIL", "ERROR") and row.get("seconds") not in (None, "")
            and None not in row and str(row.get("index", "")).isdigit())


def run(args) -> None:
    plan = positions(args)
    done = set()
    if os.path.exists(args.out):
        rows = read_rows(args.out)
        kept = [r for r in rows if complete(r)]
        for r in kept:
            index = int(r["index"])
            if index >= len(plan) or (r["x"], r["y"]) != (f"{plan[index][0]:.3f}", f"{plan[index][1]:.3f}"):
                sys.exit(f"{args.out} 第 {index} 局的位置 ({r['x']}, {r['y']}) 与本次计划不一致，拒绝续跑；请换一个输出文件")
        if len(kept) != len(rows) or rows and len(rows[0]) != len(FIELDS):
            with open(args.out, "w", newline="", encoding="utf-8") as f:
                writer = csv.DictWriter(f, fieldnames=FIELDS)
                writer.writeheader()
                writer.writerows(kept)
            print(f"dropped {len(rows) - len(kept)} incomplete row(s) from {args.out}", flush=True)
        done = {int(r["index"]) for r in kept}
    new_file = not os.path.exists(args.out)
    if args.log_dir:
        os.makedirs(args.log_dir, exist_ok=True)
    with open(args.out, "a", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=FIELDS)
        if new_file:
            writer.writeheader()
        for index, (x, y) in enumerate(plan):
            if index in done:
                continue
            cmd, cwd = command(args, x, y)
            start = time.time()
            proc = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True, errors="replace")
            seconds = round(time.time() - start)
            output = proc.stdout + proc.stderr
            if args.log_dir:
                with open(os.path.join(args.log_dir, f"{index:03d}.log"), "w", encoding="utf-8") as log:
                    log.write(output)
            row = parse([line for line in output.splitlines() if "[w05]" in line])
            if row["result"] == "ERROR":
                tail = next((line.strip() for line in reversed(output.splitlines()) if line.strip()), "")
                row["reason"] = f"exit={proc.returncode}; {tail[:200]}"
            row.update(index=index, x=f"{x:.3f}", y=f"{y:.3f}", seconds=seconds)
            writer.writerow(row)
            f.flush()
            print(f"{index:3d} ({x:.3f}, {y:.3f}) {row['result']:7s} {row['gate']:10s} {row['phase']:15s} {seconds}s",
                  flush=True)


def wilson(k: int, n: int, z: float = 1.959964) -> tuple[float, float]:
    if n == 0:
        return 0.0, 1.0
    p = k / n
    centre = (p + z * z / (2 * n)) / (1 + z * z / n)
    half = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / (1 + z * z / n)
    return max(0.0, centre - half), min(1.0, centre + half)


def summary(args) -> None:
    for path in args.csv:
        rows = read_rows(path)
        valid = [r for r in rows if r["result"] in ("SUCCESS", "FAIL")]
        k = sum(r["result"] == "SUCCESS" for r in valid)
        n = len(valid)
        print(f"{path}: {len(rows)} runs, {n} valid (excluded {len(rows) - n} ERROR)")
        for r in rows:
            if r["result"] not in ("SUCCESS", "FAIL"):
                print(f"  invalid #{r['index']}: {r['reason']}")
        if n and args.fixed:
            print(f"  success {k}/{n} = {k / n:.1%} (fixed positions: no interval)")
        elif n:
            lo, hi = wilson(k, n)
            print(f"  success {k}/{n} = {k / n:.1%}, Wilson 95% [{lo:.1%}, {hi:.1%}] (assumes independently sampled positions)")
        failures: dict[str, int] = {}
        for r in valid:
            if r["result"] == "FAIL":
                key = f"gate={r['gate']}" + (f" phase={r['phase']}" if r["gate"] == "controller" else "")
                failures[key] = failures.get(key, 0) + 1
        for key, count in sorted(failures.items(), key=lambda kv: -kv[1]):
            print(f"  {count:3d}  {key}")


def figure(args) -> None:
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "tools"))
    import figstyle as fs
    panels = []
    for spec in args.panel:
        if len(spec) not in (2, 6):
            sys.exit("--panel 需要：CSV 标题 [x0 x1 y0 y1]")
        rect = tuple(float(v) for v in spec[2:]) if len(spec) == 6 else None
        panels.append((spec[1], rect, read_rows(spec[0])))
    x0, x1, y0, y1 = -0.08, 0.92, -0.52, 0.52
    scale, pad, gap = 380.0, 24, 40
    pw, ph = (y1 - y0) * scale, (x1 - x0) * scale
    width = int(pad * 2 + pw * len(panels) + gap * (len(panels) - 1))
    legend = [("success", "成功"), ("fail", "失败：APPROACH_PICK 超时"), ("fail_other", "失败：其他阶段或其他关")]
    rows_of_legend = 1 if len(panels) > 1 else 2
    top = 150
    height = int(top + ph + 40 + 26 * rows_of_legend + 86)
    name = os.path.splitext(os.path.basename(args.out))[0]
    totals = []
    for title, _, rows in panels:
        valid = [r for r in rows if r["result"] in ("SUCCESS", "FAIL")]
        totals.append(f"{title}：成功 {sum(r['result'] == 'SUCCESS' for r in valid)} / 有效 {len(valid)} 局")
    f = fs.Figure(name, width, height, title=args.title, subtitle=args.subtitle, evidence=args.evidence,
                  alt=(args.alt or "") + "；".join(totals) + "。")
    env = fs.ROLES["env"][1]
    for i, (title, rect, rows) in enumerate(panels):
        left = pad + i * (pw + gap)

        def P(x, y, left=left):
            return left + (y1 - y) * scale, top + (x1 - x) * scale

        valid = [r for r in rows if r["result"] in ("SUCCESS", "FAIL")]
        k = sum(r["result"] == "SUCCESS" for r in valid)
        f.text(left + pw / 2, top - 40, title, 15, fs.INK, "middle", bold=True, avail=pw)
        f.text(left + pw / 2, top - 18, f"成功 {k} / 有效 {len(valid)} 局", 13, fs.INK_2, "middle")
        f.back.append(f'<rect x="{left:.1f}" y="{top}" width="{pw:.1f}" height="{ph:.1f}" fill="{fs.PANEL}" stroke="{fs.RULE}" stroke-width="1"/>')
        f.back.append(f'<clipPath id="c{name}{i}"><rect x="{left:.1f}" y="{top}" width="{pw:.1f}" height="{ph:.1f}"/></clipPath>')
        cx, cy = P(0, 0)
        for r in (0.3, 0.6, 0.855):
            f.back.append(f'<path d="M{cx - r * scale:.1f},{cy:.1f} A{r * scale:.1f},{r * scale:.1f} 0 0 1 {cx + r * scale:.1f},{cy:.1f}" '
                          f'fill="none" stroke="{fs.INK_3}" stroke-width="1" stroke-dasharray="3 5" clip-path="url(#c{name}{i})"/>')
            f.text(cx + 4, cy - r * scale - 4, f"{r:g} m", 12, fs.INK_3, layer="back")
        for gx in (0.0, 0.2, 0.4, 0.6, 0.8):
            _, ay = P(gx, y1)
            f.text(left + 4, ay + 4, f"x={gx:.1f}", 12, fs.INK_3, layer="back")
        for gy in (-0.4, -0.2, 0.0, 0.2, 0.4):
            ax, ay = P(x0, gy)
            f.text(ax, ay + 18, f"y={gy:+.1f}" if gy else "y=0", 12, fs.INK_3, "middle", layer="back")
        f.body.append(f'<rect x="{cx - 9:.1f}" y="{cy - 9:.1f}" width="18" height="18" fill="{fs.INK_2}"/>')
        f.text(cx, cy - 16, "机器人底座", 12, fs.INK, "middle", halo=True)
        if rect:
            ax, ay = P(rect[1], rect[3])
            bx, by = P(rect[0], rect[2])
            f.body.append(f'<rect x="{ax:.1f}" y="{ay:.1f}" width="{bx - ax:.1f}" height="{by - ay:.1f}" fill="none" '
                          f'stroke="{fs.INK_2}" stroke-width="1.5" stroke-dasharray="6 4"/>')
        tx, ty = P(*PLACE)
        f.body.append(f'<rect x="{tx - 11:.1f}" y="{ty - 11:.1f}" width="22" height="22" fill="none" stroke="{env}" stroke-width="2.5"/>')
        for row in rows:
            px, py = P(float(row["x"]), float(row["y"]))
            if row["result"] == "SUCCESS":
                f.outcome(px, py, "success", 5)
            elif row["result"] == "FAIL":
                f.outcome(px, py, "fail" if row["phase"] == "APPROACH_PICK" else "fail_other", 5)
            else:
                f.dot(px, py, 5, fs.INK_3, hollow=True)
    ly = top + ph + 50
    x = pad
    items = [(kind, label) for kind, label in legend]
    for j, (kind, label) in enumerate(items):
        need = 22 + fs.text_width(label, 13) + 26
        if x > pad and x + need > width - pad:
            x, ly = pad, ly + 26
        f.outcome(x + 8, ly - 4, kind, 5)
        f.text(x + 22, ly + 1, label, 13, fs.INK_2)
        x += need
    extra = [("target", "放置目标 (0.45, 0.35)")] + ([("range", "抽样范围")] if any(rect for _, rect, _ in panels) else [])
    for kind, label in extra:
        need = 26 + fs.text_width(label, 13) + 26
        if x > pad and x + need > width - pad:
            x, ly = pad, ly + 26
        if kind == "target":
            f.front.append(f'<rect x="{x + 2}" y="{ly - 10}" width="12" height="12" fill="none" stroke="{env}" stroke-width="2"/>')
        else:
            f.front.append(f'<path d="M{x},{ly - 4} L{x + 18},{ly - 4}" stroke="{fs.INK_2}" stroke-width="1.5" stroke-dasharray="6 4"/>')
        f.text(x + 24, ly + 1, label, 13, fs.INK_2)
        x += need
    f.text(pad, ly + 26, "俯视图，单位米；机器人朝上方（+x）伸手。\n虚线圆弧 0.855 m 是 Franka 标称的法兰最大伸展距离。", 12, fs.INK_2,
           avail=width - 2 * pad)
    f.save(os.path.dirname(os.path.abspath(args.out)))


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="cmd", required=True)
    for name in ("run", "plan"):
        p = sub.add_parser(name)
        p.add_argument("--seed", type=int, default=0)
        p.add_argument("--n", type=int, default=20)
        p.add_argument("--grid", type=int, nargs=2, default=None)
        p.add_argument("--x", type=float, nargs=2, default=(0.30, 0.60))
        p.add_argument("--y", type=float, nargs=2, default=(-0.20, 0.20))
        p.add_argument("--from", dest="source", default=None)
        p.add_argument("--where-phase", default=None)
        if name == "run":
            p.add_argument("--isaac-python", required=True)
            p.add_argument("--script", required=True)
            p.add_argument("--out", required=True)
            p.add_argument("--log-dir", default=None)
            p.add_argument("--wsl-cmd", action="store_true")
            p.add_argument("--extra", nargs=argparse.REMAINDER, default=[])
    s = sub.add_parser("summary")
    s.add_argument("csv", nargs="+")
    s.add_argument("--fixed", action="store_true")
    g = sub.add_parser("figure")
    g.add_argument("out")
    g.add_argument("--panel", nargs="+", action="append", required=True)
    g.add_argument("--title", default=None)
    g.add_argument("--subtitle", default=None)
    g.add_argument("--evidence", default=None)
    g.add_argument("--alt", default="俯视散点图，每个点是一局的方块开局位置和结果")
    args = parser.parse_args()
    if args.cmd == "plan":
        for index, (x, y) in enumerate(positions(args)):
            print(f"{index:3d} {x:.3f} {y:.3f}")
    elif args.cmd == "run":
        run(args)
    elif args.cmd == "figure":
        figure(args)
    else:
        summary(args)


if __name__ == "__main__":
    sys.exit(main())
