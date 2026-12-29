"""
第 8 章真机素材：从一局公开的 DROID 示范里取出夹爪读数、画面时刻、截帧和一段三视角录像。
来源：DROID 1.0.1，AUTOLab，2023-07-07 09:42:23 这一局（472 步，约 33 秒，真人遥操作，任务是用杯子把小物件倒进碗里），CC BY 4.0。
原始文件（约 37 MB）从 https://storage.googleapis.com/gresearch/robotics/droid_raw/1.0.1/AUTOLab/success/2023-07-07/ 下的同名目录取：
trajectory.h5 与 recordings/MP4/ 下的 22008760.mp4、24400334.mp4、18026681.mp4，放进同一个文件夹。
用法：python3 experiments/ch08_droid_clip.py <原始文件夹> [--no-video]        需要 h5py、numpy、av、pillow，不是标准库脚本，读者不必运行。
输出：experiments/data/ch08_droid_gripper.csv；docs/assets/fig-8-1、8-3 两张截帧图；docs/assets/media/ch08-droid-pour.mp4 与 .webm。
做过的改动：三路画面各裁成 4:3（第二台桌边相机的裁切避开了背景里的人），缩小，加文字标签；录像按真实时间重排速度，没有增删画面。
"""

import csv
import sys
from fractions import Fraction
from multiprocessing import Pool
from pathlib import Path

import av
import h5py
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "docs" / "assets"
FONT = "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc"
BOLD = "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc"
# 每路相机的裁切框（左、上、右、下），原画面 1280 × 720，裁后都是 4:3
VIEWS = {"side1": ("22008760.mp4", (300, 0, 1260, 720)), "side2": ("24400334.mp4", (220, 120, 1020, 720)), "wrist": ("18026681.mp4", (320, 0, 1280, 720))}
PAPER, INK, MUTED = (250, 249, 244), (26, 25, 22), (92, 88, 78)


def signals(raw):
    with h5py.File(raw / "trajectory.h5", "r") as f:
        ts = lambda k: np.array(f["observation/timestamp/" + k]).astype(float)  # noqa: E731
        start = ts("control/step_start")
        capture = ts("cameras/24400334_estimated_capture")
        return {
            "time_s": (start - start[0]) / 1000,
            "command": np.array(f["action/gripper_position"]),
            "measured": np.array(f["observation/robot_state/gripper_position"]),
            "hand_height_m": np.array(f["observation/robot_state/cartesian_position"])[:, 2],
            "image_received_ms": ts("cameras/24400334_frame_received") - capture,
            "image_age_ms": ts("control/control_start") - capture,
        }


def write_csv(sig, path):
    with open(path, "w", newline="", encoding="utf-8") as fh:
        w = csv.writer(fh, lineterminator="\n")
        w.writerow(["step", *sig])
        for i in range(len(sig["time_s"])):
            w.writerow([i, f"{sig['time_s'][i]:.3f}", f"{sig['command'][i]:.4f}", f"{sig['measured'][i]:.4f}", f"{sig['hand_height_m'][i]:.4f}",
                        f"{sig['image_received_ms'][i]:.0f}", f"{sig['image_age_ms'][i]:.0f}"])


STILLS = {130, 154, 156, 170, 194, 214, 222, 300, 320, 438}
SMALL = (400, 300)


def decode(args):
    """一路录像只解码一次：要截图的帧留大图，其余只留录像用的小图。"""
    raw, view, with_video = args
    name, box = VIEWS[view]
    big, small = {}, []
    with av.open(str(raw / name)) as c:
        c.streams.video[0].thread_type = "AUTO"
        for i, x in enumerate(c.decode(video=0)):
            if i in STILLS or with_video:
                im = x.to_image().crop(box)
                if i in STILLS:
                    big[i] = im
                if with_video:
                    small.append(im.resize(SMALL, Image.BILINEAR, reducing_gap=2.0).tobytes())
    return view, big, small


