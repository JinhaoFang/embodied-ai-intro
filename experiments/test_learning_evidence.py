"""第 12–15 章的诊断证据。运行 python3 -IB experiments/test_learning_evidence.py。"""

import csv
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT))
import ch12_imitation as imitation
import ch13_rewards as rewards
import ch14_action_tokens as tokens
import ch15_delay as delay


class LearningEvidenceTests(unittest.TestCase):
    def test_branch_with_no_execution_noise(self):
        demos = imitation.collect_demos()
        policy = imitation.KernelPolicy(demos)
        result, path = imitation.rollout(policy, 2003, sigma=0)
        pos = next(p for p in path if p[0] >= imitation.BRANCH_X)
        dx, dy = policy(pos, None)[0]
        self.assertGreater(dx, .99)
        self.assertLess(abs(dy), .01)
        self.assertEqual(result, "collision")
        self.assertEqual(imitation.rollout(imitation.NearestPolicy(demos), 2003, sigma=0)[0], "success")

    def test_training_and_evaluation_are_distinct(self):
        m = rewards.run("稀疏", 100, base=501)
        self.assertEqual((m["ever"], m["success"], m["hover"]), (18, 1, 0.04))

    def test_terminal_potential_and_discount(self):
        cup = rewards.CUP
        neighbor = (cup[0] - 1, cup[1])
        kind = "势函数塑形"
        self.assertEqual(rewards.reward(kind, cup, cup, True), -4)
        loop = rewards.reward(kind, cup, neighbor, False)
        loop += rewards.GAMMA * rewards.reward(kind, neighbor, cup, False)
        self.assertAlmostEqual(loop, -1.365)

    def test_window_changes_only_the_predicate(self):
        for k, suffix in [(1, ""), (5, "_last5")]:
            with (ROOT / "data" / f"ch14_action_tokens{suffix}.csv").open(encoding="utf-8") as fh:
                records = list(csv.reader(fh))[1:]
            rows = tokens.sweep(last_steps=k)
            self.assertEqual(records, [
                [str(tol), str(n), f"{w:.4f}", str(ok), str(total), f"{err:.4f}"]
                for tol, n, w, ok, total, err in rows
            ])
        for seed in range(1, 201):
            errors = list(tokens.errors(128, seed))
            self.assertEqual(tokens.episode(128, .25, seed), (errors[-1] <= .25, errors[-1]))
            self.assertEqual(tokens.episode(128, .25, seed, 5),
                             (all(e <= .25 for e in errors[35:40]), errors[-1]))
        for k in (0, tokens.T + 1):
            with self.assertRaises(ValueError):
                tokens.episode(128, .25, 1, k)

    def test_first_zero_and_terminal_sample_do_not_imply_settling(self):
        self.assertEqual(delay.simulate(1, 1, 5), [1, 0, -1, -1, 0, 1])
        self.assertIsNone(delay.settle_step([1, 0]))
        self.assertIsNone(delay.settle_step(delay.simulate(1, 1)))
        self.assertEqual(delay.best_settle(4), (.110, 11))
        self.assertEqual(delay.best_settle(8), (.060, 20))


if __name__ == "__main__":
    unittest.main()
