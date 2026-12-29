"""从技能选择到评测的两处对照。教学分数与历史仿真记录各有明确来源。"""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
from figstyle import Figure, INK, INK_2, WORLD, CUP  # noqa: E402
sys.path.insert(0, str(ROOT / "experiments"))
import ch20_dispatch as dispatch  # noqa: E402

G1, G2, G3, G4, G5 = WORLD


def sponge(out):
    f = Figure("fig-18-1-sponge", 840, 344, title="找到海绵以后，排在第一位的技能就变了",
               subtitle="同一句话，同一组语言分。比较原地抓取和去找海绵，横条表示两项分数相乘的结果。",
               alt="海绵在水池边时，抓取虽然最符合字面要求，综合当前条件，去找海绵的得分更高。",
               evidence="计算 · 参照 SayCan 算法 1 的教学假设")
    for panel, (heading, grasp) in enumerate([("海绵在远处", 5), ("海绵在手边", 90)]):
        x = 28 + 408 * panel
        f.text(x, 101, heading, 16, bold=True)
        f.text(x+158, 102, "语言分 × 做成的把握", 13, INK_2)
        f.polyline([(x, 116), (x+367, 116)], G3, 1)
        for k, (action, fit, can) in enumerate([("拿起", 80, grasp), ("去找", 20, 90)]):
            v = (fit*can)/10000
            y = 154 + k*83
            f.text(x, y, action, 15, INK, bold=True)
            f.text(x+158, y, f"{fit/100:.2f} × {can/100:.2f} = {v:.2f}", 14, INK)
            wins = bool(panel) != bool(k)
            if wins:
                f.text(x+55, y, "先做", 13, INK, bold=True)
            f.polyline([(x, y+24), (x+360, y+24)], G1, 12)
            f.polyline([(x, y+24), (x+360*v, y+24)], G5 if wins else G3, 12)
            if wins:
                f.dot(x+360*v, y+24, 5, CUP)
    f.save(out)


def workload(out):
    f = Figure("fig-20-1-dispatch", 848, 344, title="让机器人只拿近处的方块，五次都成功了，剩下四十五个要人搬",
               subtitle="每列是 B 组的一次任务，顺序相同。圆点表示完成，叉号表示失败，短线表示交给人。",
               alt="同样五十个开局，全接时搬好二十二个，限在常用区能搬好十个，再缩到近处一半就只剩五个。",
               evidence="计算 · 取自 Isaac Sim 历史记录 B.csv，按位置筛选")
    rows = dispatch.read("B")
    for i, name in enumerate(dispatch.SCOPES):
        jobs = dispatch.decisions(rows, i)
        n = dispatch.count(jobs, 2)
        y = 100 + 76*i
        f.text(28, y, name, 15, bold=True)
        f.text(814, y, f"完成 {n['ok']}　失败 {n['fail']}　未接 {n['skip']}", 14, INK_2, 'end')
        for j, task in enumerate(jobs):
            x = 35+15.8*j
            if task == "SKIP":
                f.polyline([(x-3, y+22), (x+3, y+22)], G3, 1.7)
            else:
                f.outcome(x, y+22, "success" if task == "SUCCESS" else "fail", 4.4)
    f.save(out)


def build(out):
    sponge(out)
    workload(out)
