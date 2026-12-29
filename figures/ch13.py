"""第 13 章。图 13.1 和 13.5 读取实验记录，13.3 和 13.4 演算折扣与三格 Q 更新，
13.6 按 Isaac Lab ae37b02 的举起奖励、目标距离与重置条件判读假设位置。"""

import csv
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "experiments"))
from figstyle import Figure, CUP, CUP_SHADE, WORLD, INK, INK_2, WHITE  # noqa: E402
import ch13_rewards as m  # noqa: E402

G1, G2, G3, G4, G5 = WORLD


def read_rows(file):
    with (ROOT / "experiments" / "data" / file).open(encoding="utf-8") as fh:
        return list(csv.DictReader(fh))


def cup(f, x, y, w=24):
    f.front.append(f'<g transform="translate({x} {y}) scale({w/24})">'
                   f'<path d="M-12 -12L-9 11Q0 14 9 11L12 -12Z" fill="{CUP}"/>'
                   f'<ellipse cy="-12" rx="12" ry="3" fill="{CUP_SHADE}"/></g>')


def bar(f, x, y, w, h, color):
    f.body.append(f'<rect x="{x}" y="{y-h/2}" width="{w}" height="{h}" fill="{color}"/>')


def replay():
    rows = read_rows("ch13_routes.csv")
    f = Figure("fig-13-1-replay", 880, 422, title="同样是去拿杯子，给靠近多加一分，车却留在了杯边",
               subtitle="从左下角出发，灰条是墙。每幅图描出一条评测路线，走过多次的格子重合。",
               evidence="计算 · 网格 Q 学习 · 种子 1 · 训练 800 局",
               alt="同一开局下，靠近给分的小车在第 16 步隔着一格伸手，60 步都没拿起。只奖励拿起的小车在第 15 步拿到了杯子。")
    for left, kind, label in [(64, "靠近给分", "靠近也给分"), (484, "稀疏", "只奖励拿起")]:
        r = next(a for a in rows if a["reward"] == kind and a["episodes"] == "800" and a["seed"] == "1")
        def pos(s):
            return left + s[0] * 36, 334 - s[1] * 36
        for x in range(m.W):
            for y in range(m.H):
                u, v = pos((x, y))
                if (x, y) in m.WALL:
                    f.back.append(f'<rect x="{u-12}" y="{v-17}" width="24" height="34" rx="2" fill="{G3}"/>')
                else:
                    f.dot(u, v, 2.3, G2)
        s, points = m.START, [pos(m.START)]
        for a in r["actions"]:
            s, done = m.step(s, m.ACTIONS["UDLRP".index(a)])
            points.append(pos(s))
        assert int(r["success"]) == int(done)
        f.polyline(points, G5, 2.8)
        f.dot(*points[0], 6, G5, hollow=True)
        f.dot(*points[-1], 9, G5)
        cup(f, *pos(m.CUP))
        f.text(left, 92, label, 15, INK, bold=True)
        if done:
            f.text(left, 374, f"第 {r['steps']} 步拿起，任务结束", 15, INK)
        else:
            assert r["actions"][15] == "P" and points[16] == pos((7, 6))
            f.text(left, 374, f"第 16 步隔空抓，{r['steps']} 步里有 {r['hover_steps']} 步留在杯旁", 15, INK)
    return f


def discount():
    f = Figure("fig-13-3-discount", 850, 324, title="晚一步拿，能多得一笔分，也要少拿一部分未来的分",
               subtitle="站在杯子格，撞一次边界得 1 分，拿起得 10 分并结束。所有长条用同一把尺。",
               evidence="计算 · 网格奖励 · 按各行折扣折算",
               alt="立刻拿起得 10 分。每步逗留得 1 分，折扣 0.95 时先等再拿多 0.5 分，折扣 0.8 时少 1 分。")
    start, k = 195, 45
    for i, gamma in enumerate([None, .95, .9, .8]):
        y = 103 + i * 48
        extra = 1 if gamma else 0
        grab = m.SUCCESS_R * (gamma or 1)
        label = f"等一步　γ = {gamma:g}" if gamma else "现在就拿"
        f.text(40, y + 5, label, 14, INK, bold=not i)
        if extra:
            bar(f, start, y, k, 17, CUP)
        bar(f, start + extra*k, y, grab*k, 17, G4)
        f.text(702, y + 5, f"{extra+grab:g} 分", 15, INK, bold=True)
    f.polyline([(start+10*k, 80), (start+10*k, 269)], G5, 1.6, "3 4", layer="front")
    f.text(40, 299, "黄段是逗留的 1 分，灰段是折算后的拿起奖励。", 13, INK_2)
    return f


