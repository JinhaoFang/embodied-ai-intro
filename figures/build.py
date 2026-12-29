"""
一条命令重画全书的代码生成图：python3 figures/build.py [输出目录，默认 docs/assets]
结构图来自 figures/ 下各章的源文件；数据图由 experiments/ 的脚本读真实数据或重新计算后绘制，数字变了图跟着变。
截图类图片（PNG）不在这里生成，来源见 docs/assets/FIGURES.md。规范见 docs/agents/figures.md。
任何一张图违反 tools/figstyle.py 的检查（文字溢出、字号过小、角色色超过 4 种等）都会让构建失败。
"""

import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "figures"))

import ch01  # noqa: E402
import pilot  # noqa: E402
import pilot_ground  # noqa: E402
import fieldwork  # noqa: E402
import panorama  # noqa: E402
import principles  # noqa: E402
import methods  # noqa: E402
import ch02  # noqa: E402
import ch02_extra  # noqa: E402
import ch03  # noqa: E402
import ch03_shapes  # noqa: E402
import ch04  # noqa: E402
import ch04_extra  # noqa: E402
import ch05  # noqa: E402
import ch06  # noqa: E402
import ch07  # noqa: E402
import ch08  # noqa: E402
import ch09  # noqa: E402
import ch10  # noqa: E402
import ch11  # noqa: E402
import ch12  # noqa: E402
import ch13  # noqa: E402
import ch14  # noqa: E402
import ch15  # noqa: E402
import roadmap  # noqa: E402

DATA = ROOT / "experiments" / "data" / "ch06"


def scripts(out):
    py = sys.executable
    runs = [
        [py, "-I", str(ROOT / "experiments" / "ch02_minimal_principles.py"), "--out", str(out)],
        [py, "-I", str(ROOT / "experiments" / "ch03_sim_loop_minimal.py"), "--tunnel", "--out", str(out)],
        [py, "-I", str(ROOT / "experiments" / "ch06_position_sweep.py"), "figure", str(out / "fig-6-3-pilot-grid.svg"),
         "--panel", str(DATA / "pilot-grid.csv"), "预实验：7×7 网格",
         "--title", "成功的区域不是“离得近就行”",
         "--subtitle", "预实验 49 个位置；离底座太近和中段一圈都失败",
         "--evidence", "实测 · Isaac Sim 6.2.0 · 49 局",
         "--alt", "预实验网格的俯视散点图：离底座太近和 x 0.55–0.65 一圈大片失败，更远的两个角反而成功"],
        [py, "-I", str(ROOT / "experiments" / "ch06_position_sweep.py"), "figure", str(out / "fig-6-4-conditions-a-b.svg"),
         "--panel", str(DATA / "A.csv"), "条件 A：x 0.40–0.60，y −0.25–0.25", "0.40", "0.60", "-0.25", "0.25",
         "--panel", str(DATA / "B.csv"), "条件 B：x 0.25–0.75，y −0.45–0.45", "0.25", "0.75", "-0.45", "0.45",
         "--title", "同一个专家、同一套规则，抽样范围一变，成功率就变",
         "--subtitle", "两个条件各 50 局，虚线框是抽样范围；失败都在第一个阶段超时",
         "--evidence", "实测 · Isaac Sim 6.2.0 · 各 50 局",
         "--alt", "条件 A 与 B 的俯视散点图：A 的失败在远离机器人的上边缘，B 的失败集中在 x 0.6 以上和左上角"],
    ]
    for cmd in runs:
        res = subprocess.run(cmd, capture_output=True, text=True)
        if res.returncode != 0:
            sys.stderr.write(res.stdout + res.stderr)
            raise SystemExit(f"失败：{' '.join(cmd[:4])}")


def main():
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "docs" / "assets"
    out.mkdir(parents=True, exist_ok=True)
    for mod in (roadmap, ch01, pilot, pilot_ground, fieldwork, panorama, principles, methods, ch02, ch02_extra, ch03, ch03_shapes, ch04, ch04_extra, ch05, ch06, ch07, ch08, ch09, ch10, ch11, ch12, ch13, ch14, ch15):
        mod.build(out)
    ch10.tree("fig-11-1-sampling").save(out)
    scripts(out)
    print(f"已重画到 {out}")


if __name__ == "__main__":
    main()
