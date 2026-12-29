"""能力模型的行为回归检查：python3 -I experiments/test_capability_models.py。仅标准库。"""

import math
from pathlib import Path
import sys
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parent))
import ch07_capability_bench as bench
import ch08_pixels_to_state as pixel
import ch09_task_planning as task
import ch10_arm_motion as arm
import ch13_rewards as rl
import ch14_action_tokens as tok
import ch15_delay as delay


class CapabilityModelTests(unittest.TestCase):
    def test_ground_projection_respects_viewport(self):
        self.assertAlmostEqual(pixel.blind_distance(), 1.79321, places=5)
        self.assertGreater(pixel.project(1, 0)[1], pixel.IMG_H)
        for d in pixel.MC_DISTANCES:
            u, v = pixel.project(d, 0.3)
            self.assertTrue(0 <= u < pixel.IMG_W and 0 <= v < pixel.IMG_H)
            x, y = pixel.backproject(u, v)
            self.assertAlmostEqual(x, d)
            self.assertAlmostEqual(y, 0.3)

    def test_bias_over_tolerance_does_not_preclude_success(self):
        # 与图 8.9 同一批种子的子集，单次有偏测量仍可能落进容差。
        outcomes = pixel.bench_cell((0.061, False, range(1, 13)))
        successes = pixel.summarize(outcomes)["success"]
        self.assertGreater(0.061, bench.GRIP_TOL)
        self.assertGreater(successes, 0)
        self.assertLess(successes, len(outcomes))

    def test_replan_immediately_after_clear(self):
        observe = task.World.observe
        observations = []

        def record(world, known):
            state = observe(world, known)
            observations.append((set(world.blocked), state))
            return state

        with patch.object(task.World, "observe", record):
            task.run_episode("全部具备", "有玩具被挡", 1)
        # 这一局只挡住 p0。清障后的第一帧必须允许从 home 重新规划过去。
        index = next(i for i, (blocked, _) in enumerate(observations) if not blocked)
        self.assertEqual(observations[index - 1][1][-1], {"p0"})
        cleared = observations[index][1]
        self.assertEqual(cleared[-1], set())
        seq, _ = task.plan(cleared, task.N_TOYS, allow_clear=False)
        self.assertIn(("goto", "p0"), seq)

    def test_same_command_has_same_actuation_with_or_without_feedback(self):
        # 两种控制器在第一步都命令沿 +x 走 0.6 m/s，执行误差必须相同。
        def short_path(cfg, chairs, start, goal):
            return [start, (start[0] + 0.8, start[1])]

        with patch.object(bench, "plan_path", short_path), patch.object(bench, "T_MAX", bench.DT):
            for seed in range(1, 6):
                traces = []
                for mode in ("closed", "open"):
                    trace = []
                    bench.run_episode(seed, "静态", {"control": mode}, trace)
                    traces.append(trace)
                for axis in (0, 1):
                    self.assertAlmostEqual(traces[0][0][1][axis], traces[1][0][1][axis], places=12)

    def test_edge_rejects_collision_between_old_sample_points(self):
        a = (-0.5412663066701662, 1.372352386849704)
        b = (-0.5043974696654663, 1.870991222940437)
        self.assertFalse(arm.collides(*a))
        self.assertFalse(arm.collides(*b))
        q = tuple(a[j] + 0.712 * (b[j] - a[j]) for j in (0, 1))
        self.assertTrue(arm.collides(*q))
        self.assertFalse(arm.edge_free(a, b))
        self.assertTrue(arm.edge_free(arm.START, arm.START))

    def test_returned_path_passes_independent_dense_check(self):
        path, _ = arm.rrt(79, 400)
        self.assertIsNotNone(path)
        for a, b in zip(path, path[1:]):
            n = max(1, math.ceil(math.dist(a, b) / 0.0007))
            for i in range(n + 1):
                q = tuple(a[j] + i / n * (b[j] - a[j]) for j in (0, 1))
                self.assertFalse(arm.collides(*q))

    def test_free_contact_stiffness_satisfies_normal_force_equilibrium(self):
        # 只施加法向力，横向应允许出现位移；用关节弹簧求位移后反算力。
        J = arm.jac(*arm.CONTACT_POSE)
        force = 10.0
        dq = [J[1][j] * force / arm.JOINT_STIFFNESS for j in (0, 1)]
        dx = [sum(J[i][j] * dq[j] for j in (0, 1)) for i in (0, 1)]
        self.assertGreater(abs(dx[0]), 1e-6)
        free = arm.normal_stiffness(arm.JOINT_STIFFNESS)
        fixed = arm.normal_stiffness(arm.JOINT_STIFFNESS, lateral_fixed=True)
        self.assertAlmostEqual(free * dx[1], force, places=10)
        self.assertGreater(fixed, free)

    def test_perfect_execution_removes_need_for_feedback(self):
        for seed in range(1, 6):
            result = bench.run_episode(seed, "静态", {"control": "open", "exec": "perfect"})
            self.assertEqual(result["outcome"], "success")

    def test_proximity_reward_teaches_hovering_not_picking(self):
        m = rl.run("靠近给分", 400, seeds=5)
        self.assertEqual(m["success"], 0)
        self.assertGreater(m["hover"], 30)
        self.assertEqual(rl.run("势函数塑形", 400, seeds=5)["success"], 5)

    def test_bins_needed_follow_half_width_rule(self):
        tol = 1.0
        enough = int(2 ** math.ceil(math.log2(20 / tol)))
        self.assertTrue(all(tok.episode(enough, tol, s)[0] for s in range(1, 51)))
        self.assertFalse(all(tok.episode(enough // 2, tol, s)[0] for s in range(1, 51)))

    def test_delay_gain_bound_matches_simulation(self):
        for d in range(5):
            self.assertAlmostEqual(delay.bound(d), delay.numeric_bound(d), places=2)


if __name__ == "__main__":
    unittest.main()
