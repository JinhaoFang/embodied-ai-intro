"""第 15 章。车与接触点为教学设定。延迟、采样窗口分别直接调用两章的模型。"""

import csv
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "experiments"))
from figstyle import Figure, INK, INK_2, WORLD, BELIEF, CUP, CUP_SHADE, SERIES  # noqa: E402
import ch15_delay as m  # noqa: E402
import ch14_action_tokens as tokens  # noqa: E402


def cup(f, x, y, dotted=False):
    fill = "none" if dotted else CUP
    style = f'stroke="{BELIEF}" stroke-linecap="round" stroke-width="3.5" stroke-dasharray="0.1 7"' if dotted else ""
    f.body.append(f'<path d="M{x-18} {y-38}h36l-4 38h-28Z" fill="{fill}" {style}/>')
    if not dotted:
        f.body.append(f'<ellipse cx="{x}" cy="{y-38}" rx="18" ry="3" fill="{CUP_SHADE}"/>')


def cart(f, x, y, dotted=False):
    style = f'stroke="{BELIEF}" stroke-linecap="round" stroke-width="3.5" stroke-dasharray="0.1 7"' if dotted else ""
    fill = "none" if dotted else WORLD[4]
    f.body.append(f'<rect x="{x-43}" y="{y-38}" width="86" height="25" rx="6" fill="{fill}" {style}/>')
    for sign in (-1, 1):
        f.body.append(f'<circle cx="{x+sign*25}" cy="{y-10}" r="10" fill="{fill}" {style}/>')
    cup(f, x, y-38, dotted)


def arrival():
    f = Figure("fig-15-1-arrival", 920, 350, title="仪表先到了门口，车还差半米",
               subtitle="同一段匀速直路，按每秒 0.5 米的命令累加 6 秒。相机量车身中心，外部标尺已校准",
               alt="门槛离出发点 3 米。一份按命令计算的里程报告 3 米，同步的外部相机只看到车走了 2.5 米。",
               evidence="归纳 · 直行教学示例")
    x0, scale = 80, 230
    real, estimate = x0 + 2.5 * scale, x0 + .5 * 6 * scale
    f.polyline([(x0, 239), (875, 239)], WORLD[2], 2)
    for d in (0, 1, 2, 2.5, 3):
        x = x0 + d * scale
        f.polyline([(x, 240), (x, 250)], WORLD[4], 2)
        f.text(x, 278, f"{d:g} 米", 15, INK_2, "middle")
    f.polyline([(estimate, 132), (estimate, 239)], WORLD[2], 1.5, "4 5")
    cart(f, real, 239)
    cart(f, estimate, 239, True)
    f.text(real, 132, "车身", 15, INK, "middle", True)
    f.text(estimate, 109, "里程计", 15, INK, "middle", True)
    f.text(82, 141, "按速度命令", 15, INK_2)
    f.text(241, 141, "3.0 米", 23, INK, bold=True)
    f.text(82, 199, "看门口录像", 15, INK_2)
    f.text(241, 199, "2.5 米", 23, INK, bold=True)
    f.text(estimate, 305, "门口", 14, INK_2, "middle")
    return f


def evidence():
    f = Figure("fig-15-3-evidence", 920, 357, title="知道身体做了什么，还要查接触的另一边",
               subtitle="灰色是机器人，黄色实物或实点表示需要在外界核实的对象",
               alt="夹爪合上、轮子转够和脚到达计划落点，各自仍要核对杯子是否离桌、车身是否到站、脚是否相对地面站稳。",
               evidence="归纳 · 三种任务的示意")
    cases = [("夹爪合拢", "杯子还在桌上"), ("车轮转够", "车身还差一截"), ("腿已经伸出", "落脚后又滑了一段")]
    for i, (state, result) in enumerate(cases):
        x = 163 + 294*i
        f.text(x, 105, state, 16, INK, "middle", True)
        f.text(x, 287, result, 15, INK_2, "middle")
        f.polyline([(x-111, 240), (x+111, 240)], WORLD[2], 2)
    f.polyline([(128, 132), (128, 155)], WORLD[2], 12)
    f.polyline([(120, 180), (120, 155), (136, 155), (136, 180)], WORLD[4], 7)
    cup(f, 170, 240)
    cart(f, 416, 240)
    f.polyline([(523, 146), (523, 240)], WORLD[3], 2.5, "7 5")
    f.text(523, 136, "门口", 13, INK_2, "middle")
    f.polyline([(681, 150), (794, 150)], WORLD[4], 19)
    for x in [687, 782]:
        f.polyline([(x, 150), (x+22, 198), (x-8, 233)], WORLD[3], 12)
        f.dot(x-8, 233, 6, WORLD[4])
    f.dot(826, 233, 6, CUP)
    f.arrow([(815, 222), (785, 222)])
    f.text(840, 193, "初触点", 13, INK_2, "middle")
    return f


