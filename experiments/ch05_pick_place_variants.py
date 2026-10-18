# SPDX-FileCopyrightText: Copyright (c) 2021-2026 NVIDIA CORPORATION & AFFILIATES. All rights reserved.
# SPDX-License-Identifier: Apache-2.0
#
# Licensed under the Apache License, Version 2.0 (the "License");
# you may not use this file except in compliance with the License.
# You may obtain a copy of the License at
#
# http://www.apache.org/licenses/LICENSE-2.0
#
# Unless required by applicable law or agreed to in writing, software
# distributed under the License is distributed on an "AS IS" BASIS,
# WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
# See the License for the specific language governing permissions and
# limitations under the License.
#
# 第 5 章必做与可选练习用的抓取放置变体脚本（手册仓库改写版）。
#
# 来源：Isaac Sim 6.2.0 自带的
#   standalone_examples/api/isaacsim.robot_motion.examples/manipulation/pick_place.py
# 改动（2026-10-16，本手册）：只保留 Franka 与夹爪；去掉 UR10、表面吸盘与自定义机器人配置；
# 增加命令行开关，并在每次阶段切换和每道检查时打印一行带步数与仿真时间的记录。
# 主循环、控制器、成功检查与原脚本一致；不加开关时阈值与原脚本相同。
#
# 运行（Windows，在 Isaac Sim 安装目录下）：
#   python.bat <本文件路径> --headless --test [开关]
# 开关：
#   --pick X Y Z          方块初始位置（米），默认 0.45 0 0.025
#   --place X Y Z         放置目标位置，默认 0.45 0.35 0.025
#   --nudge DX DY         控制器 reset 记下目标之后，把方块瞬移 (DX, DY) 米
#   --physics-dt S        物理步长（秒），默认 1/60
#   --settle-xy M         关 3 的水平距离阈值（米），默认 0.05，与原示例相同
#   --capture DIR         在 reset、每次阶段切换和结束时把视口画面存成 PNG（Windows 路径）
#   --hold                有窗口时，判分结束后不关窗口，便于在场景树和属性面板里检查；关掉窗口才退出
#   --timeout-scale K     把控制器 8 个阶段的超时都乘以 K（第 6 章消融用），默认 1，与原示例相同
# 退出码 0 表示三道检查全部通过；非 0 时最后一行 RESULT 给出是哪一道关拦下的。
# 开局时打印方块和目标各自挂了哪些物理属性（USD 的 applied schemas）。
# 每一行记录以 "[w05]" 开头，便于从 Isaac Sim 的大量启动日志里筛选。前缀沿用改名前的编号（原文件名 w05_pick_place_variants.py），
# 与 docs/experiments/ 里已记录的真实日志保持一致，不要改。

from __future__ import annotations

import argparse
import math

parser = argparse.ArgumentParser()
parser.add_argument("--pick", type=float, nargs=3, default=(0.45, 0.0, 0.025))
parser.add_argument("--place", type=float, nargs=3, default=(0.45, 0.35, 0.025))
parser.add_argument("--nudge", type=float, nargs=2, default=None)
parser.add_argument("--physics-dt", type=float, default=1.0 / 60.0)
parser.add_argument("--capture", default=None)
parser.add_argument("--settle-xy", type=float, default=0.05)
parser.add_argument("--test", action="store_true")
parser.add_argument("--headless", action="store_true")
parser.add_argument("--hold", action="store_true")
parser.add_argument("--timeout-scale", type=float, default=1.0)
args, _ = parser.parse_known_args()

from isaacsim import SimulationApp

simulation_app = SimulationApp({"headless": args.headless})

import omni.kit.app
import omni.usd

omni.kit.app.get_app().get_extension_manager().set_extension_enabled_immediate("isaacsim.robot_motion.examples", True)

import isaacsim.core.experimental.utils.app as app_utils
import isaacsim.robot_motion.experimental.motion_generation as mg
import numpy as np
import warp as wp
from isaacsim.core.experimental.objects import Cube
from isaacsim.core.experimental.prims import GeomPrim, RigidPrim
from isaacsim.core.simulation_manager import SimulationManager
from isaacsim.robot_motion.cumotion import RmpFlowController, load_cumotion_supported_robot
from isaacsim.robot_motion.examples.manipulation import (
    GripperCommand,
    JointGripperController,
    ManipulationScenario,
    PickPlaceController,
    PickPlacePhase,
)

_ROBOT_PATH = "/World/robot"
_CUBE_PATH = "/World/Cube"
_TARGET_PATH = "/World/PlaceTarget"
DT = args.physics_dt


def log(message: str) -> None:
    print(f"[w05] {message}", flush=True)


class GateFailure(RuntimeError):
    def __init__(self, gate: str, detail: str) -> None:
        super().__init__(detail)
        self.gate = gate


