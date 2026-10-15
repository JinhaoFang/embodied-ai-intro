"""
把 SVG 渲染成 PNG，用于公开前按真实尺寸目检中文文字、箭头和对齐（渲染后用 Read 打开 PNG 看）。
用法：python3 tools/render_svg.py 图.svg 输出.png [缩放倍数，默认 1]
通过 ctypes 直接调用系统的 librsvg 与 cairo，不需要 pip 安装任何包，也不依赖浏览器。输出 PNG 放 scratchpad，不要写进仓库。
"""

import ctypes
import sys


class Dim(ctypes.Structure):
    _fields_ = [("width", ctypes.c_int), ("height", ctypes.c_int), ("em", ctypes.c_double), ("ex", ctypes.c_double)]


def load():
    rsvg = ctypes.CDLL("librsvg-2.so.2")
    cairo = ctypes.CDLL("libcairo.so.2")
    rsvg.rsvg_handle_new_from_file.restype = ctypes.c_void_p
    rsvg.rsvg_handle_new_from_file.argtypes = [ctypes.c_char_p, ctypes.c_void_p]
    rsvg.rsvg_handle_get_dimensions.argtypes = [ctypes.c_void_p, ctypes.POINTER(Dim)]
    rsvg.rsvg_handle_render_cairo.argtypes = [ctypes.c_void_p, ctypes.c_void_p]
    rsvg.rsvg_handle_render_cairo.restype = ctypes.c_int
    cairo.cairo_image_surface_create.restype = ctypes.c_void_p
    cairo.cairo_image_surface_create.argtypes = [ctypes.c_int, ctypes.c_int, ctypes.c_int]
    cairo.cairo_create.restype = ctypes.c_void_p
    cairo.cairo_create.argtypes = [ctypes.c_void_p]
    cairo.cairo_scale.argtypes = [ctypes.c_void_p, ctypes.c_double, ctypes.c_double]
    cairo.cairo_set_source_rgb.argtypes = [ctypes.c_void_p, ctypes.c_double, ctypes.c_double, ctypes.c_double]
    cairo.cairo_paint.argtypes = [ctypes.c_void_p]
    cairo.cairo_surface_write_to_png.argtypes = [ctypes.c_void_p, ctypes.c_char_p]
    cairo.cairo_surface_write_to_png.restype = ctypes.c_int
    return rsvg, cairo


def main():
    if len(sys.argv) < 3:
        print(__doc__.strip(), file=sys.stderr)
        return 2
    svg, png = sys.argv[1], sys.argv[2]
    scale = float(sys.argv[3]) if len(sys.argv) > 3 else 1.0
    rsvg, cairo = load()
    handle = rsvg.rsvg_handle_new_from_file(svg.encode(), None)
    if not handle:
        print(f"无法读取 SVG：{svg}", file=sys.stderr)
        return 1
    dim = Dim()
    rsvg.rsvg_handle_get_dimensions(handle, ctypes.byref(dim))
    surface = cairo.cairo_image_surface_create(0, int(dim.width * scale), int(dim.height * scale))
    cr = cairo.cairo_create(surface)
    cairo.cairo_set_source_rgb(cr, 1, 1, 1)
    cairo.cairo_paint(cr)
    cairo.cairo_scale(cr, scale, scale)
    ok = rsvg.rsvg_handle_render_cairo(handle, cr)
    written = cairo.cairo_surface_write_to_png(surface, png.encode())
    if not ok or written != 0:
        print(f"渲染失败：render={ok} write={written}", file=sys.stderr)
        return 1
    print(f"{svg} → {png}（{dim.width}×{dim.height}，缩放 {scale}）")
    return 0


if __name__ == "__main__":
    sys.exit(main())
