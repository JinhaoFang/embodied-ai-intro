"""第 11 章。手臂速度、跟踪与接触取 ch10_arm_motion，图 11.7 仅按字段来源构造示意记录。"""

import math
import random
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "experiments"))
sys.path.insert(0, str(ROOT / "figures"))
from figstyle import Figure, INK, INK_2, CUP, CUP_SHADE, WORLD, BELIEF  # noqa: E402
from ch10 import read_rows  # noqa: E402
import ch10_arm_motion as m  # noqa: E402


def sheet(suffix, height, title, subtitle, alt, evidence="计算 · 两连杆平面模型"):
    return Figure("fig-11-" + suffix, 920, height, title=title, subtitle=subtitle,
                  evidence=evidence, alt=alt)


def press():
    f = sheet("1-press", 350, "停在同一个高度，手上的力可以相差好几倍",
              "两边都是硬桌面，目标都比桌面低 5 毫米。弹簧表示手偏离目标时控制器会把它拉回去",
              "两只手的目标都在桌面下方 5 毫米，手都停在桌面上。左手下压力为 10 牛，右手约为 35 牛。",
              "计算 · 单个接触点的静态估算")
    k = m.normal_stiffness(m.JOINT_STIFFNESS)
    for x, title, stiffness, thick in ((210, "软一些", 2000, 2.5), (650, "硬一些", k, 5.5)):
        f.text(x-52, 106, title, 15, INK, "middle", True)
        f.polyline([(x-187, 226), (x+186, 226)], WORLD[1], 8)
        f.polyline([(x-187, 222), (x+186, 222)], WORLD[3], 1.5)
        f.polyline([(x-52, 123), (x-52, 135)] +
                   [(x-52 + (-1)**i * 17, 140 + 6*i) for i in range(10)] +
                   [(x-52, 199), (x-52, 210)], WORLD[4], thick)
        f.polyline([(x-87, 215), (x-17, 215)], CUP, 14)
        f.polyline([(x-87, 215), (x-17, 215)], CUP_SHADE, 2)
        f.polyline([(x-115, 260), (x+9, 260)], BELIEF, 3.5, "1 6")
        f.text(x-52, 283, "目标", 13, INK_2, "middle")
        force = stiffness * .005
        f.text(x+100, 156, f"{force:.0f} 牛", 26, INK, "middle", True)
        f.text(x+100, 187, f"每毫米 {stiffness / 1000:.2f} 牛", 14, INK_2, "middle")
    return f


def lever():
    f = sheet("3-lever", 401, "向下压，握得越远越好拧。顺着杆推，力臂就消失了",
              "同一根 55 厘米的杆，左边看转动，右边每次只施加一个 10 牛的力",
              "手在一根杆的末端垂直下压时力矩最大，沿杆推时为零。杆转同样的角度，靠外的点走过的弧更长。",
              "计算 · 单杆几何")
    def rod(x, y, a=0):
        end = (x + 330*math.cos(a), y - 330*math.sin(a))
        f.polyline([(x, y), end], WORLD[2], 17)
        f.polyline([(x, y), end], WORLD[0], 12)
        f.dot(x, y, 9, INK)
    rod(58, 240)
    rod(58, 240, .1)
    f.text(50, 121, "同转 0.1 弧度", 15, INK, bold=True)
    for r in [180, 330]:
        f.polyline([(58+r*math.cos(t/200), 240-r*math.sin(t/200)) for t in range(21)], CUP, 6)
        f.text(58+r, 177, f"{r/60:g} 厘米", 15, INK, "middle", True)
        f.text(58+r, 281, f"离轴 {r//6} 厘米", 14, INK_2, "middle")
    f.text(58, 281, "轴心", 14, INK_2, "middle")
    rod(514, 179)
    rod(514, 290)
    for r in [180, 330]:
        x = 514 + r
        f.arrow([(x, 113), (x, 166)])
        f.text(x-12, 119, "10 N", 14, INK_2, "end")
        f.dot(x, 179, 5, CUP)
        f.text(x, 219, f"{r/60:g} 牛·米", 15, INK, "middle", True)
    f.text(515, 219, "轴心", 14, INK_2, "middle")
    f.arrow([(904, 290), (858, 290)])
    f.text(882, 272, "10 N", 14, INK_2, "middle")
    f.polyline([(513, 290), (844, 290)], WORLD[4], 1.5, "4 5")
    f.text(683, 330, "作用线穿过轴心，力矩为零", 15, INK, "middle", True)
    return f


def jacobian():
    f = sheet("4-jacobian", 424, "手臂快伸直时，沿手臂向外走需要极高的关节速度",
              "手尖始终与肩同高。肘角为上臂延长线与前臂的夹角，示例速度上限为每秒 2 弧度",
              "同样水平向外伸手，肘弯 90 度时只需每秒约 0.52 弧度，弯 20 度时要 2.11，弯 2 度时要 21.01。全伸直时，两种转动只能提供垂直于手臂的速度。")
    rows = {int(r[0]): float(r[3]) for r in read_rows()["demand"]}
    for i, angle in enumerate([90, 20, 2]):
        x, y = 40+295*i, 160
        b = math.radians(angle)
        a = -math.atan2(m.L2*math.sin(b), m.L1+m.L2*math.cos(b))
        ps = [(x+u*390, y-v*390) for u, v in [(0, 0), m.elbow(a), m.fk(a, b)]]
        f.text(x, 107, f"肘弯 {angle}°", 15, INK, bold=True)
        f.polyline(ps, WORLD[2], 16)
        f.polyline(ps, WORLD[0], 12)
        for j, p in enumerate(ps):
            f.dot(*p, 7, CUP if j == 2 else INK)
        tx = ps[-1][0]
        f.arrow([(tx+10, y), (tx+43, y)])
        f.text(tx, y-20, "10 cm/s", 13, INK_2, "middle")
        f.text(x, 305, "最快的关节需要", 14, INK_2)
        f.text(x, 342, f"{rows[angle]:.2f} rad/s", 23, INK, bold=True)
        f.text(x+163, 339, "超限" if rows[angle] > m.OMEGA_MAX else "够用", 14, INK_2)
    return f