def save(img, name):
    img.save(ASSETS / name, quality=88, optimize=True, progressive=True)
    print(name, img.size, (ASSETS / name).stat().st_size // 1024, "KB")


def grid(big, name, rows, cols, size, head=46):
    """rows：[视角]；cols：[(步号, 大标签, 小标签)]"""
    w, h = size
    gap = 8
    out = Image.new("RGB", (len(cols) * (w + gap) - gap, head + len(rows) * (h + gap) - gap), PAPER)
    d = ImageDraw.Draw(out)
    bold, small = ImageFont.truetype(BOLD, 23), ImageFont.truetype(FONT, 20)
    for c, (_, label, sub) in enumerate(cols):
        x = c * (w + gap)
        d.text((x + 2, 6), label, fill=INK, font=bold)
        d.text((x + 10 + d.textlength(label, font=bold), 9), sub, fill=MUTED, font=small)
    for r, view in enumerate(rows):
        y = head + r * (h + gap)
        for c, (s, _, _) in enumerate(cols):
            out.paste(big[view][s].resize(size, Image.LANCZOS), (c * (w + gap), y))
    save(out, name)


def triptych(big, name, step, labels, size):
    w, h = size
    out = Image.new("RGB", (3 * w + 16, h + 46), PAPER)
    d = ImageDraw.Draw(out)
    bold = ImageFont.truetype(BOLD, 24)
    for c, (view, label) in enumerate(labels):
        out.paste(big[view][step].resize(size, Image.LANCZOS), (c * (w + 8), 46))
        d.text((c * (w + 8) + 2, 6), label, fill=INK, font=bold)
    save(out, name)


def encode(args):
    path, codec, opts, fps, stacks = args
    w, h = SMALL
    with av.open(str(path), "w") as c:
        s = c.add_stream(codec, rate=fps, options=opts)
        s.width, s.height, s.pix_fmt, s.gop_size, s.thread_count = w, 3 * h, "yuv420p", 14, 6
        for data in stacks:
            for p in s.encode(av.VideoFrame.from_image(Image.frombytes("RGB", (w, 3 * h), data))):
                c.mux(p)
        for p in s.encode():
            c.mux(p)
    return f"{path.name} {float(fps):.2f} fps {path.stat().st_size // 1024} KB"


def video(small, sig, folder, pool):
    """三路画面竖着叠成一条，网页里再拆成三格；约每秒一个关键帧，方便拖动。"""
    folder.mkdir(parents=True, exist_ok=True)
    n = len(sig["time_s"])
    fps = Fraction(round((n - 1) / float(sig["time_s"][-1]) * 1000), 1000)
    stacks = [b"".join(small[v][min(i, len(small[v]) - 1)] for v in VIEWS) for i in range(n)]
    jobs = [(folder / "ch08-droid-pour.mp4", "libx264", {"crf": "27", "preset": "medium", "movflags": "+faststart"}, fps, stacks),
            (folder / "ch08-droid-pour.webm", "libvpx-vp9", {"crf": "38", "b": "0", "deadline": "realtime", "cpu-used": "6", "row-mt": "1"}, fps, stacks)]
    for line in pool.imap(encode, jobs):
        print(line)


def main():
    raw, with_video = Path(sys.argv[1]), "--no-video" not in sys.argv
    sig = signals(raw)
    write_csv(sig, ROOT / "experiments" / "data" / "ch08_droid_gripper.csv")
    t = lambda s: f"{sig['time_s'][s]:.1f} 秒"  # noqa: E731
    with Pool(3) as pool:
        done = pool.map(decode, [(raw, v, with_video) for v in VIEWS])
        big, small = {v: b for v, b, _ in done}, {v: s for v, _, s in done}
        grid(big, "fig-8-1-regrasp.jpg", ["side2", "wrist"],
             [(130, "下降", t(130)), (154, "合拢", t(154)), (170, "又松开", t(170)), (194, "再合拢", t(194)), (222, "提起来", t(222))], (300, 225))
        triptych(big, "fig-8-3-three-views.jpg", 300, [("side1", "桌边相机一"), ("side2", "桌边相机二"), ("wrist", "手腕相机")], (480, 360))
        if with_video:
            video(small, sig, ASSETS / "media", pool)


if __name__ == "__main__":
    main()
