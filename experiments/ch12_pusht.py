"""第 12 章 · 读 PushT 汇总，或用本地模型重新评测。默认不导入任何训练框架。

python3 -IB experiments/ch12_pusht.py
python3 -IB experiments/ch12_pusht.py --rerun MODEL_DIR --episodes 2 --prefix 8 --out trial.jsonl

历史 CSV 取自 2026-12-25 的五行实测汇总，只保留前缀、成功数、总局数和平均最高奖励。
原测为 lerobot/diffusion_pusht、LeRobot 0.7.1、PyTorch 2.15.0，100 局整批、
gym_pusht/PushT-v0、pixels_agent_pos、仿真上限 300 步、每组 torch.manual_seed(0)、
DDIM 10 步。不含逐局成绩、权重哈希、gym-pusht 版本或完整调用参数。
种子 100000–100099 来自原脚本，分片数按其默认 8 还原。CSV 不用于比较实际时延。

--rerun 是整理后的 CPU 复测入口，要求已有本地模型文件和兼容环境，不安装或下载。
可核对的参考配置为 https://huggingface.co/lerobot/diffusion_pusht/tree/046fc281b07dcb97b191aaf3d48b457347f3dabe
模型和预处理参数不随书分发。整批推理开销大，先少量试通。复测串行推进环境，
保持同样的分片排列和固定批量。历史脚本在某局首次成功后仍推进到 300 步但不再计分，
这里冻结该槽观测，不对已结束的环境继续发命令。设备、版本、批量或排列变化可能影响结果。
新日志记逐局结果和模型文件摘要。只比较同一日志内的条件，不覆盖原数据。
"""
import argparse
import csv
import hashlib
import json
import os
from importlib.metadata import version
from pathlib import Path

DATA = Path(__file__).with_name("data") / "ch12_pusht.csv"
PREFIXES = (1, 2, 4, 8, 15)
HORIZON, HISTORY, MAX_STEPS = 16, 2, 300
MODEL_FILES = ("config.json", "model.safetensors", "policy_preprocessor.json", "policy_postprocessor.json",
               "policy_preprocessor_step_3_normalizer_processor.safetensors",
               "policy_postprocessor_step_0_unnormalizer_processor.safetensors")


def recorded():
    with DATA.open(encoding="utf-8", newline="") as f:
        rows = [dict(exec_steps=int(r["exec_steps"]), success=int(r["success"]),
                     episodes=int(r["episodes"]), mean_max_reward=float(r["mean_max_reward"]))
                for r in csv.DictReader(f)]
    if tuple(r["exec_steps"] for r in rows) != PREFIXES or any(
        not 0 <= r["success"] <= r["episodes"] == 100 or not 0 <= r["mean_max_reward"] <= 1 for r in rows
    ):
        raise ValueError("随书 PushT 表的执行步数、局数或奖励范围异常")
    return rows


def order(count):
    # 原脚本先按 seed 下标模 8 分片，再顺次拼接各分片，避免把组内排列误当自然顺序。
    seeds = list(range(100_000, 100_000 + count))
    return [s for i in range(8) for s in seeds[i::8]]


def fingerprint(folder):
    result = {}
    for name in MODEL_FILES:
        digest = hashlib.sha256()
        with (folder / name).open("rb") as f:
            for chunk in iter(lambda: f.read(1 << 20), b""):
                digest.update(chunk)
        result[name] = digest.hexdigest()
    return result


