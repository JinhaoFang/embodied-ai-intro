"""第 4 章第 7 节。同一批验证帧、相同的训练帧数，只改变抽样间隔。

运行 python3 -IB experiments/ch04_neighbor_probe.py。读原有十局 CSV，输出到终端。
每局从第 0 帧起取互不重叠的完整 11 帧块，余下不足一块的尾部不用。
固定各块中心做验证，中心前后各 d 帧进入同一个训练池，d 从 1 到 5。
沿用 ch04_demo_to_samples 的 14 维欧氏最近邻与按帧平均的动作绝对误差。
这是一项离线诊断，训练/验证共享回合，不能测得整局泛化或真实闭环成功率。
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from ch04_demo_to_samples import DATA, load, nearest_copy_error  # noqa: E402


def split(episodes, gap):
    if gap not in range(1, 6):
        raise ValueError("gap 应为 1–5 的整数")
    train, val = [], []
    for rows in episodes.values():
        for start in range(0, len(rows) - 10, 11):
            middle = start + 5
            val.append(rows[middle][1:])
            train.extend(rows[middle + delta][1:] for delta in (-gap, gap))
    return train, val


def run(episodes):
    baseline = None
    for gap in range(1, 6):
        train, val = split(episodes, gap)
        if baseline is None:
            baseline = val
        assert val == baseline and len(train) == 2 * len(val)
        yield gap, len(train), len(val), nearest_copy_error(train, val)


if __name__ == "__main__":
    data, _ = load(DATA)
    print("gap,train,validation,mae")
    for d, n, m, error in run(data):
        print(f"{d},{n},{m},{error:.9f}")
