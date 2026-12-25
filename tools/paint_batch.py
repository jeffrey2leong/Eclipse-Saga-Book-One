"""Paints a list of pictures with FastSD CPU (FLUX.3 Klein, OpenVINO) in one run, so the model loads once.

Run it with the FastSD CPU python, from anywhere:
    <FastSD-CPU>\\env\\Scripts\\python.exe tools\\paint_batch.py tools\\jobs-battle-demo.json

Each job: {"out": path inside the game folder, "w": int, "h": int, "seed": int, "prompt": str, "ref": optional path}
A job whose picture already exists is skipped. FastSD CPU's own command line does not save pictures, so this
script wraps its generator and saves each result.

FastSD CPU is found through the FASTSD_HOME environment variable, or in %LOCALAPPDATA%\\Programs\\FastSD-CPU.
"""
import json
import os
import runpy
import sys
import time

GAME = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HOME = os.environ.get("FASTSD_HOME") or os.path.join(os.environ.get("LOCALAPPDATA", ""), "Programs", "FastSD-CPU")
SRC = os.path.join(HOME, "src")
MODEL = "rupeshs/flux3-image-klein-int4-ov"

jobs = json.load(open(sys.argv[1], encoding="utf-8"))
for job in jobs:
    job["out"] = os.path.join(GAME, job["out"])
    if job.get("ref"):
        job["ref"] = os.path.join(GAME, job["ref"])

sys.path.insert(0, SRC)
os.chdir(HOME)
import context as C  # noqa: E402  (FastSD CPU module)
from PIL import Image  # noqa: E402

_orig = C.Context.generate_text_to_image


def _paint_all(self, settings, *args, **kwargs):
    s = settings.lcm_diffusion_setting
    kwargs["save_config"] = False
    for job in jobs:
        if os.path.exists(job["out"]):
            print("SKIP", job["out"], flush=True)
            continue
        s.prompt, s.image_width, s.image_height = job["prompt"], job["w"], job["h"]
        s.seed, s.use_seed, s.inference_steps = job["seed"], True, job.get("steps", 4)
        if job.get("ref"):
            s.diffusion_task = "edit_image"
            s.init_image = Image.open(job["ref"]).convert("RGB")
        else:
            s.diffusion_task = "text_to_image"
            s.init_image = None
        started = time.time()
        images = _orig(self, settings, *args, **kwargs)
        if images:
            os.makedirs(os.path.dirname(job["out"]), exist_ok=True)
            images[0].save(job["out"])
            print("SAVED", job["out"], int(time.time() - started), "s", flush=True)
        else:
            print("FAILED", job["out"], flush=True)
    return None


C.Context.generate_text_to_image = _paint_all
sys.argv = ["app.py", "--use_openvino", "--openvino_lcm_model_id", MODEL,
            "--image_width", "768", "--image_height", "1024", "--inference_steps", "4", "--prompt", "x"]
runpy.run_path(os.path.join(SRC, "app.py"), run_name="__main__")
