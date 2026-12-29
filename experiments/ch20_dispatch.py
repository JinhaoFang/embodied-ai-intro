"""第 20 章。重算旧版位置记录的三个筛选方案。只读 CSV，不启动模拟器。"""
import argparse
import csv
import json
from pathlib import Path

DATA = Path(__file__).resolve().parent / "data" / "ch06"
SCOPES = ("全部", "常用区", "近半区")


def read(group):
    with (DATA / (group + ".csv")).open(encoding="utf-8", newline="") as stream:
        rows = list(csv.DictReader(stream))
    if any(r["result"] not in {"FAIL", "SUCCESS"} for r in rows):
        raise ValueError(f"{group} 有无效局，请单独报告后再重算")
    coords = {(float(r["x"]), float(r["y"])) for r in rows}
    if len(coords) != len(rows):
        raise ValueError(f"{group} 有重合位置，无法按位置唯一配对")
    return rows


def decisions(rows, scope):
    """按原始顺序返回通过、失败或未接，各位置只出现一次。"""
    result = []
    for r in rows:
        x, y = float(r["x"]), float(r["y"])
        inside = .40 <= x <= .60 and abs(y) <= .25
        eligible = (True, inside, inside and x < .50)[scope]
        result.append(r["result"] if eligible else "SKIP")
    return result


def count(jobs, price):
    ok, fail, skip = [jobs.count(key) for key in ("SUCCESS", "FAIL", "SKIP")]
    return {"ok": ok, "fail": fail, "skip": skip, "cost": skip + price * fail}


def rechecked(rows, later):
    first = {(float(r["x"]), float(r["y"])): r for r in rows if r["result"] == "FAIL"}
    again = {(float(r["x"]), float(r["y"])): r for r in later}
    if first.keys() != again.keys() or any(r["phase"] != "APPROACH_PICK" for r in first.values()):
        raise ValueError("延长时限的样本与第一批接近阶段超时的位置不符")
    return [(r["index"], again[p]["index"]) for p, r in first.items() if again[p]["result"] == "SUCCESS"]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--price", type=int, choices=range(1, 11), default=2, help="处理一次失败的假设代价")
    parser.add_argument("--json", action="store_true")
    args = parser.parse_args()
    report = {}
    for group in ("A", "B"):
        rows = read(group)
        stats = [count(decisions(rows, i), args.price) for i in range(len(SCOPES))]
        pairs = rechecked(rows, read(group + "-timeout3"))
        report[group] = {"stats": stats, "changed": pairs}
        if not args.json:
            print(group, "完成 / 失败 / 未接 / 假设代价（一次失败算", args.price, "份）")
            for name, c in zip(SCOPES, stats):
                print(name, c["ok"], c["fail"], c["skip"], c["cost"])
            print("延长时限后成功的原编号与复测编号", pairs)
    if args.json:
        print(json.dumps(report))


if __name__ == "__main__":
    main()