def credit():
    f = Figure("fig-13-4-credit", 850, 345, title="同一条路走三遍，起点才第一次学到拿杯子的好处",
               subtitle="从左到右依次更新。每行是这一遍结束后的动作价值，黑点的面积代表估计值。",
               evidence="计算 · 三格 Q 学习 · 学习率 0.5 · 折扣 0.95",
               alt="只奖励拿起时，第一次走完三格，只有拿起的 Q 值升到 5。重复同一段走法，第二次前一格才升到 2.375，第三次起点才升到约 1.13。")
    xs = (235, 460, 685)
    for x, label in zip(xs, ["还差两格，向右", "还差一格，向右", "到了，拿起"]):
        f.text(x, 102, label, 15, INK, "middle", True)
    cup(f, 753, 94, 19)
    q = [0.] * 3
    for row in range(4):
        y = 138 + row*48
        f.text(46, y + 5, f"第 {row} 遍" if row else "出发前", 14, INK)
        for j, x in enumerate(xs):
            if row:
                goal = m.SUCCESS_R if j == 2 else m.GAMMA * q[j+1]
                q[j] += m.ALPHA * (goal-q[j])
            f.dot(x-42, y, 5*q[j]**.5 if q[j] else 3, G5 if q[j] else G2, hollow=not q[j])
            f.text(x, y + 5, f"{q[j]:.4g}", 14, INK, "start", True, mono=True)
    return f


def trials():
    records = read_rows("ch13_routes.csv")
    summary = read_rows("ch13_rewards.csv")
    f = Figure("fig-13-5-trials", 880, 386, title="训练时拿到过，评测时未必会拿",
               subtitle="每格两行，上行是训练中至少拿起一次的组数，下行是评测拿起的组数。每条满格为 50 组。",
               evidence="计算 · 网格 Q 学习 · 种子 1–50",
               alt="训练 100 局时，只奖励拿起的 50 组里有 29 组曾拿起，只有 2 组评测拿起。靠近给分的 50 组练到 800 局全部曾拿起，评测却一组也没拿起。")
    f.text(30, 98, "每组练几局", 14, INK_2)
    for i, name in enumerate(m.REWARDS):
        y = 145 + i*80
        f.text(22, y + 5, name, 14, INK, bold=True)
        f.text(142, y - 8, "曾拿起", 12, INK_2, "end")
        f.text(142, y + 17, "评测", 12, INK, "end", True)
        for j, b in enumerate(m.BUDGETS):
            x = 170 + j*140
            if not i:
                f.text(x+52, 98, f"{b} 局", 14, INK, "middle", True)
            row = next(r for r in summary if r["reward"] == name and int(r["episodes"]) == b)
            batch = [r for r in records if r["reward"] == name and int(r["episodes"]) == b]
            wins = sum(int(r["success"]) for r in batch)
            assert len(batch) == m.SEEDS and wins == int(row["success"])
            for k, n in enumerate([sum(int(r["first_pick"]) > 0 for r in batch), wins]):
                yy = y-13 + k*25
                bar(f, x, yy, 80, 9, G1)
                if n:
                    bar(f, x, yy, 80*n/m.SEEDS, 9, G3 if not k else G5)
                f.text(x+112, yy+5, str(n), 14, INK, "end", bool(k))
    return f


def lift():
    f = Figure("fig-13-6-lift", 860, 407, title="先到位再滑落，重置时仍记作曾经成功",
               subtitle="假设沿竖直线接近世界高度 30 cm 的目标，标出同一局的三个时刻。图中只算举起一项。",
               evidence="源码 · Isaac Lab ae37b02 · 位置为假设",
               alt="方块高于世界坐标 4 cm 即可得举起分。某一步同时离目标不到 5 cm 后，即使随后滑落，重置时仍计作曾成功。")
    Y = lambda z: 244 - 4.6*z
    for h, label in [(30, "目标　30 cm"), (4, "举起线　4 cm"), (-5, "掉落线　−5 cm")]:
        f.text(28, Y(h)+5, label, 13, INK_2)
        f.polyline([(145, Y(h)), (823, Y(h))], G3, 1.5, "4 5")
    hit = False
    for i, (h, name) in enumerate([(12, "抬起"), (28, "进目标区"), (-7, "滑落")]):
        x = 230 + i*241
        lifted = h > 4
        hit |= lifted and abs(h-30) < 5
        f.back.append(f'<circle cx="{x}" cy="{Y(30)}" r="23" fill="none" stroke="{G4}" stroke-dasharray="3 4"/>')
        f.front.append(f'<rect x="{x-10}" y="{Y(h)-10}" width="20" height="20" fill="{CUP}"/>')
        f.text(x+19, Y(h)+5, f"{h} cm", 14, INK, halo=True)
        f.text(x, 318, name + f"　+{int(lifted)*15*.02:.2f}", 15, INK, "middle", True)
        msg = ("曾到位" if hit else "未到位") + ("，重置" if h < -5 else "，继续")
        f.text(x, 344, msg, 14, INK_2, "middle")
    return f


def build(out_dir):
    return [make().save(out_dir) for make in (replay, discount, credit, trials, lift)]


if __name__ == "__main__":
    for path in build(sys.argv[1] if len(sys.argv) > 1 else ROOT / "docs" / "assets"):
        print(path)
