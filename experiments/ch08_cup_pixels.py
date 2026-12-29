"""
第 8 章：数一数每台相机的画面里有多少像素属于黄杯子，用来画“谁看得见杯子”。

做法：读仓库里的录像 docs/assets/media/ch08-droid-pour.mp4（三路 400×300 竖着叠放），按颜色挑出黄色像素，
      再从连成一片的像素块里挑出杯子：扔掉小于 6 像素的碎块，扔掉中心落在碗里的块（倒出来的黄圆片也是黄的），取剩下最大的一块。
用法：python3 experiments/ch08_cup_pixels.py        需要 numpy 与 av，读者不必运行。
输出：experiments/data/ch08_cup_pixels.csv，列为 step、side1、side2、wrist，单位是 400×300 画面里的像素数。
局限：只认颜色，反光、阴影和被手指压住的部分会少算；像素数随杯子远近变化，不等于“露出了百分之几”。
"""

import csv
from multiprocessing import Pool
from pathlib import Path

import av
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
VIDEO = ROOT / "docs" / "assets" / "media" / "ch08-droid-pour.mp4"
VIEWS = ("side1", "side2", "wrist")
H = 300
BOWLS = {"side1": (150, 226, 44, 40), "side2": (211, 187, 42, 28)}  # 碗在画面里的位置：中心 x、y 与半宽、半高
HUE, MIN_SAT, MIN_VALUE, MIN_BLOB = (43, 66), .5, .28, 6


def yellow(rgb):
    a = rgb.astype(np.float32) / 255
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    hi, lo = a.max(-1), a.min(-1)
    d = hi - lo + 1e-6
    hue = np.where(hi == r, ((g - b) / d) % 6, np.where(hi == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    return (hue > HUE[0]) & (hue < HUE[1]) & (d / (hi + 1e-6) > MIN_SAT) & (hi > MIN_VALUE)


def blobs(mask):
    """按行程合并求连通块，返回 [(像素数, 中心 x, 中心 y)]。"""
    parent, runs, above = [], [], []

    def find(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    for y in np.flatnonzero(mask.any(1)):
        edges = np.flatnonzero(np.diff(np.r_[0, mask[y].astype(np.int8), 0]))
        row = []
        for x0, x1 in zip(edges[::2], edges[1::2]):
            i = len(parent)
            parent.append(i)
            runs.append((x1 - x0, (x0 + x1 - 1) / 2, y))
            for (py, p0, p1, j) in above:
                if py == y - 1 and p0 <= x1 and x0 <= p1:
                    parent[find(i)] = find(j)
            row.append((y, x0, x1, i))
        above = row
    total = {}
    for i, (n, x, y) in enumerate(runs):
        t = total.setdefault(find(i), [0, 0., 0.])
        t[0] += n
        t[1] += n * x
        t[2] += n * y
    return [(int(n), sx / n, sy / n) for n, sx, sy in total.values()]


def cup(view, frame):
    best = 0
    for n, x, y in blobs(yellow(frame)):
        if n < MIN_BLOB:
            continue
        if view in BOWLS:
            cx, cy, rx, ry = BOWLS[view]
            if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1:
                continue
        best = max(best, n)
    return best


def count(frame):
    return [cup(v, frame[k * H:(k + 1) * H]) for k, v in enumerate(VIEWS)]


def main():
    frames = [f.to_ndarray(format="rgb24") for f in av.open(str(VIDEO)).decode(video=0)]
    with Pool(4) as pool:
        rows = pool.map(count, frames, chunksize=16)
    out = ROOT / "experiments" / "data" / "ch08_cup_pixels.csv"
    with open(out, "w", newline="") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(("step",) + VIEWS)
        w.writerows([i, *r] for i, r in enumerate(rows))
    print(out.relative_to(ROOT), len(rows), "行")


if __name__ == "__main__":
    main()
