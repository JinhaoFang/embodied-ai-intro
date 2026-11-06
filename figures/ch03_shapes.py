"""图 3.6：同一圆环的外观、三角网格与单凸包。

程序化几何的透视示意，不是引擎运行截图。凸包取圆环外半圈曲面，加上下端面，
封闭原有孔洞；仅用标准库生成。语义依据 Isaac Sim Fundamentals 的 Torus 例子。
"""

import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "tools"))
from figstyle import Figure, INK_2, ROLES, shade, tint  # noqa: E402


N, M = 32, 12
MAJOR, MINOR = 0.65, 0.25


def geometry():
    vertices = []
    for i in range(N):
        theta = 2 * math.pi * i / N
        for j in range(M):
            phi = 2 * math.pi * j / M
            radius = MAJOR + MINOR * math.cos(phi)
            vertices.append((radius * math.cos(theta), radius * math.sin(theta), MINOR * math.sin(phi)))
    mesh = []
    hull = []
    for i in range(N):
        for j in range(M):
            a, b = i * M + j, ((i + 1) % N) * M + j
            c, d = ((i + 1) % N) * M + (j + 1) % M, i * M + (j + 1) % M
            triangles = [(a, b, c), (a, c, d)]
            mesh.extend(triangles)
            # Curves on the outer semicircle form the rounded rim of the convex hull.
            if j in (9, 10, 11, 0, 1, 2):
                hull.extend(triangles)
    top, bottom = len(vertices), len(vertices) + 1
    vertices.extend([(0.0, 0.0, MINOR), (0.0, 0.0, -MINOR)])
    for i in range(N):
        nxt = (i + 1) % N
        hull.append((top, i * M + 3, nxt * M + 3))
        hull.append((bottom, nxt * M + 9, i * M + 9))
    return vertices, mesh, hull


def project(point):
    x, y, z = point
    az, el = math.radians(-25), math.radians(55)
    u = math.cos(az) * x + math.sin(az) * y
    along = -math.sin(az) * x + math.cos(az) * y
    v = -math.sin(el) * along + math.cos(el) * z
    depth = math.cos(el) * along + math.sin(el) * z
    return u, v, depth


def face_color(points):
    a, b, c = points
    u = tuple(b[i] - a[i] for i in range(3))
    v = tuple(c[i] - a[i] for i in range(3))
    normal = (u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0])
    length = math.sqrt(sum(x * x for x in normal)) or 1
    light = sum(x * y for x, y in zip(normal, (-0.3, -0.4, 0.8))) / length
    color = ROLES['env'][1]
    if light > 0.6:
        return tint(color)
    if light > 0.0:
        return color
    return shade(color)


def draw_object(f, vertices, faces, cx, cy, wire=False):
    projected = [project(v) for v in vertices]
    ordered = sorted(faces, key=lambda face: sum(projected[i][2] for i in face) / 3)
    scale = 140
    for face in ordered:
        points = [vertices[i] for i in face]
        color = face_color(points)
        polygon = ' '.join(f'{cx + scale * projected[i][0]:.2f},{cy - scale * projected[i][1]:.2f}' for i in face)
        stroke = shade(ROLES['env'][1]) if wire else color
        width = '0.65' if wire else '0.35'
        f.body.append(f'<polygon points="{polygon}" fill="{color}" stroke="{stroke}" stroke-width="{width}" stroke-linejoin="round"/>')


def mesh_and_hull():
    f = Figure('fig-3-6-mesh-convex-hull', 920, 440,
               title='一个凸包会把圆环的孔也包进去',
               subtitle='同一对象、同一视角：外观像什么，与碰撞时按什么形状计算，可以不同',
               evidence='计算 · 程序化圆环及其凸包，非引擎实测',
               alt='三个并排的三维几何示意：左边是有孔的圆环，中间用三角形铺出相同圆环的表面，右边的单个凸包覆盖整个圆环并封住孔。')
    vertices, mesh, hull = geometry()
    panels = [(157, '外观：一只圆环', mesh, False),
              (460, '网格：小三角形铺出表面', mesh, True),
              (763, '单个凸包：孔被封住', hull, False)]
    for cx, title, faces, wire in panels:
        f.text(cx, 108, title, 15, anchor='middle', bold=True, avail=280)
        draw_object(f, vertices, faces, cx, 242, wire)
    f.text(157, 370, '原来的孔是真实空隙', 13, INK_2, anchor='middle')
    f.text(460, 370, '内壁也由三角形组成', 13, INK_2, anchor='middle')
    f.text(763, 370, '碰撞近似可能把空隙也算成实体', 13, INK_2, anchor='middle')
    return f


def build(out_dir):
    return [mesh_and_hull().save(out_dir)]


if __name__ == '__main__':
    for path in build(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent / 'docs' / 'assets'):
        print(path)
