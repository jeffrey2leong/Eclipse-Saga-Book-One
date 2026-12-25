"""Slims a 3D shape down for the game and paints it with the colours of the picture it was made from.

Usage:  <python> tools/colour_3d.py <shape.glb> <character_cut.png> <out.glb> [faces texture_size]
  The painting is laid onto the front of the model, like a slide projector. The back, which the painting never
  showed, gets the same colours blurred, so no face appears on the back of the head. If a second painting of the
  character seen from behind is given (environment variable BACK=<cut-out picture>), the back is painted from that.
  RIM=<pixels> (environment variable, for example RIM=6) is for a model that comes out with pale patches where the painting
  shows nothing, such as the gaps between a beetle's legs: the rim of a cut-out still holds a little of the white paper and
  of the shadow on the floor, and those pale colours were spread over everything outside the outline. With RIM the rim is
  left out of the spreading, and what lies well outside the outline is put in shadow (a dark shade of the figure's own colour).
  Used for: ic_ticker (Book Two), RIM=6.
Needs trimesh, pymeshlab, xatlas, opencv, pillow, numpy. Runs on the processor; it is light work."""
import os, sys, tempfile

import cv2
import numpy as np
import pymeshlab
import trimesh
import xatlas
from PIL import Image

shape, picture, out = sys.argv[1:4]
target = int(sys.argv[4]) if len(sys.argv) > 4 else 30000
T = int(sys.argv[5]) if len(sys.argv) > 5 else 2048

# 1. slim the shape down
tmp_in, tmp_out = os.path.join(tempfile.gettempdir(), "eclipse_in.ply"), os.path.join(tempfile.gettempdir(), "eclipse_out.ply")
trimesh.load(shape, force="mesh").export(tmp_in)
ms = pymeshlab.MeshSet(); ms.load_new_mesh(tmp_in)
ms.meshing_decimation_quadric_edge_collapse(targetfacenum=target, preservenormal=True, preservetopology=True)
ms.save_current_mesh(tmp_out)
mesh = trimesh.load(tmp_out, force="mesh", process=False)
V, F = np.asarray(mesh.vertices, dtype=np.float64), np.asarray(mesh.faces)
print("SLIMMED to %d points, %d faces" % (len(V), len(F)), flush=True)

# 2. the painting: colours spread outward past the outline, so edges never pick up empty background
img = np.asarray(Image.open(picture).convert("RGBA"))
alpha = img[:, :, 3] > 40
ys, xs = np.where(alpha); bx0, bx1, by0, by1 = xs.min(), xs.max(), ys.min(), ys.max()
rim = int(os.environ.get("RIM", "0"))
if rim > 0:                                                         # see RIM above
    core = cv2.erode(alpha.astype(np.uint8), np.ones((3, 3), np.uint8), iterations=rim) > 0
    rgb = cv2.inpaint(np.ascontiguousarray(img[:, :, :3]), (~core).astype(np.uint8) * 255, 5, cv2.INPAINT_TELEA)
    shade = img[:, :, :3][core].mean(axis=0) * 0.42
    far = np.clip((cv2.distanceTransform((~alpha).astype(np.uint8), cv2.DIST_L2, 3) - 2) / 10, 0, 1)[:, :, None]   # 0 at the outline, 1 from twelve pixels outside it
    rgb = (rgb * (1 - far) + shade * far).astype(np.uint8)
else:
    rgb = cv2.inpaint(np.ascontiguousarray(img[:, :, :3]), (~alpha).astype(np.uint8) * 255, 5, cv2.INPAINT_TELEA)
soft = cv2.GaussianBlur(rgb, (0, 0), max(6, img.shape[0] / 60))
mask = cv2.resize(alpha[by0:by1 + 1, bx0:bx1 + 1].astype(np.uint8), (256, 256), interpolation=cv2.INTER_AREA) > 0

# 3. from which side was the painting made? turn the model step by step and keep the angle whose outline matches best
def turned(deg):
    a = np.radians(deg)
    return V @ np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]]).T
def match(deg):
    p3 = turned(deg)
    p = np.stack([(p3[:, 0] - p3[:, 0].min()) / (np.ptp(p3[:, 0]) + 1e-9) * 255, (p3[:, 1].max() - p3[:, 1]) / (np.ptp(p3[:, 1]) + 1e-9) * 255], axis=1)
    canvas = np.zeros((256, 256), np.uint8)
    cv2.fillPoly(canvas, list(p[F].astype(np.int32)), 255)
    return np.logical_and(canvas > 0, mask).sum() / np.logical_or(canvas > 0, mask).sum()
coarse = max(range(0, 360, 6), key=match)
angle = max(range(coarse - 6, coarse + 7), key=match)
print("FACING: painting seen from %d degrees, outline match %.0f%%" % (angle % 360, match(angle) * 100), flush=True)
V = turned(angle)                                                   # from here on the model faces the viewer the way the painting does
PX = V[:, 0]
x_lo, x_span, y_hi, y_span = PX.min(), np.ptp(PX), V[:, 1].max(), np.ptp(V[:, 1])
sign = 1
# what the viewer can see: a depth picture, so parts hidden behind the sword or an arm do not take their colour
D = 1024
dp = np.stack([(PX - x_lo) / x_span * (D - 1), (y_hi - V[:, 1]) / y_span * (D - 1)], axis=1)
depth = np.full((D, D), -1e9, np.float32)
zmean = V[F][:, :, 2].mean(axis=1)
for fi in np.argsort(zmean):                                        # far to near, the nearer face is drawn over
    cv2.fillPoly(depth, [dp[F[fi]].astype(np.int32)], float(zmean[fi]))
