"""
图 6.2：五类变化分别从闭环的哪一格进入；读真值的脚本不经过“观测”这条路，所以改动画面、光照、相机对它没有影响。
沿用 roadmap.py 的固定闭环位置（COMPONENTS、ENV），圈里的数字对应正文第 3 节的五类变化。
依据：教学归纳；脚本专家读真值见第 5 章与附录 B（Isaac Sim 6.2.0 官方 Franka 抓取放置示例）。
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "tools"))
sys.path.insert(0, str(Path(__file__).resolve().parent))
from figstyle import Figure, ROLES  # noqa: E402
from roadmap import COMPONENTS, ENV  # noqa: E402


def variation_entry():
    W, H = 920, 560
    f = Figure("fig-6-2-where-changes-enter", W, H,
               title="每一类变化从闭环的不同位置进入，读真值的脚本不走观测这条路",
               subtitle="沿用全书固定的闭环位置；圈里的数字对应下面五类变化",
               evidence="归纳 · 教学分类，不是完整分类",
               alt=("闭环示意：策略把动作交给控制器，控制器把力矩交给物理与仿真器，物理产生真值给成功判定，"
                    "读数和画面经传感器变成观测回到策略。五类变化的进入位置：初始摆放与物体物理进入物理与仿真器，"
                    "画面与相机进入传感器与观测，指令与任务进入策略，换机器人或真机影响整个环境。"
                    "读真值的脚本专家不使用观测，所以第二类变化到不了它。"))
    x, y, w, hh = ENV
    f.container(x, y, w, hh, "环境：reset 开局，step 推进一步", kind="system")
    for key, c in COMPONENTS.items():
        bx, by, bw, bh = c["xy"]
        f.box(bx, by, bw, bh, c["label"], role=c["role"])

    def mid_r(k):
        x0, y0, w0, h0 = COMPONENTS[k]["xy"]
        return x0 + w0, y0 + h0 / 2

    def mid_l(k):
        x0, y0, w0, h0 = COMPONENTS[k]["xy"]
        return x0, y0 + h0 / 2

    px, py, pw, ph = COMPONENTS["policy"]["xy"]
    f.arrow([mid_r("policy"), mid_l("control")], "动作")
    f.arrow([mid_r("control"), mid_l("physics")], "力矩")
    f.arrow([mid_r("physics"), mid_l("judge")], "真值")
    jx, jy, jw, jh = COMPONENTS["judge"]["xy"]
    f.arrow([mid_r("judge"), mid_l("eval")], "成败")
    phx, phy, phw, phh = COMPONENTS["physics"]["xy"]
    sx, sy, sw, sh = COMPONENTS["sense"]["xy"]
    f.arrow([(phx + phw / 2, phy + phh), (phx + phw / 2, sy + sh / 2), (sx + sw, sy + sh / 2)], "读数、画面",
            label_at=(phx + phw / 2 - 30, sy + sh / 2 - 8))
    obs = [(sx, sy + sh / 2), (px + pw / 2, sy + sh / 2), (px + pw / 2, py + ph)]
    f.arrow(obs, "观测", label_at=(px + pw / 2 + 36, sy + sh / 2 - 8))
    tx, ty, tw, th = COMPONENTS["task"]["xy"]
    f.arrow([(jx + jw / 2, ty + th), (jx + jw / 2, jy)], "规则", kind="rule", label_at=(jx + jw / 2 - 8, (ty + th + jy) / 2 + 14),
            anchor="end")
    rx, ry, rw, rh = COMPONENTS["train"]["xy"]
    f.arrow([(rx + rw / 2, ry + rh), (rx + rw / 2, py)], "参数", kind="rule", label_at=(rx + rw / 2 + 8, (ry + rh + py) / 2 + 14),
            anchor="start")

    cx, cy = px + pw / 2, (sy + sh / 2 + py + ph) / 2
    f.cross(cx, cy, 8)
    f.note(24, sy + sh + 52, "读真值的脚本不走“观测”这条路：改动②对它没有影响", to=(cx - 4, cy + 8), avail=420)

    f.marker(phx + 16, phy - 4, 1)
    f.marker(phx + phw - 16, phy - 4, 3)
    f.marker(sx + 16, sy - 4, 2)
    f.marker(px + pw - 16, py - 4, 4)
    f.marker(x + w - 20, y + hh + 2, 5)

    f.strip(24, 410, W - 48, "五类变化（以放杯子为例）",
            [(1, "初始摆放"), (2, "画面与相机"), (3, "质量与摩擦"), (4, "指令与任务"), (5, "换机器人或真机")])
    f.legend([("role", "policy", "策略"), ("role", "env", "环境与物理"), ("role", "truth", "真值与判分"), ("role", "data", "数据与训练")],
             y=H - 22)
    return f


def build(out_dir):
    return [variation_entry().save(out_dir)]


if __name__ == "__main__":
    for p in build(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent / "docs" / "assets"):
        print(p)
