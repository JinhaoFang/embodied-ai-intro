"""新版 13–17，配套网页使用同一编号 edition-NN.js。"""
import csv
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
from figstyle import Figure, INK, INK_2, WORLD, WHITE, CUP, CUP_SHADE, BELIEF  # noqa: E402


def restart_pairs():
    """在原策略超时的 22 局上对齐两种启动方式，SVG 将同一批结果传给网页。"""
    with (ROOT / "experiments/data/ch12_recovery.csv").open(encoding="utf-8", newline="") as file:
        rows = [r for r in csv.DictReader(file)
                if 1 <= int(r["seed"]) <= 200 and int(r["restart_step"]) >= 0]
    names = ("expert", "learner", "replace")
    modes = ("", "restart_")
    keys = ("seed", "restart_step", *(m + key for m in modes for key in names))
    pairs = ";".join(",".join(row[k] for k in keys) for row in rows)
    assert len(rows) == 22 and all(r[k] in ("0", "1") for r in rows for k in keys[2:])
    f = Figure("fig-13-1-restart-pairs", 796, 388,
               title="从头重跑，两种教法打平。让它们接手同一批残局，差距才显出来",
               subtitle="每列对应原来超时的一局，两种起点按同一顺序排列。圆点表示成功，叉号表示超时。",
               evidence="计算 · ch12_recovery.csv，编号 1–200 中原策略超时的 22 局",
               alt="同一批走过头的二十二局，三种教法从起点重跑分别成功二十一、二十二、二十二局，从走偏处继续分别成功一、二十二、六局。")
    f.body.append(f'<g class="bc-episodes" data-pairs="{pairs}"></g>')
    for m, prefix in enumerate(modes):
        y = 95 + m * 136
        f.text(24, y, ("从起点重跑", "从走过头处接手")[m], 15, bold=True)
        f.text(746, y, "成功局数", 13, INK_2, "middle")
        for j, key in enumerate(names):
            yy = y + 29 + j * 28
            f.text(24, yy + 5, ("补专家的位置", "补模仿者的位置", "换掉其中六条")[j], 14)
            codes = [int(r[prefix + key]) for r in rows]
            for i, code in enumerate(codes):
                f.outcome(166 + 24 * i, yy, "success" if code else "fail", 5)
            f.text(746, yy + 5, f"{sum(codes)} / {len(codes)}", 15, INK, "middle", bold=True)
    return f


def commit_window():
    f = Figure("fig-14-1-commit-window", 798, 312,
               title="积木在第 3 拍被碰歪，新画面最快到第 9 拍才会改变目标",
               subtitle="每拍发出一个动作，先连续用八步。拍号指发出该动作之前。",
               evidence="源码 · LeRobot 0.7.1，diffusion_pusht 046fc28，偏差为假设",
               alt="每拍记录画面，连用八步时第一拍和第九拍才重新生成。第三拍的画面没有进入这两次计算，积木持续偏斜则能从后续画面看出。")
    for i in range(9):
        x = 148 + i * 72
        f.text(x, 91, str(i + 1), 15, INK, "middle", bold=True)
        if i == 2:
            f.dot(x, 126, 10, CUP)
        else:
            f.dot(x, 126, 7, WORLD[2])
        if i in (7, 8):
            f.dot(x, 126, 12, INK, hollow=True)
            f.dot(x, 126, 7, WORLD[4])
        f.text(x, 194, "重算" if i in (0, 8) else "沿用", 14, INK, "middle", bold=i in (0, 8))
    for y, label in ((91, "拍号"), (131, "拍到画面"), (194, "发出动作")):
        f.text(24, y, label, 14, INK_2)
    f.text(292, 159, "积木被碰歪", 13, INK, "middle")
    f.text(688, 159, "重算时读这两帧", 13, INK, "middle")
    for x1, x2, desc in ((119, 681, "第 1 拍排好的八个目标"), (695, 753, "新目标")):
        f.polyline([(x1, 207), (x1, 216), (x2, 216), (x2, 207)], WORLD[3], 1.5)
        f.text((x1 + x2) / 2, 240, desc, 14, INK, "middle")
    return f


def rectangle(f, x, y, width, height, fill):
    f.body.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{width:.1f}" height="{height:.1f}" '
                  f'fill="{fill}" rx="2"/>')