z_tol = np.ptp(V[:, 2]) * 0.03
# an optional second painting of the character seen from behind (environment variable BACK): it colours the back
back_file, back = os.environ.get("BACK"), None
if back_file and os.path.exists(back_file):
    bimg = np.asarray(Image.open(back_file).convert("RGBA")); balpha = bimg[:, :, 3] > 40
    bys, bxs = np.where(balpha); cx0, cx1, cy0, cy1 = bxs.min(), bxs.max(), bys.min(), bys.max()
    back = cv2.inpaint(np.ascontiguousarray(bimg[:, :, :3]), (~balpha).astype(np.uint8) * 255, 5, cv2.INPAINT_TELEA)
    depth_b = np.full((D, D), 1e9, np.float32)
    dpb = np.stack([(PX.max() - PX) / x_span * (D - 1), (y_hi - V[:, 1]) / y_span * (D - 1)], axis=1)
    for fi in np.argsort(-zmean):                                   # seen from behind: near to the viewer is the smallest z
        cv2.fillPoly(depth_b, [dpb[F[fi]].astype(np.int32)], float(zmean[fi]))
    print("BACK picture used:", back_file, flush=True)

# 4. unwrap the surface onto a flat sheet, then paint every point of the sheet
vmap, faces, uvs = xatlas.parametrize(V.astype(np.float32), F.astype(np.uint32))
V2, PX2 = V[vmap], PX[vmap]
normals = trimesh.Trimesh(V2, faces, process=False).face_normals
tex, filled = np.zeros((T, T, 3), np.float32), np.zeros((T, T), bool)
H, W = rgb.shape[:2]
for fi, f in enumerate(faces):
    uv = uvs[f] * [T - 1, T - 1]; uv[:, 1] = (T - 1) - uv[:, 1]
    lo, hi = np.floor(uv.min(axis=0)).astype(int), np.ceil(uv.max(axis=0)).astype(int)
    gx, gy = np.meshgrid(np.arange(lo[0], hi[0] + 1), np.arange(lo[1], hi[1] + 1))
    a, b, c = uv
    den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
    if abs(den) < 1e-9: continue
    w0 = ((b[1] - c[1]) * (gx - c[0]) + (c[0] - b[0]) * (gy - c[1])) / den
    w1 = ((c[1] - a[1]) * (gx - c[0]) + (a[0] - c[0]) * (gy - c[1])) / den
    w2 = 1 - w0 - w1
    inside = (w0 >= -0.02) & (w1 >= -0.02) & (w2 >= -0.02)
    if not inside.any(): continue
    px = w0 * PX2[f[0]] + w1 * PX2[f[1]] + w2 * PX2[f[2]]
    py = w0 * V2[f[0], 1] + w1 * V2[f[1], 1] + w2 * V2[f[2], 1]
    ix = np.clip(((px - x_lo) / x_span * (bx1 - bx0) + bx0).astype(int), 0, W - 1)
    iy = np.clip(((y_hi - py) / y_span * (by1 - by0) + by0).astype(int), 0, H - 1)
    pz = w0 * V2[f[0], 2] + w1 * V2[f[1], 2] + w2 * V2[f[2], 2]
    dx = np.clip(((px - x_lo) / x_span * (D - 1)).astype(int), 0, D - 1); dy = np.clip(((y_hi - py) / y_span * (D - 1)).astype(int), 0, D - 1)
    seen = (pz >= depth[dy, dx] - z_tol).astype(np.float32)          # 1 where nothing stands in front of this point
    front_share = float(np.clip((normals[fi, 2] + 0.08) / 0.16, 0, 1)) if back is not None else float(np.clip((normals[fi, 2] + 0.05) / 0.3, 0, 1))
    k = front_share * seen                                          # 1 = turned to the viewer and in plain sight
    k = k[:, :, None]
    rest = soft[iy, ix].astype(np.float32) * 0.92
    if back is not None:
        bx = np.clip(((x_lo + x_span - px) / x_span * (cx1 - cx0) + cx0).astype(int), 0, back.shape[1] - 1)
        by = np.clip(((y_hi - py) / y_span * (cy1 - cy0) + cy0).astype(int), 0, back.shape[0] - 1)
        ddx = np.clip(((x_lo + x_span - px) / x_span * (D - 1)).astype(int), 0, D - 1)
        seen_b = (pz <= depth_b[dy, ddx] + z_tol).astype(np.float32)
        kb = ((1 - front_share) * seen_b)[:, :, None]            # the sides are shared between the two paintings, with no blur
        rest = back[by, bx].astype(np.float32) * kb + rest * (1 - kb)
    colour = rgb[iy, ix].astype(np.float32) * k + rest * (1 - k)
    yy, xx = gy[inside], gx[inside]
    tex[yy, xx] = colour[inside]; filled[yy, xx] = True
texture = cv2.inpaint(tex.clip(0, 255).astype(np.uint8), (~filled).astype(np.uint8) * 255, 3, cv2.INPAINT_TELEA)   # close the seams

# 5. save
material = trimesh.visual.material.PBRMaterial(baseColorTexture=Image.fromarray(texture), metallicFactor=0.0, roughnessFactor=1.0)
done = trimesh.Trimesh(V2, faces, visual=trimesh.visual.TextureVisuals(uv=uvs, material=material), process=False)
os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
done.export(out)
print("SAVED %s (%d faces, texture %d, %.1f MB)" % (out, len(faces), T, os.path.getsize(out) / 1e6), flush=True)
