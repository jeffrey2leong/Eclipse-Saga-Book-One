"""Makes a short moving clip from one painting, with LTX-Video on OpenVINO (image to video).

Usage:  <LTX python> tools/video_clip.py <picture> <out.mp4> "<what should move>" [width height frames steps device]
  width and height must be multiples of 32; frames must be 8n+1 (25, 49, 73, 97 ...).
The model is converted once with optimum-cli (see CREDITS.md) and kept outside the game folder:
  LTX_MODEL, or %USERPROFILE%/.cache/openvino-models/LTX_Video_i2v_ov"""
import os, sys, time

import cv2
import numpy as np
import openvino as ov
import openvino_genai as ov_genai

picture, out, prompt = sys.argv[1], sys.argv[2], sys.argv[3]
width, height, frames, steps = [int(v) for v in (sys.argv[4:8] + ["512", "288", "25", "20"][len(sys.argv[4:8]):])]
device = sys.argv[8] if len(sys.argv) > 8 else os.environ.get("DEVICE", "GPU")
model = os.environ.get("LTX_MODEL") or os.path.join(os.path.expanduser("~"), ".cache", "openvino-models", "LTX_Video_i2v_ov")

img = cv2.cvtColor(cv2.resize(cv2.imread(picture), (width, height), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2RGB)
t0 = time.time()
pipe = ov_genai.Image2VideoPipeline(model, device)
print("LOADED on %s in %.0f s" % (device, time.time() - t0), flush=True)
t1 = time.time()
video = pipe.generate(ov.Tensor(img[None].astype(np.uint8)), prompt, width=width, height=height, num_frames=frames,
                      num_inference_steps=steps, guidance_scale=3.0, frame_rate=24).video
data = np.asarray(video.data)[0]
print("PAINTED %d frames %dx%d in %.0f s" % (data.shape[0], data.shape[2], data.shape[1], time.time() - t1), flush=True)
os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
writer = cv2.VideoWriter(out, cv2.VideoWriter_fourcc(*"mp4v"), 24, (data.shape[2], data.shape[1]))
for f in data:
    writer.write(cv2.cvtColor(f, cv2.COLOR_RGB2BGR))
writer.release()
for n in (0, data.shape[0] // 2, data.shape[0] - 1):                      # three stills, to look at without a player
    cv2.imwrite(out[:-4] + "_f%02d.png" % n, cv2.cvtColor(data[n], cv2.COLOR_RGB2BGR))
print("SAVED", out, flush=True)
