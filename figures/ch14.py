"""第 14 章。夹爪指令对照 OpenVLA c8f03f4，分档和判分取 ch14_action_tokens.py。
两步流匹配用有解析解的教学分布，进度与 openpi 215abfb 的 t 相反。节拍据 π0 v1 附录 A-D。
"""

import csv
import math
import random
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "experiments"))
from figstyle import Figure, CUP, CUP_SHADE, BELIEF, WORLD, INK, INK_2  # noqa: E402
import ch14_action_tokens as m  # noqa: E402

G1, G2, G3, G4, G5 = WORLD


def read_rows(file):
    with (ROOT / "experiments" / "data" / file).open(encoding="utf-8") as fh:
        return list(csv.DictReader(fh))


def rect(f, x, y, w, h, fill):
    f.body.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{fill}" rx="1.5"/>')


def gripper():
    f = Figure("fig-14-1-gripper", 850, 380,
               title="同样的夹爪输出，漏掉最后一次取反，合拢就成了张开",
               subtitle="假设模型最后一项为 0.2。两边都先乘 2 减 1，再取符号，得到 −1。画的是指令方向。",
               evidence="源码 · OpenVLA c8f03f4 · LIBERO 评测接口",
               alt="同一个夹爪输出 0.2，缩放后取符号得到 −1，直接发送会请求张开。按 OpenVLA 的 LIBERO 评测脚本再取反，发出 +1 才请求合拢。")
    for i, x in enumerate([220, 625]):
        f.text(x, 102, ["漏掉取反", "按脚本取反"][i], 15, INK, "middle", True)
        rect(f, x-9, 120, 18, 44, G2)
        rect(f, x-41, 155, 82, 18, G5)
        for sign in [-1, 1]:
            a = x + sign * 56
            f.polyline([(x+30*sign, 165), (a, 192), (a, 253)], G5, 11)
            b = a - sign * 14 if i else a + sign * 14
            d = -sign if i else sign
            t = b + d*24
            f.polyline([(b, 197), (t, 197)], G5, 2.5)
            f.polyline([(t-d*6, 191), (t, 197), (t-d*6, 203)], G5, 2.5)
        f.front.append(f'<g transform="translate({x} 250)">'
                       f'<path d="M-32 -30L-24 34H24L32 -30Z" fill="{CUP}"/>'
                       f'<ellipse cy="-30" rx="32" ry="6" fill="{CUP_SHADE}"/></g>')
        f.polyline([(x-158, 285), (x+158, 285)], G3, 1.6)
        f.text(x, 325, ["送入 −1，要求张开", "送入 +1，要求合拢"][i], 15, INK, "middle", True)
    return f


def centers():
    f = Figure("fig-14-3-centers", 850, 336, title="同样想停在原地，八档没有零，九档有",
               subtitle="每小段是一档，圆点是可以请求的位移。黑点是零位移经过分档后选到的中心。",
               evidence="计算 · 一维等宽分档 · 位移单位 mm",
               alt="同样请求零位移，左右各 20 mm 的范围切成 8 档，最近的中心在正负 2.5 mm。切成 9 档，中间就有零。")
    x0, k = 452, 16
    f.polyline([(x0, 85), (x0, 285)], G3, 1.4, "4 5")
    for i, n in enumerate([8,9]):
        v, y = m.quantize(0, n), 137 + i*104
        f.text(33, y+5, f"{n} 档", 15, INK, bold=True)
        for j in range(n):
            x = x0 + (-20 + (j+.5) * 40/n)*k
            f.polyline([(x - 20/n*k+4, y), (x + 20/n*k-4, y)], G2, 3)
            f.dot(x, y, 5, G4)
        for d in [-20,20]:
            f.text(x0+d*k, y+30, f"{d:+} mm", 13, INK_2, "middle")
        f.dot(x0+v*k, y, 7, INK)
        f.text(x0+v*k, y-21, f"{v:+g} mm" if v else "0 mm", 15, INK, "middle", True, halo=True)
    return f


