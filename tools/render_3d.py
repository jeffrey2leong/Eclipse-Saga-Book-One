"""Draws a 3D model file from several sides as one picture, to check it without a 3D viewer.

Usage:  <python with trimesh and matplotlib> tools/render_3d.py <model.glb> <out.png>"""
import sys

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import trimesh
from matplotlib.collections import PolyCollection

mesh = trimesh.load(sys.argv[1], force="mesh")
try:                                                                # the model's own colours, if it has any
    base = np.asarray(mesh.visual.to_color().vertex_colors)[:, :3][mesh.faces].mean(axis=1) / 255.0
except Exception:
    base = np.tile([0.82, 0.86, 1.0], (len(mesh.faces), 1))
v = mesh.vertices - mesh.bounding_box.centroid
v = v / np.abs(v).max()
light = np.array([0.35, 0.5, 0.8]); light = light / np.linalg.norm(light)
views = [("front", 0), ("three-quarter", 40), ("side", 90), ("back", 180)]
fig, axes = plt.subplots(1, len(views), figsize=(4 * len(views), 5.4), facecolor="#1a2050")
for ax, (name, deg) in zip(axes, views):
    a = np.radians(deg)
    rot = np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]])
    p = v @ rot.T
    tri = p[mesh.faces]
    n = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
    n = n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-9)
    keep = n[:, 2] > 0                                              # faces turned toward the viewer
    tri, n, col = tri[keep], n[keep], base[keep]
    order = np.argsort(tri[:, :, 2].mean(axis=1))
    shade = np.clip(n[order] @ light, 0, 1) * 0.75 + 0.2
    ax.add_collection(PolyCollection(tri[order][:, :, :2], facecolors=np.clip(col[order] * (shade[:, None] * 0.55 + 0.6), 0, 1), edgecolors="none"))
    ax.set_xlim(-1.05, 1.05); ax.set_ylim(-1.05, 1.05); ax.set_aspect("equal"); ax.axis("off")
    ax.set_title(name, color="#ffe14a", fontsize=15)
fig.suptitle("%d points, %d faces" % (len(mesh.vertices), len(mesh.faces)), color="#dfe6ff", fontsize=11, y=0.04)
fig.tight_layout()
fig.savefig(sys.argv[2], dpi=90, facecolor=fig.get_facecolor())
print("SAVED", sys.argv[2])