def price_of_waiting():
    f = Figure("fig-15-1-price-of-waiting", 750, 329,
               title="提示分超过晚拿一步的损失，等就更划算",
               subtitle="横向长度是从杯子格出发的回报。深灰是拿起杯子的折后得分，黄色是等待这一步的提示分。",
               evidence="计算 · 网格奖励，两步手算，其他折扣为对照",
               alt="马上拿起得十分。先等一步再拿，若等待给一分，折扣为零点九五时回报十点五分，折扣为零点九时打平，零点八时只得九分。")
    start, unit = 188, 42
    for i, discount in enumerate((1, .95, .9, .8)):
        y = 97 + i * 47
        bonus = 1 if i else 0
        value = 10 * discount
        label = f"等一步，折扣 {discount:.2f}" if i else "马上拿起"
        f.text(24, y + 15, label, 14)
        if bonus:
            rectangle(f, start, y, unit, 22, CUP)
        rectangle(f, start + bonus * unit, y, value * unit, 22, WORLD[3])
        f.text(715, y + 16, f"{value + bonus:g} 分", 15, INK, "end", bold=True)
    f.polyline([(start + 10 * unit, 79), (start + 10 * unit, 268)], INK, 1.4, "3 4", layer="front")
    f.text(24, 304, "每等一步得 1 分，拿起得 10 分并结束。", 13, INK_2)
    return f


def action_streams():
    f = Figure("fig-16-1-action-streams", 794, 349,
               title="整段动作能相互参考，改写动作却不影响前面的图文和状态",
               subtitle="每行选一组计算中的输入，每列是它要查阅的内容。实心点表示能读，短横表示看不见。",
               evidence="归纳 · π0 v1 附录 A-B 与 openpi 215abfb 的 π0 分支",
               alt="π0 的图文只能查看图文，本体状态还能查看自己，动作能查看三组。修改候选动作时，前两组的内容不受影响。")
    names = ("图像与指令", "本体状态", "候选动作")
    f.text(25, 104, "谁在计算", 14, INK_2)
    f.text(532, 104, "下一轮只换动作候选和进度", 14, INK_2)
    for j, name in enumerate(names):
        f.text(200 + j * 110, 104, name, 14, INK_2, "middle")
    for i, name in enumerate(names):
        y = 144 + i * 52
        f.text(25, y + 5, name, 15, bold=True)
        for j in range(3):
            x = 200 + 110 * j
            rectangle(f, x - 52, y - 23, 104, 46, WORLD[0] if j <= i else WHITE)
            if j <= i:
                f.dot(x, y, 6, INK)
            else:
                f.polyline([(x - 7, y), (x + 7, y)], WORLD[2], 1.8)
        f.text(532, y + 5, ("可复用，代码缓存", "可复用，这版仍重算", "整段一起重算")[i], 15, bold=i == 2)
    f.text(25, 324, "前两组的观测固定。只画各组间的注意力。", 13, INK_2)
    return f


def observed_history():
    f = Figure("fig-17-1-observed-history", 785, 359,
               title="杯子仍在桌上，更新历史要用这次实拍",
               subtitle="手按要求抬起，散点是预想中的杯子，实心是相机看见的杯子。省略视频编码和运动平滑。",
               evidence="归纳 · DreamZero v1 算法 2，抓杯为教学假设",
               alt="预想中杯子随手抬起，执行后相机却拍到杯子还在桌上。下一次推理收到的是实拍的表示，预想的杯子没有被写进观测历史。")
    for i, x in enumerate((120, 365, 665)):
        f.text(x, 102, ("共同生成的未来画面", "执行后的相机画面", "后续可查的视觉历史")[i],
               15, INK, "middle", bold=True)
        rectangle(f, x - 7, 120, 14, 24, WORLD[1])
        rectangle(f, x - 29, 140, 58, 11, WORLD[4])
        for sign in (-1, 1):
            f.polyline([(x + 24 * sign, 149), (x + 30 * sign, 161), (x + 30 * sign, 192)],
                       WORLD[4], 7)
        f.polyline([(x - 85, 258), (x + 85, 258)], WORLD[2], 1.6)
        if i == 0:
            for j in range(11):
                for k in range(-5, 6):
                    if abs(k) <= 5 - j * .12:
                        f.dot(x + k * 4.3, 167 + j * 4.3, 1.3, BELIEF)
        else:
            f.body.append(f'<path d="M{x - 22} 212h44l-6 45h-32Z" fill="{CUP}"/>')
            f.body.append(f'<ellipse cx="{x}" cy="212" rx="22" ry="4" fill="{CUP_SHADE}"/>')
        f.text(x, 288, ("预计会一起上升", "夹爪离开了杯子", "不沿用预计的画面")[i], 14, INK, "middle")
    f.arrow([(455, 210), (573, 210)], "编码并写入")
    return f


def build(out):
    return [fn().save(out) for fn in (restart_pairs, commit_window, price_of_waiting, action_streams, observed_history)]