def flow():
    rng = random.Random(14)
    particles = []
    for _ in range(200):
        x,y = rng.gauss(0,1),rng.gauss(0,1)
        history = [(x,y)]
        for k in range(10):
            t = 1-k*.1
            a = math.tanh((1-t)*(x-y)/(t*t))
            x -= (x-a)/(10-k)
            y -= (y+a)/(10-k)
            history.append((x,y))
        particles.append(history)
    f = Figure("fig-14-4-flow", 880, 400, title="每颗点是一整段两步动作，逐渐分向两种走法",
               subtitle="横轴是第一步的横移，纵轴是第二步的横移。正数向右，负数向左。生成进度从左到右。",
               evidence="计算 · 两种等概率示范 · 200 个候选 · 种子 14",
               alt="一颗点代表两步横移，起初一团噪声分向先左后右、先右后左两种走法。生成过程中的点并不代表手的位置。")
    for i, k in enumerate([0,5,10]):
        x,y = 152+i*286,220
        f.text(x,95,["抽噪声","改过 5 次","改过 10 次"][i],15,INK,"middle",True)
        f.polyline([(x-116,y),(x+116,y)],G2,1.4)
        f.polyline([(x,y-107),(x,y+107)],G2,1.4)
        for h in particles:
            a,b = h[k]
            f.dot(x+a*32,y-b*32,2.3 if k<10 else 5,BELIEF)
        f.text(x,352,["一个点有两个数","整段一起改","先左后右，或先右后左"][i],13,INK_2,"middle")
    return f


def cadence():
    f = Figure("fig-14-5-cadence", 860, 348, title="先用的步数少，离下一次查询反而可能更久",
               subtitle="每一行都预测 50 步。深色段是实际选用的前缀，浅色段留在这一块里。横向按时间对齐。",
               evidence="计算 · π0 论文 v1 附录 A-D · 名义时长",
               alt="同样预测 50 步，50 Hz 组每执行 25 步重查一次，间隔 0.5 秒。20 Hz 组用 16 步，间隔 0.8 秒。")
    x0,k = 130,266
    for i,(hz,prefix) in enumerate([(50,25),(20,16)]):
        y = 126+i*104
        f.text(34,y+5,f"{hz} Hz",15,INK,bold=True)
        for j in range(50):
            rect(f,x0+j*k/hz,y-13,k/hz-1.3,26,G5 if j<prefix else G1)
        x=x0+k*prefix/hz
        f.polyline([(x,y-22),(x,y+22)],CUP_SHADE,2)
        f.text(x,y-30, f"用 {prefix} 步，{prefix/hz:g} 秒",14,INK,"middle",True)
    for j in range(6):
        x=x0+k*j/2
        f.polyline([(x,267),(x,274)],G4,1.6)
        f.text(x,295,f"{j/2:g} s",13,INK_2,"middle")
    f.polyline([(x0,267),(x0+k*2.5,267)],G3,1.2)
    return f


def window():
    f = Figure("fig-14-6-window", 840, 384, title="最后一步合格的 182 局里，有 35 局在此前四步中超差",
               subtitle="128 档，容差 0.25 mm。下图是种子 70 的最后五步，圆点表示实际采样到的绝对误差。",
               evidence="计算 · 一维分档实验 · 种子 1–200",
               alt="在 128 档、容差 0.25 mm 时，200 局里第 40 步合格的有 182 局，第 36–40 步都合格的有 147 局。种子 70 在第 38 步超差，末步合格。")
    trials = [r for r in read_rows("ch14_windows.csv") if int(r["bins"])==128]
    tail = [[float(r[f"e{j}"]) for j in range(36,41)] for r in trials]
    last = sum(t[-1] <= .25 for t in tail)
    held = sum(max(t) <= .25 for t in tail)
    assert (last,held)==(182,147)
    f.text(48,99,f"第 40 步合格　{last}/200",15,INK,bold=True)
    f.text(486,99,f"第 36–40 步全合格　{held}/200",15,INK,bold=True)
    y0,k=295,394
    f.polyline([(96,y0),(776,y0)],G3,1.5)
    f.polyline([(96,y0-.25*k),(776,y0-.25*k)],G4,1.8,"5 5")
    f.text(82,y0-.25*k+5,"0.25 mm",13,INK,"end")
    f.text(82,y0+5,"0",13,INK,"end")
    for i,e in enumerate(tail[69]):
        x = 146+i*145
        y = y0-k*e
        f.polyline([(x,y0),(x,y)],G2,3)
        f.dot(x,y,6,G5)
        if e > .25:
            f.dot(x,y,10,G5,True)
        f.text(x,y+24 if e <= .25 and (.25-e)*k<30 else y-18,f"{e:.3f}",14,INK,"middle",True,halo=True)
        f.text(x,y0+30,f"第 {i+36} 步",14,INK_2,"middle")
    return f


def build(out_dir):
    return [make().save(out_dir) for make in (gripper, centers, flow, cadence, window)]


if __name__ == "__main__":
    for path in build(sys.argv[1] if len(sys.argv) > 1 else ROOT / "docs" / "assets"):
        print(path)
