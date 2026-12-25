"""Turns one cut-out painting into a 3D shape with Hunyuan3D-2 (shape only, no colour yet).

Usage:  <Hunyuan3D python> tools/make_3d.py <character_cut.png> <out.glb> [steps octree model subfolder]
The tool is installed outside the game folder: HY3D_HOME, or %LOCALAPPDATA%/Programs/Hunyuan3D (source in src/).
Runs on the Intel Arc graphics chip when PyTorch can see it (the xpu build), otherwise on the processor. DEVICE=cpu forces the processor."""
import os, sys, time

import torch
from PIL import Image

home = os.environ.get("HY3D_HOME") or os.path.join(os.environ["LOCALAPPDATA"], "Programs", "Hunyuan3D")
sys.path.insert(0, os.path.join(home, "src"))
from hy3dgen.shapegen import Hunyuan3DDiTFlowMatchingPipeline  # noqa: E402

picture, out = sys.argv[1], sys.argv[2]
rest = sys.argv[3:]
steps, octree = int(rest[0]) if rest else 30, int(rest[1]) if len(rest) > 1 else 256
model, sub = rest[2] if len(rest) > 2 else "tencent/Hunyuan3D-2mini", rest[3] if len(rest) > 3 else "hunyuan3d-dit-v2-mini"

img = Image.open(picture).convert("RGBA")
side = max(img.size)                                              # square canvas, character centred
canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0))
canvas.alpha_composite(img, ((side - img.width) // 2, (side - img.height) // 2))

t0 = time.time()
device = os.environ.get("DEVICE") or ("xpu" if hasattr(torch, "xpu") and torch.xpu.is_available() else "cpu")   # Intel Arc graphics first
dtype = torch.float16 if device == "xpu" and os.environ.get("HALF", "1") == "1" else torch.float32
pipe = Hunyuan3DDiTFlowMatchingPipeline.from_pretrained(model, subfolder=sub, use_safetensors=True, variant="fp16", device=device, dtype=dtype)
print("DEVICE", device, dtype, flush=True)
print("LOADED in %.0f s" % (time.time() - t0), flush=True)
t1 = time.time()
mesh = pipe(image=canvas, num_inference_steps=steps, octree_resolution=octree, num_chunks=20000, generator=torch.Generator(device="cpu").manual_seed(12345), output_type="trimesh")[0]
print("SHAPED in %.0f s: %d points, %d faces" % (time.time() - t1, len(mesh.vertices), len(mesh.faces)), flush=True)
os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
mesh.export(out)
print("SAVED", out, flush=True)
