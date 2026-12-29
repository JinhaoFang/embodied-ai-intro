"""
章首路线图：各阶段沿用同一闭环布局；第二阶段更新课程归属标签，组件相对位置固定。
COMPONENTS 定义归属章节，保留第 6 章引用的闭环坐标；CHAPTERS 定义每章的标题、强调对象和步骤。
状态规则：本章出现在组件的章节列表里 → 本章（反白 + 角标）；列表里最早的章节早于本章 → 已学；否则 → 后续（点线）。
输出 fig-0-course-map.svg（README 用）与 fig-N-1-roadmap.svg（各章开头）。
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "tools"))
from figstyle import (  # noqa: E402
    BOOK_ACCENT, BOOK_INK, BOOK_PAPER, BOOK_RULE, BOOK_TEXT, BOOK_TINT,
    Figure, STROKE, STROKE_FOCUS, book_theme,
)

W, H = 920, 504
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
    "policy": dict(label="策略与决策", chapters=[9, 10, 12, 13, 14], chapter_label="第 9–10、12–14 章"),
    "control": dict(chapters=[11]),
    "physics": dict(chapters=[3, 11]),
    "judge": dict(chapters=[6, 15]),
    "sense": dict(chapters=[8]),
    "eval": dict(chapters=[6, 15]),
}

CHAPTERS = {
    1: dict(title="动作改变世界，也改变下一次观测",
            steps=[(1, "输出改变输入"), (2, "三把尺子"), (3, "闭环逐环节"), (4, "换个任务分支"), (5, "看懂成绩单")], overview=True),
    2: dict(title="关节目标经过控制与接触，才变成运动",
            steps=[(1, "动作的旅程"), (2, "自由度"), (3, "两种空间"), (4, "正逆运动学"), (5, "PD 控制器"), (6, "动力学"), (7, "接触")]),
    3: dict(title="物理引擎推进世界，学习框架组织训练",
            steps=[(1, "任务与工具"), (2, "物理推进"), (3, "场景描述"), (4, "软件分层"), (5, "分清缩写"), (6, "按需选型"), (7, "核对一步")]),
    4: dict(title="示范提供样本，策略要靠闭环验证",
            steps=[(1, "四样东西"), (2, "示范到训练集"), (3, "训练与推理"), (4, "误差累积"), (5, "ACT 与扩散"), (6, "模型与训练法")]),
    5: dict(title="动作执行完，任务仍可能失败",
            steps=[(1, "系统分工"), (2, "执行链路"), (3, "完成与成功"), (4, "信息与反馈"), (5, "失败定位"), (6, "换成拉抽屉")]),
    6: dict(title="成功率只适用于测过的条件",
            steps=[(1, "能力主张"), (2, "证据层次"), (3, "测试条件"), (4, "成功率边界"), (5, "失败机制"), (6, "改进方法")]),
    7: dict(title="从指令到结果，六个问题决定在哪里排查",
            steps=[(1, "为什么拆"), (2, "六个问题"), (3, "玩具世界"), (4, "两条规律"), (5, "由谁回答"), (6, "换开局诊断")], overview=True, stage=2),
    8: dict(title="每个读数都要问：看得见吗，准吗，新吗",
            steps=[(1, "三台相机"), (2, "像素与方向"), (3, "合成与预测"), (4, "噪声与偏差"), (5, "旧画面"), (6, "拿住没有"), (7, "排查故障")], stage=2, no=2),
    9: dict(title="计划遇到意外，要根据新状态重新决策",
            steps=[(1, "前提与效果"), (2, "搜索计划"), (3, "监控重规划"), (4, "语言模型"), (5, "真实脚本")], stage=2, no=2),
    10: dict(title="起点和终点都安全，途中仍可能碰撞",
             steps=[(1, "一只杯子"), (2, "画一条路"), (3, "让树长出来"), (4, "一百次找路"), (5, "换个终点"), (6, "选哪种找法"), (7, "卡在哪儿")], stage=2, no=2),
    11: dict(title="同样的位置偏差，刚度越大，接触力越大",
             steps=[(1, "杠杆和力矩"), (2, "关节与手速"), (3, "跟踪与限速"), (4, "受阻与出力"), (5, "接触与约束"), (6, "驱动记录"), (7, "方法选择")], stage=2, no=2),
    12: dict(title="偏离示范后，策略还要能回到正轨",
             steps=[(1, "走出示范"), (2, "补上纠偏"), (3, "多种走法"), (4, "一段动作"), (5, "多久再看"), (6, "接管与恢复"), (7, "换成插内存条")], stage=2, no=2),
    13: dict(title="奖励更高，任务也可能完成得更差",
             steps=[(1, "拿起还是等"), (2, "回报与折扣"), (3, "价值传回去"), (4, "探索与评测"), (5, "奖励漏洞"), (6, "势函数塑形"), (7, "举方块"), (8, "迁到真机")], stage=2, no=2),
    14: dict(title="模型输出的动作要匹配机器人的接口",
             steps=[(1, "开还是合"), (2, "动作词元"), (3, "分多少档"), (4, "动作专家"), (5, "模型内外"), (6, "到了能停吗"), (7, "换一台手臂")], stage=2, no=2),
    15: dict(title="换了任务和身体，最先暴露的弱点也会变",
             steps=[(1, "到站证据"), (2, "六种职责"), (3, "换身体"), (4, "反馈与延迟"), (5, "判分与选型"), (6, "后续路线"), (7, "综合验收")], stage=2, no=2),
}


def state(chapters, ch, overview):
    if overview:
        return "built"
    if ch in chapters:
        return "focus"
    return "built" if min(chapters) < ch else "later"


def chapter_text(chapters):
    return "第 " + "、".join(str(c) for c in chapters) + " 章"


# 一组等比例的线稿，按 40 × 32 的局部坐标绘制。
SYMBOLS = {
    "train": "M4 9 20 2 36 9 20 16Z M4 16 20 23 36 16 M4 23 20 30 36 23",
    "task": "M8 30V3 M8 5Q14 1 21 5T34 5V20Q28 24 21 20T8 20",
    "policy": "M7 16H14Q19 16 19 11V7H33 M19 12V21Q19 26 24 26H33 M29 3 33 7 29 11 M29 22 33 26 29 30 M3 14H7V18H3Z",
    "control": "M4 6H12 M18 6H36 M12 3H18V9H12Z M4 16H24 M30 16H36 M24 13H30V19H24Z M4 26H9 M15 26H36 M9 23H15V29H9Z",
    "physics": "M3 30H20 M6 30V25H17V30 M10 25 5 12 M14 25 10 11 M10 6 24 2 26 6 12 10 M11 9a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0 M25 4 31 11 M28 16 33 11 38 16 M28 16V22 M38 16V22",
    "judge": "M6 11V3H14 M26 3H34V11 M34 21V29H26 M14 29H6V21 M12 16 18 22 29 10",
    "sense": "M3 9H11L14 4H25L29 9H37V29H3Z M27 18a7 7 0 1 1-14 0 7 7 0 0 1 14 0 M30 13H33",
    "eval": "M4 3V29H37 M10 24V17H15V24Z M20 24V10H25V24Z M30 24V4H35V24Z",
}


def wire(f, path, end, direction, label, pos, dashed=False):
    """沿示意的信号方向画实心箭头，文字放在线外。"""
    dash = ' stroke-dasharray="5 5"' if dashed else ""
    f.body.append(f'<path d="{path}" stroke="{BOOK_TEXT}" stroke-width="{STROKE}" fill="none"{dash}/>')
    x, y = end
    f.body.append(f'<path transform="translate({x} {y}) rotate({direction})" d="M0 0L-8 -4V4Z" fill="{BOOK_TEXT}"/>')
    if label in ("动作", "成败"):
        f.body.append(f'<rect x="{pos[0]-17}" y="{pos[1]-13}" width="34" height="17" '
                      f'fill="{BOOK_PAPER}"/>')
    f.text(*pos, label, 14, BOOK_TEXT, "middle")


def node(f, key, rect, component, status):
    x, y, w, h = rect
    cx = x + w / 2
    focus, later = status == "focus", status == "later"
    color = BOOK_TEXT if later else BOOK_INK
    edge = BOOK_INK if focus else BOOK_RULE
    dash = ' stroke-dasharray="2 4"' if later else ""
    fill = BOOK_INK if focus else BOOK_PAPER
    fg = BOOK_PAPER if focus else color
    f.body.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="3" fill="{fill}" '
                  f'stroke="{edge}" stroke-width="{STROKE_FOCUS if focus else STROKE}"{dash}/>')
    role = f._role(component["role"])
    f.body.append(f'<path d="M{x+9} {y+10}h13" stroke="{role}" stroke-width="4"/>')
    if focus:
        f.text(x+w-8, y+(49 if h < 90 else 17), "本章", 13, fg, "end", True)
    compact = key in ("train", "task")
    icon_x, icon_y = (x+9, y+16) if compact else (cx-20, y+9)
    f.body.append(f'<path d="{SYMBOLS[key]}" transform="translate({icon_x} {icon_y})" '
                  f'fill="none" stroke="{fg}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>')
    label = component.get("chapter_label", chapter_text(component["chapters"]))
    if compact:
        f.text(x+58, y+26, component["label"], 16, fg, bold=True, avail=w-65)
        f.text(x+58, y+48, label, 14, fg if focus else BOOK_TEXT, avail=w-65)
    else:
        f.text(cx, y+63, component["label"], 16, fg, "middle", True, avail=w-6)
        f.text(cx, y+84, label, 14, fg if focus else BOOK_TEXT, "middle", avail=w-4)


def draw(ch=None):
    cfg = CHAPTERS.get(ch, {})
    overview = not ch or cfg.get("overview", False)
    core = cfg.get("stage") == 2
    components = {k: {**c, **STAGE2[k]} if core else c for k, c in COMPONENTS.items()}
    title = cfg.get("title", "入门篇六章：先看全景，再展开原理、系统与证据")
    name = f"fig-{ch}-{cfg.get('no', 1)}-roadmap" if ch else "fig-0-course-map"
    focus = [c["label"] for c in components.values() if ch in c["chapters"]]
    alt = ("控制器将策略的动作转成力矩，物理世界产生的测量经传感器反馈给策略。"
           "仿真真值与任务规则用于判定成败，评测汇总结果。训练为策略提供参数。")
    if not overview:
        alt += "本章重点为" + "、".join(focus) + "。"
    if ch:
        alt += "本章路线为" + "、".join(f"第 {n} 节{t}" for n, t in cfg["steps"]) + "。"
    f = Figure(name, W, H if ch else 435, alt=alt)
    f.accessible_title = title
    f.back.append(book_theme())
    f.paper = BOOK_PAPER
    # 书眉、闭环与路径共享两侧页边距，章号不参与信号编码。
    section = "核心能力篇" if core else "入门篇"
    f.text(20, 40, title, 22, BOOK_INK, bold=True, serif=True, avail=718)
    f.text(842, 38, section if ch else "课程全图", 15, BOOK_TEXT, "end")
    f.text(900, 40, f"{ch or 0:02}", 24, BOOK_ACCENT, "end", True, True)
    f.polyline([(20, 59), (900, 59)], BOOK_RULE, 1)
    f.polyline([(20, 59), (66, 59)], BOOK_ACCENT, 3)

    # 和第 6 章的闭环图共用相对位置；章首在左右节点之间给箭头标签留足宽度。
    xs = [20, 208, 396, 584, 772]
    main = ["policy", "control", "physics", "judge", "eval"]
    rects = {key: (x, 190, 128, 98) for x, key in zip(xs, main)}
    rects.update(train=(20, 76, 184, 60), task=(556, 76, 184, 60), sense=(208, 306, 128, 98))
    highlight = ch in ENV_CHAPTERS and not overview
    f.back.append(f'<rect x="181" y="151" width="558" height="266" rx="4" fill="{BOOK_TINT}" '
                  f'stroke="{BOOK_INK if highlight else BOOK_RULE}" stroke-width="{STROKE_FOCUS if highlight else 1}"/>')
    f.text(206, 176, "环境" + (" · 本章" if highlight else ""), 15, BOOK_INK, bold=True)
    f.text(310, 176, "reset 开局，step 推进一步", 14, BOOK_TEXT)
    for key, c in components.items():
        node(f, key, rects[key], c, state(c["chapters"], ch or 0, overview))
    for x, signal in zip(xs[1:], ["动作", "力矩", "真值", "成败"]):
        wire(f, f"M{x-60} 239H{x}", (x,239), 0, signal, (x-30,229))
    wire(f, "M460 288V343Q460 355 448 355H336", (336,355), 180, "读数、画面", (398,344))
    wire(f, "M208 355H96Q84 355 84 343V288", (84,288), -90, "观测", (145,344))
    for x, label in [(84, "参数"), (648, "规则")]:
        wire(f, f"M{x} 136V190", (x,190), 90, label, (x+30,171), True)
    if not overview:
        for i, (style, label) in enumerate([("built", "前文"), ("focus", "本章"), ("later", "后续")]):
            x = 266 + i * 87
            dash = ' stroke-dasharray="2 2"' if style == "later" else ""
            f.body.append(f'<rect x="{x}" y="99" width="18" height="12" rx="1" fill="{BOOK_INK if style == "focus" else BOOK_PAPER}" stroke="{BOOK_TEXT}"{dash}/>')
            f.text(x+26, 111, label, 14, BOOK_TEXT)
    # 颜色沿用全书组件，另列数据来源与判分，避免混淆。
    for i, (role, label) in enumerate([("policy", "策略"), ("env", "环境与物理"),
                                       ("truth", "真值与判分"), ("data", "数据与训练")]):
        x, y = 500 + (i % 2) * 112, 346 + (i // 2) * 28
        f.polyline([(x,y),(x+11,y)], f._role(role), 4)
        f.text(x+21, y+5, label, 14, BOOK_TEXT)
    if ch:
        steps = cfg["steps"]
        f.polyline([(20, 452), (900, 452)], BOOK_RULE, 1)
        width = 880 / len(steps)
        for i, (num, desc) in enumerate(steps):
            x = 20 + width * (i + .5)
            f.body.append(f'<circle cx="{x:.1f}" cy="452" r="12" stroke="{BOOK_RULE}" fill="{BOOK_PAPER}"/>')
            f.text(x, 457, str(num), 14, BOOK_INK, "middle", mono=True)
            f.text(x, 486, desc, 16, BOOK_INK, "middle", avail=width-6)
    return f


def build(out_dir):
    paths = [draw(None).save(out_dir)]
    for ch in CHAPTERS:
        paths.append(draw(ch).save(out_dir))
    return paths


if __name__ == "__main__":
    for p in build(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent / "docs" / "assets"):
        print(p)
