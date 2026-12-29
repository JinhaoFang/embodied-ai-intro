"""第 7 章网页所用的数值记录，由原实验直接生成，不实现第二套运动模型。

python3 -I experiments/ch07_web_traces.py --out 一个新目录
--quick 只生成快速可重建的回放和估计曲线。默认另跑抓前、抓后及理想执行对照。
run = 配置顺序号 × 3 + 场景顺序号，顺序沿用原汇总表，再接 EXTRA。
step 为循环的步号，单步 0.1 s。每 5 步取一条记录，并保留阶段切换、扰动前后的相邻步和结局。
回放位置和估计标准差单位 mm（保留两位小数），估计误差曲线单位 m。robot 与 cup 是该步执行后的状态，估计来自该步决策之前。
phase 依次为接近、抓取、运送、走完步骤。outcome 按原实验 OUTCOME_NAMES 顺序编码。
exposure 表使用 0 未到时刻已结束、1 已拿到、2 未换位置、3 扰动成功。
"""
import argparse
import csv
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import ch07_capability_bench as bench  # noqa: E402

SEED = 2
N = 200
EXTRA = [
    ("只取消抓前检查", {"planner": "no_gate"}),
    ("只取消抓后重试", {"planner": "no_retry"}),
    ("执行准确有反馈", {"exec": "perfect"}),
    ("执行准确无反馈", {"exec": "perfect", "control": "open"}),
]
PHASES = ["approach", "grasp", "carry", "done"]


def replay(folder):
    original = bench.sample_world(random.Random(SEED))
    with (folder / "ch07_replay.csv").open("w", newline="", encoding="utf-8") as output:
        writer = csv.writer(output, lineterminator="\n")
        writer.writerow("run,step,x,y,cx,cy,ex,ey,sigma,ax,ay,bx,by,dx,dy,phase,outcome".split(","))
        for i, (_, config) in enumerate(bench.CONFIGS + EXTRA):
            for j, scene in enumerate(bench.SCENARIOS):
                trace = []
                result = bench.run_episode(SEED, scene, config, trace)
                chosen = set(range(0, len(trace), 5)) | {len(trace) - 1}
                for k in range(1, len(trace)):
                    if trace[k][-1] != trace[k - 1][-1] or trace[k][0] in (bench.CHAIR_T, bench.CUP_T):
                        chosen.update((k - 1, k))
                for k in sorted(chosen):
                    t, robot, cup, estimate, std, phase = trace[k]
                    chairs = original["chairs"] if t < bench.CHAIR_T else result["chairs"]
                    fields = [*robot, *cup, *estimate, std, *chairs[0], *chairs[1], *chairs[2]]
                    writer.writerow([i * 3 + j, k, *(round(v * 1000, 2) for v in fields),
                                     PHASES.index(phase), list(bench.OUTCOME_NAMES).index(result["outcome"])])


def estimates(folder):
    tracks = bench.estimator_tracks(N)
    with (folder / "ch07_estimates.csv").open("w", newline="", encoding="utf-8") as output:
        writer = csv.writer(output, lineterminator="\n")
        writer.writerow(["step", "single", "zero", "slow", "fast"])
        for step, row in enumerate(zip(*(tracks[key] for key in ("只看当前一帧", "q = 0", "q = 1e-4", "q = 1e-3")))):
            writer.writerow([step, *(f"{value:.6f}" for value in row)])


def checks(folder):
    table = {}
    for name, config in EXTRA:
        for scene in bench.SCENARIOS:
            rows = bench.run_cell((config, scene, range(1, N + 1)))
            table[name, scene] = bench.summarize(rows)
            print(name, scene, table[name, scene]["counts"], flush=True)
    bench.write_csv(table, folder / "ch07_checks.csv")


def exposure(folder):
    """同一批种子逐对保留是否真的移杯，避免把指定场景当成实际事件。"""
    with (folder / "ch07_exposure.csv").open("w", newline="", encoding="utf-8") as output:
        writer = csv.writer(output, lineterminator="\n")
        writer.writerow(["seed", "base_event", "base_success", "old_event", "old_success"])
        for seed in range(1, N + 1):
            row = [seed]
            for options in ({}, {"est": "kalman0"}):
                events = []

                def record(holding, before, after):
                    events.append(1 if holding else 2 if before == after else 3)

                outcome = bench.run_episode(seed, "杯子被挪", options, hooks={"on_move": record})
                assert len(events) <= 1
                row.extend([events[0] if events else 0, int(outcome["outcome"] == "success")])
            writer.writerow(row)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", required=True, type=Path)
    parser.add_argument("--quick", action="store_true")
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    replay(args.out)
    estimates(args.out)
    if not args.quick:
        checks(args.out)
        exposure(args.out)