def make_controller(scenario: ManipulationScenario, timeouts=None) -> PickPlaceController:
    gripper = scenario.robot_config.gripper
    gripper_args = {
        "robot_joint_space": scenario.joint_space,
        "joint_names": gripper.joint_names,
        "open_positions": gripper.open_positions,
        "closed_positions": gripper.closed_positions,
        "position_tolerance": gripper.position_tolerance,
        "velocity_tolerance": gripper.velocity_tolerance,
        "minimum_close_fraction": gripper.minimum_close_fraction,
    }
    tool_frame = scenario.robot_config.tool.controller_frame
    arm = RmpFlowController(
        cumotion_robot=load_cumotion_supported_robot(scenario.robot_config.name),
        cumotion_world_interface=scenario.world_interface,
        robot_joint_space=scenario.joint_space,
        robot_site_space=scenario.site_space,
        tool_frame=tool_frame,
    )
    return PickPlaceController(
        arm_controller=arm,
        gripper_open_controller=JointGripperController(**gripper_args, command=GripperCommand.OPEN),
        gripper_close_controller=JointGripperController(**gripper_args, command=GripperCommand.CLOSE),
        robot_site_space=scenario.site_space,
        tool_frame=tool_frame,
        controller_to_grasp_position=scenario.robot_config.tool.controller_to_grasp_position,
        controller_to_grasp_orientation=scenario.robot_config.tool.controller_to_grasp_orientation,
        grasp_orientation=scenario.robot_config.grasp_orientation,
        approach_height=0.20,
        phase_timeouts=timeouts,
    )


def make_goal(pick, place) -> mg.RobotState:
    names = [PickPlaceController.PICK_SITE, PickPlaceController.PLACE_SITE]
    return mg.RobotState(
        sites=mg.SpatialState.from_name(
            spatial_space=names,
            positions=(names, wp.array([pick, place], dtype=wp.float32, device="cpu")),
        )
    )


def cube_state(cube: RigidPrim):
    position = cube.get_world_poses()[0].numpy()[0]
    linear_velocity, angular_velocity = cube.get_velocities()
    return position, linear_velocity.numpy()[0], angular_velocity.numpy()[0]


def is_settled(cube: RigidPrim, place) -> bool:
    position, linear_velocity, angular_velocity = cube_state(cube)
    target = np.asarray(place)
    return (
        np.linalg.norm(position[:2] - target[:2]) <= args.settle_xy
        and abs(position[2] - target[2]) <= 0.03
        and np.linalg.norm(linear_velocity) <= 0.05
        and np.linalg.norm(angular_velocity) <= 0.5
    )


class Recorder:
    def __init__(self, directory: str | None) -> None:
        self.directory = directory
        self.count = 0
        self.viewport = None
        if directory is None:
            return
        import os

        from omni.kit.viewport.utility import get_active_viewport
        from pxr import Gf, UsdGeom

        os.makedirs(directory, exist_ok=True)
        stage = omni.usd.get_context().get_stage()
        camera = UsdGeom.Camera.Define(stage, "/World/W05Camera")
        camera.CreateFocalLengthAttr(24.0)
        view = Gf.Matrix4d().SetLookAt(Gf.Vec3d(1.75, -0.95, 1.15), Gf.Vec3d(0.35, 0.17, 0.22), Gf.Vec3d(0, 0, 1))
        UsdGeom.Xformable(camera).AddTransformOp().Set(view.GetInverse())
        self.viewport = get_active_viewport()
        self.viewport.camera_path = "/World/W05Camera"
        for _ in range(60):
            simulation_app.update()

    def shot(self, label: str) -> None:
        if self.viewport is None:
            return
        import os

        from omni.kit.viewport.utility import capture_viewport_to_file

        self.count += 1
        path = os.path.join(self.directory, f"{self.count:02d}-{label}.png")
        capture_viewport_to_file(self.viewport, file_path=path)
        log(f"captured {path}")


def fmt(v) -> str:
    return "(" + ", ".join(f"{x:.3f}" for x in v) + ")"


