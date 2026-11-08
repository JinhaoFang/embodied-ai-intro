"""
章首路线图：各阶段沿用同一闭环布局；第二阶段更新课程归属标签，组件位置固定。
COMPONENTS 定义位置与归属章节（改位置等于让读者重学一遍，非必要不改）；CHAPTERS 定义每章的标题、强调对象和步骤。
状态规则：本章出现在组件的章节列表里 → 本章（加粗 + 角标）；列表里最早的章节早于本章 → 已学；否则 → 后续（点线）。
输出 fig-0-course-map.svg（README 用）与 fig-N-1-roadmap.svg（各章开头）。
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "tools"))
from figstyle import Figure  # noqa: E402

W, H = 920, 560
C0, C1, C2, C3, C4 = 24, 206, 388, 584, 766
BW = 146
TOP, MID, BOT = 92, 204, 300
TH, MH, BH = 52, 60, 50
ENV = (C1 - 18, 156, C3 + BW + 18 - (C1 - 18), BOT + BH + 16 - 156)

COMPONENTS = {
    "train": dict(xy=(C0, TOP, BW, TH), label="示范 → 训练", role="data", chapters=[4]),
    "task": dict(xy=(C3, TOP, BW, TH), label="任务与成功规则", role="neutral", chapters=[1, 5]),
    "policy": dict(xy=(C0, MID, BW, MH), label="策略", role="policy", chapters=[1, 4, 5]),
    "control": dict(xy=(C1, MID, BW, MH), label="控制器", role="env", chapters=[2, 5]),
    "physics": dict(xy=(C2, MID, BW + 30, MH), label="物理 / 仿真器", role="env", chapters=[2, 3, 5]),
    "judge": dict(xy=(C3 + 30, MID, BW - 30, MH), label="成功判定", role="truth", chapters=[1, 5]),
    "sense": dict(xy=(C1, BOT, BW, BH), label="传感器与观测", role="env", chapters=[1, 5]),
    "eval": dict(xy=(C4, MID, BW - 12, MH), label="评测与能力边界", role="truth", chapters=[1, 6]),
}
ENV_CHAPTERS = [1, 3, 5]

STAGE2 = {
    "train": dict(label="数据与训练", chapters=[12, 13, 14], chapter_label="第 12–14 章"),
    "task": dict(chapters=[9, 15]),
    "policy": dict(label="策略与决策", chapters=[9, 12, 13, 14], chapter_label="第 9、12–14 章"),
    "control": dict(chapters=[10, 11]),
    "physics": dict(chapters=[3, 11]),
    "judge": dict(chapters=[6, 15]),
    "sense": dict(chapters=[8]),
    "eval": dict(chapters=[6, 15]),
}

CHAPTERS = {
    1: dict(title="第 1 章先把整个闭环走一遍，后面五章各打开其中一块",
            subtitle="章首路线图 · 组件位置全书固定；框里写着讲它的章",
            steps=[(1, "输出改变输入"), (2, "三把尺子"), (3, "闭环逐环节"), (4, "换个任务分支"), (5, "必做：看回放")],
            span="第 1–5 节", overview=True),
    2: dict(title="第 2 章打开“动作 → 物理运动”这一段",
            subtitle="章首路线图 · 本章加粗，已学实线，后续点线",
            steps=[(1, "动作的旅程"), (2, "自由度"), (3, "两种空间"), (4, "正逆运动学"), (5, "PD 控制器"), (6, "动力学"), (7, "接触")],
            span="第 1–7 节"),
    3: dict(title="第 3 章看清“环境”由哪几层软件搭起来",
            subtitle="章首路线图 · 本章加粗，已学实线，后续点线",
            steps=[(1, "职责总览"), (4, "软件分层"), (2, "物理推进"), (3, "场景描述"), (6, "按需选型"), (7, "实践检查")],
            span="第 1–7 节"),
    4: dict(title="第 4 章回答策略从哪里来：示范 → 训练集 → 策略",
            subtitle="章首路线图 · 本章加粗，已学实线，后续点线",
            steps=[(1, "四样东西"), (2, "示范到训练集"), (3, "训练与推理"), (4, "误差累积"), (5, "ACT 与扩散"), (6, "模型与训练法")],
            span="第 1–6 节"),
    5: dict(title="第 5 章把各部分接回系统：信息、动作和判分怎样协同",
            subtitle="章首路线图 · 本章加粗，已学实线，后续点线",
            steps=[(1, "系统分工"), (2, "执行链路"), (3, "完成与成功"), (4, "信息与反馈"), (5, "失败定位"), (6, "回到地图")],
            span="第 1–6 节"),
    6: dict(title="第 6 章把表现放回条件：一次成功支持多大的能力结论",
            subtitle="章首路线图 · 本章加粗，已学实线，后续点线",
            steps=[(1, "能力主张"), (2, "证据层次"), (3, "测试条件"), (4, "成功率边界"), (5, "失败机制"), (6, "改进方法")],
            span="第 1–6 节"),
    7: dict(title="第 7 章把一句指令拆成六个问题，看每个问题没人回答时怎样失败",
            subtitle="第二阶段导览 · 沿用原来的闭环位置，框内数字对应后续章节",
            steps=[(1, "为什么拆"), (2, "六个问题"), (3, "玩具世界"), (4, "两条规律"), (5, "由谁回答"), (6, "必做：诊断")],
            span="第 1–6 节", overview=True, stage=2),
    8: dict(title="第 8 章打开“传感器与观测”：测量怎样变成位置，偏差为什么平均不掉",
            subtitle="第二阶段 · 本章加粗，已学实线，后续点线",
            steps=[(1, "为什么学"), (2, "像素到位置"), (3, "加权合成"), (4, "更新与遗忘"), (5, "噪声与偏差"), (6, "标定"), (7, "必做：诊断")],
            span="第 1–7 节", stage=2),
    9: dict(title="第 9 章打开“目标与决策”：目标怎样拆成子任务，失败后怎样改计划",
            subtitle="第二阶段 · 本章加粗，已学实线，后续点线",
            steps=[(1, "为什么学"), (2, "状态与前提"), (3, "搜索计划"), (4, "监控重规划"), (5, "语言模型"), (6, "真实系统"), (7, "必做：诊断")],
            span="第 1–7 节", stage=2),
    10: dict(title="第 10 章打开运动规划：在“姿态的空间”里找一条不撞的路",
             subtitle="第二阶段 · 本章加粗，已学实线，后续点线",
             steps=[(1, "为什么学"), (2, "姿态是一个点"), (3, "怎样找路"), (4, "采样的代价"), (5, "真实系统"), (6, "必做：预测")],
             span="第 1–6 节", stage=2),
    11: dict(title="第 11 章打开控制与执行：命令怎样变成运动，位置误差怎样变成力",
             subtitle="第二阶段 · 本章加粗，已学实线，后续点线",
             steps=[(1, "为什么学"), (2, "杠杆两面"), (3, "关节到手"), (4, "伸直失控"), (5, "控制与刚度"), (6, "接触与力"), (8, "必做：预测")],
             span="第 1–8 节", stage=2),
    12: dict(title="第 12 章打开“示范与训练”：照着示范学，失败从哪来",
             subtitle="第二阶段 · 本章加粗，已学实线，后续点线",
             steps=[(1, "为什么学"), (2, "示范变数据"), (3, "没见过"), (4, "DAgger"), (5, "取平均"), (6, "动作块"), (8, "必做：诊断")],
             span="第 1–8 节", stage=2),
    13: dict(title="第 13 章打开“示范与训练”的另一条路：只给奖励，让机器人试错",
             subtitle="第二阶段 · 本章加粗，已学实线，后续点线",
             steps=[(1, "为什么学"), (2, "回报与折扣"), (3, "价值"), (4, "探索"), (5, "奖励漏洞"), (6, "势函数塑形"), (8, "必做：诊断")],
             span="第 1–8 节", stage=2),
    14: dict(title="第 14 章打开预训练模型：画面、语言和动作接进同一个模型",
             subtitle="第二阶段 · 本章加粗，已学实线，后续点线",
             steps=[(1, "为什么学"), (2, "动作当词元"), (3, "分多少档"), (4, "动作专家"), (5, "六个问题"), (6, "能否直接用"), (7, "必做：判断")],
             span="第 1–7 节", stage=2),
    15: dict(title="第 15 章回到全景：同一棵能力树，换任务、换身体时分量怎样变",
             subtitle="第二阶段 · 本章加粗，已学实线，后续点线",
             steps=[(1, "为什么学"), (2, "总表"), (3, "换任务"), (4, "换身体"), (5, "检查表"), (6, "选路线")],
             span="第 1–6 节", stage=2),
}


def state(chapters, ch, overview):
    if overview:
        return "built"
    if ch in chapters:
        return "focus"
    return "built" if min(chapters) < ch else "later"


def chapter_text(chapters):
    return "第 " + "、".join(str(c) for c in chapters) + " 章"


def draw(ch=None):
    cfg = CHAPTERS.get(ch) if ch else None
    overview = ch is None or cfg.get("overview", False)
    components = ({key: {**value, **STAGE2[key]} for key, value in COMPONENTS.items()}
                  if cfg and cfg.get("stage") == 2 else COMPONENTS)
    if ch is None:
        title = "入门篇六章：先看全景，再展开原理、系统与证据"
        subtitle = "闭环表示运行系统视角；领域全景另见知识地图"
        h = H - 120
        name = "fig-0-course-map"
        alt = ("课程地图。策略输出动作给控制器，控制器把力矩交给物理与仿真器，传感器把读数和画面变成观测送回策略，"
               "构成闭环；成功判定读真值，按任务规则判分，评测汇总成功率；示范经训练得到策略的参数。"
               "每个框标出对应章节：第 2 章展开运动，第 3 章展开仿真，第 4 章展开学习，第 5 章接回系统，第 6 章解释能力边界。")
    else:
        title, subtitle = cfg["title"], cfg["subtitle"]
        h = H
        name = f"fig-{ch}-1-roadmap"
        focus = [components[k]["label"] for k in components if ch in components[k]["chapters"]]
        alt = (f"第 {ch} 章章首路线图。全书固定的闭环地图：策略、控制器、物理与仿真器、传感器与观测、成功判定、评测、"
               f"任务规则、示范与训练。" + ("本章把整圈走一遍。" if overview else f"本章强调：{'、'.join(focus)}。")
               + "下方步骤条列出本章各节：" + "、".join(f"第 {n} 节{t}" for n, t in cfg["steps"]) + "。")
    f = Figure(name, W, h, title=title, subtitle=subtitle, alt=alt)

    env_state = "built" if overview else ("focus" if ch in ENV_CHAPTERS and ch != 1 else "built")
    x, y, w, hh = ENV
    f.container(x, y, w, hh, "环境：reset 开局，step 推进一步", kind="focus" if env_state == "focus" else "system")
    if env_state == "focus":
        f.badge(x + w - 10, y + hh, "本章", "#1F2328")

    for key, c in components.items():
        bx, by, bw, bh = c["xy"]
        st = state(c["chapters"], ch or 0, overview)
        f.box(bx, by, bw, bh, c["label"], sub=c.get("chapter_label", chapter_text(c["chapters"])), role=c["role"], state=st)

    def mid_r(k):
        x0, y0, w0, h0 = components[k]["xy"]
        return x0 + w0, y0 + h0 / 2

    def mid_l(k):
        x0, y0, w0, h0 = components[k]["xy"]
        return x0, y0 + h0 / 2

    px, py, pw, ph = components["policy"]["xy"]
    f.arrow([mid_r("policy"), mid_l("control")], "动作")
    f.arrow([mid_r("control"), mid_l("physics")], "力矩")
    f.arrow([mid_r("physics"), mid_l("judge")], "真值")
    jx, jy, jw, jh = components["judge"]["xy"]
    f.arrow([mid_r("judge"), mid_l("eval")], "成败")
    phx, phy, phw, phh = components["physics"]["xy"]
    sx, sy, sw, sh = components["sense"]["xy"]
    f.arrow([(phx + phw / 2, phy + phh), (phx + phw / 2, sy + sh / 2), (sx + sw, sy + sh / 2)], "读数、画面",
            label_at=(phx + phw / 2 - 30, sy + sh / 2 - 8))
    f.arrow([(sx, sy + sh / 2), (px + pw / 2, sy + sh / 2), (px + pw / 2, py + ph)], "观测",
            label_at=(px + pw / 2 + 36, sy + sh / 2 - 8))
    tx, ty, tw, th = components["task"]["xy"]
    f.arrow([(jx + jw / 2, ty + th), (jx + jw / 2, jy)], "规则", kind="rule", label_at=(jx + jw / 2 - 8, (ty + th + jy) / 2 + 14),
            anchor="end")
    rx, ry, rw, rh = components["train"]["xy"]
    f.arrow([(rx + rw / 2, ry + rh), (rx + rw / 2, py)], "参数", kind="rule", label_at=(rx + rw / 2 + 8, (ry + rh + py) / 2 + 14),
            anchor="start")

    if ch is not None:
        f.strip(24, 386, W - 48, f"本章 {len(cfg['steps'])} 步（对应{cfg['span']}，圈里是节号）", cfg["steps"])

    items = [("state", "built", "已学"), ("state", "focus", "本章"), ("state", "later", "后续章节")] if not overview else []
    items += [("role", "policy", "策略"), ("role", "env", "环境与物理"), ("role", "truth", "真值与判分"), ("role", "data", "数据与训练")]
    f.legend(items, y=h - 22)
    return f


def build(out_dir):
    paths = [draw(None).save(out_dir)]
    for ch in CHAPTERS:
        paths.append(draw(ch).save(out_dir))
    return paths


if __name__ == "__main__":
    for p in build(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent / "docs" / "assets"):
        print(p)
