"""图 1.4。python3 figures/pilot_demo.py 从随书录像截帧。

Khazatsky 等，DROID 1.0.1，CC BY 4.0，出处及录像处理见 THIRD_PARTY.md。
三台相机从上到下各占 400 × 300 像素。这里只取第二台的同一区域。
需要带 drawtext 滤镜的 FFmpeg、fc-match 和 Noto Sans CJK SC 字体。
"""

import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "docs" / "assets"
sys.path.insert(0, str(ROOT / "tools"))
from figstyle import BOOK_INK, BOOK_PAPER, MEASURE_FONT  # noqa: E402

STILLS = {154: "第一次合拢", 170: "又松开了", 194: "第二次合拢", 222: "杯子离开桌面"}


def main():
    font = subprocess.check_output(
        ["fc-match", "-f", "%{file}", MEASURE_FONT + ":style=Bold"], text=True
    )
    pick = "+".join(f"eq(n,{n})" for n in STILLS)
    filters = [
        f"select='{pick}'",
        "crop=218:210:156:354",
        f"tile=4x1:padding=8:color={BOOK_PAPER}",
        f"pad=iw:ih+46:0:46:{BOOK_PAPER}",
    ]
    for i, label in enumerate(STILLS.values()):
        filters.append(
            f"drawtext=fontfile='{font}':text='{label}':fontcolor={BOOK_INK}:"
            f"fontsize=24:x={226 * i + 5}:y=(46-text_h)/2"
        )
    subprocess.run([
        "ffmpeg", "-v", "error", "-y", "-hwaccel", "none", "-i", ASSETS / "media/ch08-droid-pour.mp4",
        "-vf", ",".join(filters), "-frames:v", "1", "-q:v", "2", ASSETS / "fig-1-4-demo.jpg",
    ], check=True)


if __name__ == "__main__":
    main()