def run() -> None:
    pick = tuple(args.pick)
    place = tuple(args.place)
    log(f"config pick={fmt(pick)} place={fmt(place)} nudge={args.nudge} physics_dt={DT:.6f} settle_xy={args.settle_xy}"
        + (f" timeout_scale={args.timeout_scale}" if args.timeout_scale != 1.0 else ""))

    SimulationManager.setup_simulation(dt=DT, device="cpu")
    scenario = ManipulationScenario("franka", robot_prim_path=_ROBOT_PATH)
    scenario.setup_scene()
    cube = Cube(_CUBE_PATH, positions=[pick], sizes=0.05, colors=[[0.8, 0.1, 0.1]])
    cube_prim = RigidPrim(cube.paths)
    GeomPrim(cube.paths, apply_collision_apis=True)
    Cube(_TARGET_PATH, positions=[place], sizes=0.055, colors=[[0.1, 0.8, 0.1]])
    scenario.initialize_world_binding(exclude_prim_paths=(_TARGET_PATH,))
    stage = omni.usd.get_context().get_stage()
    for path in (_CUBE_PATH, _TARGET_PATH):
        log(f"schemas {path}: {list(stage.GetPrimAtPath(path).GetAppliedSchemas())}")
    controller = make_controller(scenario)
    if args.timeout_scale != 1.0:
        controller = make_controller(
            scenario, {phase: seconds * args.timeout_scale for phase, seconds in controller.phase_timeouts.items()}
        )
    goal = make_goal(pick, place)
    stiffness, damping = scenario.articulation.get_dof_gains()
    log(f"joints={scenario.joint_space}")
    log(f"drive stiffness={fmt(stiffness.numpy()[0])} damping={fmt(damping.numpy()[0])}")
    step_cap = math.ceil(sum(controller.phase_timeouts.values()) / DT) + math.ceil(0.5 / DT)
    recorder = Recorder(args.capture)

    simulation_app.update()
    app_utils.play()
    simulation_app.update()

    t = 0.0
    if not controller.reset(scenario.read_robot_state(), goal, t=t):
        raise GateFailure("controller", controller.failure_reason or "reset failed")
    log(f"step=0 t=0.000 controller.reset done, goals captured; phase={controller.phase.name}; simulator clock={SimulationManager.get_simulation_time():.3f}")

    if args.nudge is not None:
        moved = (pick[0] + args.nudge[0], pick[1] + args.nudge[1], pick[2])
        cube_prim.set_world_poses(positions=[moved])
        log(f"step=0 cube teleported to {fmt(moved)} after reset")
    recorder.shot("reset")

    steps = 0
    max_height = pick[2]
    obstacle_disabled = False
    try:
        while simulation_app.is_running() and not controller.is_done and not controller.failed:
            simulation_app.update()
            if not (app_utils.is_playing() and SimulationManager.is_simulating()):
                continue
            t += DT
            scenario.sync_world()
            previous = controller.phase
            desired = controller.forward(scenario.read_robot_state(), goal, t)
            if desired is None:
                raise GateFailure("controller", controller.failure_reason or "no command")
            scenario.apply_robot_state(desired)
            steps += 1
            if previous is not controller.phase:
                position = cube_state(cube_prim)[0]
                log(f"step={steps} t={t:.3f} phase {previous.name} -> {controller.phase.name}; cube={fmt(position)}")
                recorder.shot(controller.phase.name.lower())
                if controller.phase is PickPlacePhase.DESCEND_PICK:
                    scenario.set_planning_obstacles_enabled((_CUBE_PATH,), False)
                    obstacle_disabled = True
                elif controller.phase is PickPlacePhase.RETREAT:
                    scenario.set_planning_obstacles_enabled((_CUBE_PATH,), True)
                    obstacle_disabled = False
            max_height = max(max_height, float(cube_state(cube_prim)[0][2]))
            if steps % 100 == 0:
                log(f"step={steps} t={t:.3f} simulator clock={SimulationManager.get_simulation_time():.3f}")
            if args.test and steps >= step_cap and not controller.is_done:
                raise GateFailure("step_cap", f"controller not done within {step_cap} steps")

        if controller.failed:
            raise GateFailure("controller", controller.failure_reason or "failed")
        if not controller.is_done:
            raise GateFailure("app", "simulation stopped early")
        log(f"step={steps} t={t:.3f} gate 1 passed: controller reports DONE; simulator clock={SimulationManager.get_simulation_time():.3f}")

        if max_height < pick[2] + 0.05:
            raise GateFailure("lift", f"cube max height {max_height:.3f} m < required {pick[2] + 0.05:.3f} m")
        log(f"step={steps} t={t:.3f} gate 2 passed: cube max height {max_height:.3f} m")

        stable = 0
        need = math.ceil(0.5 / DT)
        while simulation_app.is_running() and stable < need:
            simulation_app.update()
            if not (app_utils.is_playing() and SimulationManager.is_simulating()):
                continue
            t += DT
            stable = stable + 1 if is_settled(cube_prim, place) else 0
            steps += 1
            if args.test and steps >= step_cap and stable < need:
                position = cube_state(cube_prim)[0]
                raise GateFailure("settle", f"cube at {fmt(position)} not settled on target within {step_cap} steps")
        if stable < need:
            raise GateFailure("app", "simulation stopped before settle check finished")
        position = cube_state(cube_prim)[0]
        log(f"step={steps} t={t:.3f} gate 3 passed: settled {need} consecutive steps at {fmt(position)}")
        recorder.shot("settled")
    except GateFailure:
        recorder.shot("fail")
        for _ in range(10):
            simulation_app.update()
        raise
    finally:
        if obstacle_disabled:
            scenario.set_planning_obstacles_enabled((_CUBE_PATH,), True)


if __name__ == "__main__":
    exit_code = 0
    try:
        run()
        log("RESULT SUCCESS")
    except GateFailure as failure:
        log(f"RESULT FAIL gate={failure.gate} reason={failure}")
        exit_code = 2
    except BaseException:
        import traceback

        traceback.print_exc()
        log("RESULT ERROR (see traceback)")
        exit_code = 1
    finally:
        if args.hold and not args.headless:
            log("hold: window stays open, close it to exit")
            while simulation_app.is_running():
                simulation_app.update()
        simulation_app.close(exit_code=exit_code)
    if exit_code:
        raise SystemExit(exit_code)