def delay_figure():
    with (ROOT / "experiments/data/ch15_delay.csv").open(encoding="utf8") as source:
        rows = list(csv.DictReader(source))
    f = Figure("fig-15-4-delay", 920, 452,
               title="纠偏用的读数越旧，能稳定使用的增益范围越小",
               subtitle="左侧初始偏差 1，每步扣掉所读偏差的一半。右侧分别重选增益，比较候选网格上最快的修正步数",
               evidence="计算 · 一维线性递推，200 步判定",
               alt="增益为 0.5 时，无延迟的偏差平滑下降，延迟 4 步时振荡越来越大。网格上最快的稳定候选在延迟 4 步和 8 步时分别用 11 步和 20 步。")
    p = f.axes(81, 112, 365, 227, (0, 15), (-2, 3), [0, 5, 10, 15], [-2, -1, 0, 1, 2, 3],
               xlabel="步数", ylabel="偏差")
    for i, d in enumerate([0, 4]):
        pts = [p(step, e) for step, e in enumerate(m.simulate(.5, d, steps=15))]
        f.polyline(pts, SERIES[i], 2.6, "6 4" if i == 0 else None)
        for pt in pts:
            f.dot(*pt, 3, SERIES[i])
        f.text(95+i*177, 411, "无延迟 · 虚线" if not i else "延迟 4 步 · 实线", 14, SERIES[i], bold=True)
    for x, t in [(531, "延迟"), (628, "稳定上界约"), (750, "选中增益"), (845, "修正")]:
        f.text(x, 111, t, 14, INK, "middle", True)
    for i, row in enumerate(rows):
        y = 156 + i*45
        f.text(531, y, row["delay_steps"] + " 步", 15, INK, "middle")
        f.text(628, y, row["max_gain_analytic"], 15, INK_2, "middle")
        f.text(750, y, row["fastest_gain"], 15, INK_2, "middle")
        f.text(845, y, row["fastest_settle_steps"] + " 步", 15, INK, "middle", True)
    f.text(512, 384, "稳定要求增益为正，且严格低于未舍入的上界。", 14, INK_2)
    return f


def window():
    f = Figure("fig-15-5-window", 920, 356, title="只查末步会漏掉之前的越界",
               subtitle="一个例子 · 128 档，种子 2，五个采样点，位置绝对误差不超过 0.25 毫米才算该步合格",
               alt="第 2 号轨迹的最后五个误差里，第 38 步超出 0.25 毫米，第 40 步在容差内。",
               evidence="计算 · 第 14 章的一维量化模型")
    errors = list(tokens.errors(128, 2))[-5:]
    y = lambda e: 262 - 494 * e
    f.polyline([(55, y(.25)), (858, y(.25))], WORLD[4], 1.6, "6 5")
    f.text(858, y(.25)-10, "0.25 mm", 14, INK_2, "end")
    for i, e in enumerate(errors):
        x = 128 + 154*i
        f.polyline([(x, y(0)), (x, y(e))], WORLD[2], 3)
        f.dot(x, y(e), 8, INK, e > .25)
        f.text(x, y(e)-21, f"{e:.3f}", 15, INK, "middle", True, halo=True)
        f.text(x, 293, f"第 {36+i} 步", 15, INK_2, "middle")
    f.text(55, 329, "空心点为超出容差的样本。", 14, INK_2)
    return f


def build(out_dir):
    return [fn().save(out_dir) for fn in (arrival, evidence, delay_figure, window)]


if __name__ == "__main__":
    for path in build(sys.argv[1] if len(sys.argv) > 1 else ROOT / "docs" / "assets"):
        print(path)