def evaluate(folder, seeds, k):
    import gym_pusht  # noqa: F401  注册 PushT-v0
    import gymnasium as gym
    import numpy as np
    import torch
    from lerobot.configs.policies import PreTrainedConfig
    from lerobot.policies.factory import get_policy_class, make_pre_post_processors

    cfg = PreTrainedConfig.from_pretrained(folder, local_files_only=True, cli_overrides=["--device=cpu"])
    if (cfg.type, cfg.horizon, cfg.n_obs_steps, cfg.device) != ("diffusion", HORIZON, HISTORY, "cpu"):
        raise ValueError("请核对 PushT 扩散模型、窗口长度、观测历史和设备")
    cfg.n_action_steps, cfg.noise_scheduler_type, cfg.num_inference_steps = k, "DDIM", 10
    policy = get_policy_class(cfg.type).from_pretrained(folder, config=cfg, local_files_only=True).eval()
    pre, post = make_pre_post_processors(cfg, pretrained_path=folder,
                                         preprocessor_overrides={"device_processor": {"device": "cpu"}})
    torch.manual_seed(0)
    envs = []
    try:
        for _ in seeds:
            envs.append(gym.make("gym_pusht/PushT-v0", obs_type="pixels_agent_pos", max_episode_steps=MAX_STEPS))
        obs = [env.reset(seed=s)[0] for env, s in zip(envs, seeds, strict=True)]
        policy.reset()
        results = [dict(seed=s, success=False, max_reward=0.0, steps=0) for s in seeds]
        ended = [False] * len(seeds)
        for t in range(1, MAX_STEPS + 1):
            px = np.stack([o["pixels"] for o in obs])
            pos = np.stack([o["agent_pos"] for o in obs]).astype("float32")
            inputs = {"observation.image": torch.from_numpy(px).permute(0, 3, 1, 2).float() / 255,
                      "observation.state": torch.from_numpy(pos)}
            with torch.inference_mode():
                actions = post(policy.select_action(pre(inputs))).cpu().numpy()
            for i, (env, action) in enumerate(zip(envs, actions, strict=True)):
                if ended[i]:
                    continue
                obs[i], reward, term, trunc, info = env.step(action)
                row = results[i]
                row.update(success=bool(info["is_success"]), steps=t, max_reward=max(row["max_reward"], float(reward)))
                ended[i] = row["success"] or term or trunc
            if all(ended):
                break
        return results
    finally:
        for env in envs:
            env.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--rerun", type=Path, help="只接受已有的本地模型目录")
    parser.add_argument("--episodes", type=int, default=100)
    parser.add_argument("--prefix", type=int, nargs="+", default=PREFIXES)
    parser.add_argument("--out", type=Path, help="新的 JSONL 日志路径")
    args = parser.parse_args()
    if args.rerun is None:
        if args.out or args.episodes != 100 or tuple(args.prefix) != PREFIXES:
            parser.error("调整参数或写新日志时需明确指定 --rerun MODEL_DIR")
        print("2026-12-25 的 PushT 仿真记录（只读）")
        for row in recorded():
            print(f"执行 {row['exec_steps']:2} 步  成功 {row['success']}/{row['episodes']}  "
                  f"平均最高奖励 {row['mean_max_reward']:.3f}")
        return
    if not args.rerun.is_dir() or not args.out:
        parser.error("复测需要 --rerun 本地目录 和 --out 新日志路径")
    if args.episodes < 1 or any(not 1 <= k <= HORIZON - HISTORY + 1 for k in args.prefix):
        parser.error("局数须为正数，执行前缀为 1 至 15 步")
    os.environ["HF_HUB_OFFLINE"] = "1"
    seeds = order(args.episodes)
    with args.out.open("x", encoding="utf-8") as log:
        def write(data):
            print(json.dumps(data, ensure_ascii=False), file=log, flush=True)
        write(dict(type="run", device="cpu", seeds=seeds, policy_seed=0, scheduler="DDIM", denoise_steps=10,
                   prefix=args.prefix, horizon=HORIZON, history=HISTORY, max_steps=MAX_STEPS,
                   env="gym_pusht/PushT-v0", obs_type="pixels_agent_pos"))
        try:
            packages = ("lerobot", "torch", "diffusers", "gym-pusht", "gymnasium", "numpy", "pymunk")
            write(dict(type="versions", packages={p: version(p) for p in packages},
                       files_sha256=fingerprint(args.rerun)))
            for k in args.prefix:
                write(dict(type="begin", exec_steps=k))
                details = evaluate(args.rerun, seeds, k)
                for row in details:
                    write(dict(type="episode", exec_steps=k, **row))
                summary = dict(exec_steps=k, episodes=len(details), success=sum(r["success"] for r in details),
                               mean_max_reward=round(sum(r["max_reward"] for r in details) / len(details), 3))
                write(dict(type="summary", **summary))
                print(summary, flush=True)
        except BaseException as exc:
            write(dict(type="failed", reason=type(exc).__name__))
            raise


if __name__ == "__main__":
    main()