def tracking():
    f = sheet("5-tracking", 418, "速度被截断的次数少了，终点误差未必也小了",
              "每个参数值做一次确定性计算。横条为 1.99 秒时手与目标点的平面距离，各行同一把尺",
              "同一截止时刻，直接求解再限速的手尖误差为 13.6 毫米。速度惩罚参数取 0.02 时误差为 3.4 毫米，取 0.2 时为 45.6 毫米。")
    for x, t in [(32, "速度惩罚 λ"), (170, "最高请求速度"), (365, "发生限速"), (502, "末端误差")]:
        f.text(x, 106, t, 15, INK, bold=True)
    for i, row in enumerate(read_rows()["track"]):
        lam, err, demand = map(float, row[:3])
        y = 143 + i*34
        f.text(32, y, f"{lam:g}", 14)
        f.text(170, y, f"{demand:.2f} rad/s", 14, INK_2)
        f.text(365, y, "有" if demand > m.OMEGA_MAX else "无", 14, INK)
        right = 502 + err*6350
        f.polyline([(502, y-5), (right, y-5)], CUP if lam == .02 else WORLD[2], 10)
        f.text(right+16, y, f"{err * 1000:.1f} mm", 14, INK, bold=True)
    return f


def contact():
    f = sheet("6-contact-force", 367, "中间那一次没有超限，仍有近四成的接触超过了 30 牛",
              "桌面无摩擦，横向可滑。所有设置共用同一批高度误差，正值表示目标低于桌面",
              "两万次误差中有 10,029 次压到桌面。横向自由的关节弹簧组有 3,916 次超过 30 牛，直接设每米 2,000 牛的一组有 33 次。",
              "计算 · 高度误差抽样与局部静态模型")
    r = random.Random(10)
    n = sum(r.gauss(0, m.PRESS_SIGMA) > 0 for _ in range(m.CONTACT_TRIALS))
    for x, t in [(30, "设置"), (270, "法向刚度"), (450, "力的中位数"), (615, "超过 30 牛"), (802, "占接触次数")]:
        f.text(x, 106, t, 15, INK, bold=True)
    for i, row in enumerate(read_rows()["contact"]):
        k, effective, median, over = map(float, row)
        y = 156 + i*51
        f.text(30, y, "两关节各 1,000 N·m/rad" if not k else "在手上直接设刚度", 14)
        f.text(270, y, f"{effective:,.0f} N/m", 14)
        f.text(450, y, f"{median:.1f} N", 14)
        f.text(615, y, f"{round(n*over):,} / {n:,}", 14)
        f.text(802, y, f"{100*over:.1f}%", 15, INK, bold=True)
        f.polyline([(30, y+15), (890, y+15)], WORLD[1], 1.2)
    f.text(30, 314, f"另有 {m.CONTACT_TRIALS-n:,} 次目标高于桌面，没有接触。", 14, INK_2)
    return f


def drive():
    f = sheet("7-drive", 375, "抄回驱动目标，两条曲线会重合，受阻仍看不出来",
              "示意同一关节的七次记录。实线是驱动目标，空心点表示另取的一列数据",
              "同一条目标角曲线可以对应两条不同的实际角曲线。在示意的受阻记录里，实际角停在 20 度，目标继续到 30 度。",
              "源码 · RoboTwin ea8b211，角度为教学设定")
    for i, (label, field) in enumerate([("记录里的目标角", "get_drive_target()"), ("仿真实体的实际角", "get_qpos()")]):
        x = 44 + 448*i
        f.text(x, 109, label, 15, INK, bold=True)
        f.text(x+182, 109, field, 14, INK_2, mono=True)
        def point(j, v):
            return x+44+48*j, 289-v*4.8
        for v in [0, 20, 30]:
            f.text(x, point(0, v)[1]+4, f"{v}°", 13, INK_2)
            f.polyline([point(0, v), point(6, v)], WORLD[1], 1.3)
        f.polyline([point(j, j*5) for j in range(7)], WORLD[4], 3)
        for j in range(7):
            f.dot(*point(j, min(20, 5*j) if i else 5*j), 5, INK, True)
        f.text(x+45, 318, "开始", 13, INK_2, "middle")
        f.text(x+332, 318, "结束", 13, INK_2, "middle")
    return f


def build(out_dir):
    return [fn().save(out_dir) for fn in [press, lever, jacobian, tracking, contact, drive]]


if __name__ == "__main__":
    for path in build(sys.argv[1] if len(sys.argv) > 1 else ROOT / "docs" / "assets"):
        print(path)
