"""共同原理篇中的平面几何和接触算例。静态图的读数对应各节给出的条件。"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
from figstyle import BELIEF, CUP, CUP_SHADE, Figure, INK, INK_2, WHITE, WORLD  # noqa: E402

G1, G2, G3, G4, G5 = WORLD


def axes(f, x, y, directions):
    for dx, dy in directions:
        a, b = x + dx * 38, y + dy * 38
        f.polyline([(x, y), (a, b)], G5, 2)
        f.polyline([(a - dx * 6 + dy * 4, b - dy * 6 - dx * 4), (a, b),
                    (a - dx * 6 - dy * 4, b - dy * 6 + dx * 4)], G5, 2)
    f.dot(x, y, 4, G5)


def frames(out):
    f = Figure("fig-7-1-frames", 840, 432,
               title="转动手腕，只有手上读到的坐标变了",
               subtitle="俯视桌面，每格 10 厘米。箭头是各轴的正方向，圆片始终在同一处。",
               evidence="计算 · 平面坐标换算，长度与方向为教学设定",
               alt="圆片在房间里和相机下的位置都不变。手向右转四分之一圈，圆片相对手的坐标由（20，−10）变成（10，20）。")
    for x in range(40, 441, 50):
        f.polyline([(x, 82), (x, 382)], G1, 1)
    for y in range(82, 383, 50):
        f.polyline([(40, y), (440, y)], G1, 1)
    f.polyline([(290, 282), (290, 182), (340, 182)], G4, 1.6, "4 4")
    axes(f, 40, 382, [(1, 0), (0, -1)])
    axes(f, 240, 132, [(1, 0), (0, 1)])
    axes(f, 290, 282, [(0, -1), (-1, 0)])
    f.text(51, 365, "房间", 14, halo=True)
    f.text(226, 136, "相机正下方", 14, INK, "end", halo=True)
    f.text(290, 309, "手", 14, INK, "middle", halo=True)
    f.dot(340, 182, 14, CUP_SHADE)
    f.dot(340, 180, 13, CUP)
    f.text(364, 187, "圆片", 14, halo=True)
    f.text(475, 103, "从哪里量", 13, INK_2)
    f.text(595, 103, "依次朝哪边", 13, INK_2)
    f.text(765, 103, "读数（厘米）", 13, INK_2, "middle")
    for i, (who, direction, value) in enumerate([
            ("房间原点", "右、上", "（60，40）"), ("相机正下方", "右、下", "（20，10）"),
            ("手朝上", "上、左", "（20，−10）"), ("手转向右边", "右、上", "（10，20）")]):
        y = 151 + 58 * i
        f.polyline([(475, y - 30), (812, y - 30)], G1, 1)
        f.text(475, y, who, 15, bold=i >= 2)
        f.text(595, y, direction, 15)
        f.text(765, y, value, 15, INK, "middle", i >= 2)
    f.text(475, 373, "桌上的虚线沿着手朝上时的两根轴量。", 14, INK_2)
    f.save(out)



def rect(f, x, y, w, h, fill, r=0):
    f.body.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}"/>')


def window(f, x, y, square):
    if square:
        rect(f, x-16, y-16, 32, 32, G4)
        rect(f, x-12, y-12, 24, 24, G1)
    else:
        f.body.append(f'<circle cx="{x}" cy="{y}" r="16" fill="{G1}" stroke="{G4}" stroke-width="4"/>')
    f.polyline([(x, y-14), (x, y+14)], G4, 2)
    f.polyline([(x-14, y), (x+14, y)], G4, 2)


def corridor(out):
    f = Figure("fig-8-1-corridor", 840, 364,
               title="门和壁灯都一样，窗的形状区分了停车点",
               subtitle="小车在一扇门前静止。散点标出符合画面的停车点，镜头每次只能看见一样东西。",
               evidence="归纳 · 走廊为教学设定，假定记录和窗形都可靠",
               alt="墙面图上两扇相同的门右边各有一盏灯，左边分别有圆窗和方窗。只看门或灯都有两处可能，看清窗的形状才能认出停车点。")
    for i, start in enumerate([24, 434]):
        f.text(start + 190, 101, ("只看门", "向左看见方窗")[i], 15, INK, "middle", True)
        f.polyline([(start, 242), (start + 380, 242)], G4, 1.5)
        for j in range(2):
            x = start + 92 + j * 196
            rect(f, x-31, 128, 62, 113, G4)
            rect(f, x-27, 132, 54, 109, G1)
            rect(f, x+4, 191, 16, 4, G5, 2)
            window(f, x-61, 166, j)
            rect(f, x+57, 151, 12, 30, G4, 2)
            rect(f, x+54, 156, 18, 17, G1, 3)
            if not i or j:
                for a in range(-3, 4):
                    for b in range(-2, 3):
                        if a*a + 2*b*b <= 10:
                            f.dot(x+5*a, 267+5*b, 1.8, BELIEF)
        f.text(start+190, 310, ("两处都可能", "只剩右边这一处")[i], 15, INK, "middle")
    f.save(out)


def elbows(out):
    f = Figure("fig-9-1-elbows", 840, 414,
               title="手尖到达同一处，肘换一侧就能避开立柱",
               subtitle="俯视终点。两节各长 25 厘米，取餐点在肩正前方 30 厘米。两条细虚线是能安放肘的圆弧。",
               evidence="计算 · 平面两连杆，图中只检查终点的几何碰撞",
               alt="从下面的肩伸向同一个黄点，肘朝右会碰到立柱，肘朝左就能避开。两种终点姿势的手尖位置相同，前臂方向不同。")
    for i, x in enumerate([222, 618]):
        shoulder, target = (x, 282), (x, 126)
        elbow = (x + (1 - 2*i)*104, 204)
        for y, sign in [(282, 1), (126, 0)]:
            f.body.append(f'<path d="M{x-130} {y}A130 130 0 0 {sign} {x+130} {y}" '
                          f'stroke="{G2}" fill="none" stroke-dasharray="4 4" stroke-width="1.5"/>')
        f.body.append(f'<circle cx="{x+104}" cy="204" r="20.8" fill="{G2}" stroke="{G4}" stroke-width="1.5"/>')
        f.text(x+123, 170, "立柱", 14, INK_2, "middle", halo=True)
        f.polyline([shoulder, elbow, target], G5, 10.4)
        f.dot(*shoulder, 9, G5)
        f.dot(*shoulder, 3, WHITE)
        f.dot(*elbow, 7, G5)
        f.dot(*elbow, 4, WHITE)
        f.dot(*target, 9, CUP)
        f.text(x, 104, "取餐点", 14, INK, "middle")
        f.text(x, 310, "肩", 14, INK, "middle")
        f.text(elbow[0]+(35 if not i else -19), 209, "肘", 14, INK, "middle", halo=True)
        f.text(x, 343, ("朝右，肘会碰柱", "朝左，终点能放下")[i], 15, INK, "middle", True)
    f.save(out)


def surface(out):
    f = Figure("fig-10-1-surface", 840, 408,
               title="板擦已经停住，降低目标还会增加下压力",
               subtitle="侧面看同一块桌面。虚线标出目标高度，黄块下沿是板擦实际停下的位置。竖直偏差已放大。",
               evidence="计算 · 静止时的弹簧模型，偏离 1 毫米多压 2 牛",
               alt="目标在桌面上方时板擦跟到目标。目标低于桌面以后，板擦留在桌面，目标越低，静止时向下压的力越大。")
    for i, t in enumerate([-3, 2, 5]):
        x, base = 154 + i*266, 221
        y, target = base + min(t, 0)*12, base + t*12
        f.text(x, 105, "目标高 3 毫米" if t < 0 else f"目标低 {t} 毫米", 15, INK, "middle", True)
        rect(f, x-113, base, 226, 13, G2, 2)
        f.polyline([(x-113, base), (x+113, base)], G4, 2)
        rect(f, x-7, 123, 14, y-123-25, G3)
        rect(f, x-28, y-37, 56, 14, G4, 4)
        rect(f, x-55, y-25, 110, 25, CUP, 3)
        rect(f, x-55, y-5, 110, 5, CUP_SHADE)
        for a in [x-80, x+80]:
            f.polyline([(a, min(base, target)), (a, max(base, target))], G3, 1.4)
        f.polyline([(x-113, target), (x+113, target)], G5, 2, "5 4")
        f.text(x, 324, f"下压力 {max(t, 0)*2} 牛", 15, INK, "middle", True)
        f.text(x, 352, ["悬空", "停在桌面", "仍在桌面"][i], 14, INK_2, "middle")
    f.save(out)


def fixture(out):
    f = Figure("fig-12-1-fixture", 840, 375,
               title="一个凸包会封住槽口，分成三块才能留出空隙",
               subtitle="同一个请求位置。黄色是榫头，灰色是底座。虚线标出榫头和凸包重叠的部分。",
               evidence="计算 · 教学截面，只检查两个形状是否相交",
               alt="同一只凹槽底座，外观看得见缺口。单个凸包会封住入口，拆成底板和两面侧壁，居中的榫头才有空隙。")
    for i, x in enumerate([150, 420, 690]):
        f.text(x, 104, ["外观", "碰撞体 · 一个凸包", "碰撞体 · 三个长方体"][i], 15, INK, "middle", True)
        # 2.5 像素/毫米。槽口 y=184，榫头向下进入 20 毫米，槽深 32 毫米。
        if i == 1:
            rect(f, x-100, 184, 200, 120, G3)
        else:
            rect(f, x-100, 264, 200, 40, G3)
            rect(f, x-100, 184, 50, 80, G3)
            rect(f, x+50, 184, 50, 80, G3)
            if i == 2:
                f.polyline([(x-100, 264), (x-50, 264)], WHITE, 2)
                f.polyline([(x+50, 264), (x+100, 264)], WHITE, 2)
        rect(f, x-20, 124, 40, 110, CUP)
        if i == 1:
            f.polyline([(x-20, 184), (x+20, 184), (x+20, 234), (x-20, 234), (x-20, 184)], INK, 2, "4 4")
        f.text(x, 332, ["槽口清楚可见", "请求位置与底座重叠", "榫头与两壁都有间隙"][i], 14, INK_2, "middle")
    f.save(out)


def build(out):
    frames(out)
    corridor(out)
    elbows(out)
    surface(out)
    fixture(out)
