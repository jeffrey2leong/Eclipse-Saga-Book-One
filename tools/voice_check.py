"""Listens to every spoken story line and checks it against the script.

A Whisper speech model (OpenVINO format) writes down what each sound file says. The check reports, per line,
how many of the script's words were heard, and per speaker the voice pitch and the speaking speed.

Usage:  <python with openvino_genai> tools/voice_check.py <lines.json> <whisper model folder> [report.json]
  lines.json is made by:  node tools/export_lines.js > lines.json
  Needs ffmpeg on the path. The model is only read, never changed.
  Device: the NPU by default (set DEVICE=GPU or CPU to change). Getting the model ready for the NPU takes some minutes each
  run: set OV_CACHE=<a folder> to keep the prepared model there, so the next run starts at once.
  ONLY=intro_1,quiza_math_13 checks only those lines; ONLY=@<file> reads the list from a file (one line name per line). A Whisper model in OpenVINO format is needed, for example
  whisper-medium."""
import json, os, re, subprocess, sys

import numpy as np
import openvino_genai as ov_genai

GAME = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NUMS = {"0": "zero", "1": "one", "2": "two", "3": "three", "4": "four", "5": "five", "6": "six", "7": "seven", "8": "eight", "9": "nine", "10": "ten"}


def words(text):
    return [NUMS.get(w, w) for w in re.sub(r"[^a-z0-9' ]", " ", text.lower().replace("-", " ")).replace("'", "").split()]


def load(path):
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", path, "-f", "f32le", "-ac", "1", "-ar", "16000", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32)


def pitch(wave):
    """median voice pitch in Hz, by autocorrelation on 40 ms frames"""
    found = []
    for i in range(0, len(wave) - 640, 320):
        frame = wave[i:i + 640] - wave[i:i + 640].mean()
        if np.sqrt((frame ** 2).mean()) < 0.03:
            continue
        ac = np.correlate(frame, frame, "full")[639:]
        lo, hi = 16000 // 400, 16000 // 60
        k = lo + int(np.argmax(ac[lo:hi]))
        if ac[k] > 0.45 * ac[0]:
            found.append(16000 / k)
    return float(np.median(found)) if found else 0.0


def heard_share(script, said):
    """share of the script's words that were heard, in order (longest common subsequence)"""
    a, b = words(script), words(said)
    row = [0] * (len(b) + 1)
    for x in a:
        prev = 0
        for j, y in enumerate(b, 1):
            keep = row[j]
            row[j] = prev + 1 if x == y else max(row[j], row[j - 1])
            prev = keep
    return row[-1] / max(1, len(a))


def main():
    scenes = json.load(open(sys.argv[1], encoding="utf-8"))
    device = os.environ.get("DEVICE", "NPU")                             # the NPU is free while the graphics chip paints or makes models
    keep = {"CACHE_DIR": os.environ["OV_CACHE"]} if os.environ.get("OV_CACHE") else {}
    try:
        pipe = ov_genai.WhisperPipeline(sys.argv[2], device, **keep)
    except Exception as e:
        print("could not use %s (%s), using the processor" % (device, str(e)[:120]), flush=True); device = "CPU"; pipe = ov_genai.WhisperPipeline(sys.argv[2], "CPU")
    print("DEVICE", device, flush=True)
    lines, who = [], {}
    only = os.environ.get("ONLY", "")                                 # check only these lines, for example ONLY=intro_1,quiza_math_13
    only = set(filter(None, open(only[1:], encoding="utf-8").read().split() if only.startswith("@") else only.split(",")))
    for name, rows in scenes.items():
        for i, row in enumerate(rows):
            if not row or (only and "%s_%d" % (name, i) not in only):   # a number with no line (Book Two), or not asked for
                continue
            path = os.path.join(GAME, "sound", "voice", "%s_%d.ogg" % (name, i))
            if not os.path.exists(path):
                lines.append({"line": "%s_%d" % (name, i), "who": row["w"], "missing": True}); continue
            wave = load(path)
            said = str(pipe.generate(wave.tolist(), language="<|en|>", task="transcribe")).strip()
            share, secs = heard_share(row["t"], said), len(wave) / 16000
            lines.append({"line": "%s_%d" % (name, i), "who": row["w"] or "Storyteller", "share": round(share, 2), "secs": round(secs, 1), "script": row["t"], "heard": said})
            w = who.setdefault(row["w"] or "Storyteller", {"pitch": [], "wpm": [], "share": []})
            w["pitch"].append(pitch(wave)); w["wpm"].append(len(words(row["t"])) / secs * 60); w["share"].append(share)
            print("%-14s %-13s %3.0f%%  %s" % (lines[-1]["line"], lines[-1]["who"], share * 100, "" if share >= 0.9 else "HEARD: " + said), flush=True)
    summary = {k: {"lines": len(v["share"]), "pitch_hz": round(float(np.median([p for p in v["pitch"] if p] or [0]))), "words_per_minute": round(float(np.mean(v["wpm"]))), "heard": round(float(np.mean(v["share"])), 3)} for k, v in who.items()}
    print(json.dumps(summary, indent=1))
    if len(sys.argv) > 3:
        json.dump({"speakers": summary, "lines": lines}, open(sys.argv[3], "w", encoding="utf-8"), indent=1)


main()
