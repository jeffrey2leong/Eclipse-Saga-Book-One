"""Speaks story lines with the Kokoro voice model and saves one sound file per line.

Usage:  <Kokoro python> tools/voice_batch.py <lines.json> [scene ...]
  lines.json is made by:  node tools/export_lines.js > lines.json
  With no scene names, every scene is spoken. Lines already spoken are skipped.
Output: sound/voice/<scene>_<line number>.ogg  (needs ffmpeg on the path)
Kokoro is installed outside the game folder; see CREDITS.md."""
import json, os, re, subprocess, sys, tempfile, time

import numpy as np
import soundfile as sf
from kokoro import KPipeline

GAME = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# one voice for each speaker: (language code, voice name, speed), and for a few a sound effect (an ffmpeg audio filter).
# Voice names with a comma between them are mixed in equal parts by Kokoro (a name given twice counts twice): that makes more
# voices out of the ones installed. YOUNG(x) changes the pitch by that much at the same speed (above 1 for a child, below 1 for an old voice).
YOUNG = lambda up: "asetrate=24000*%s,aresample=24000,atempo=%.6f" % (up, 1 / up)
VOICES = {
    "": ("b", "bm_george", 0.95),          # the storyteller
    "Kai": ("a", "am_fenrir", 1.0),
    "Lyra": ("a", "af_heart", 1.0),
    "Ren": ("a", "am_echo", 0.92),
    "Elder": ("b", "bf_emma", 0.9),
    "Merchant": ("a", "am_eric", 0.92),
    "Vega": ("b", "bm_lewis", 0.9),
    "Eclipse Lord": ("a", "am_onyx", 0.82),
    "Bram": ("b", "bm_daniel", 0.95),
    "Mira": ("a", "af_bella", 1.0),
    "Sato": ("b", "bm_fable", 0.85),
    "Innkeeper": ("b", "bf_isabella", 0.95),
    "Smith": ("a", "am_adam", 0.9),
    "Hale": ("b", "bf_lily", 0.92),
    "Dorn": ("a", "am_santa", 0.9),
    "Ysa": ("a", "af_nova", 1.0),
    "Tam": ("a", "am_michael", 0.85),
    "Brenna": ("a", "af_sarah", 0.95),
    "Hermit": ("b", "bm_fable", 0.88),
    "Spirit": ("a", "af_sky", 0.9),
    "Sentry": ("a", "am_liam", 0.95),
    "Statue": ("a", "am_onyx", 0.8),
    # ---- the hero stories (js/stories1.js). Everyone else in them keeps the voice above. ----
    "Bors": ("a", "am_santa,am_santa,am_onyx", 0.9, YOUNG(0.95)),   # retired sergeant of about seventy, gruff and warm, a little low
    "Stranger": ("a", "am_puck,am_eric", 1.12, YOUNG(1.1)),         # two imps in a long coat: too smooth, too quick, a little silly
}
pipes = {}
# how to say a line that the voice model reads badly when it is given the text as written: whole lines first, then parts of lines
SAY_LINE = {"6": "The number six.", "Au": "A, U.", "Ag": "A, G.", "Copper": "It is copper.", "Silver": "Silver.", "The liver": "The liver.", "162 Sol": "One hundred and sixty-two soul.", "180 Sol": "One hundred and eighty soul.",
            "0 degrees Celsius": "Zero degrees Celsius.",
            # brought across from Book Two's copy of this tool (they change nothing here unless such a line is added)
            "12345678": "One, two, three, four, five, six, seven, eight.", "Chalk": "It is chalk.",
            # the hero stories: a line of one word that came out as "sober", and "Fight" that came out as "vite". (Ren's answer was the one
            # word "Soup." too; no spelling of it was heard right, so the line itself is now "Yes, please. Soup.")
            "Soup?": "[Soup](/s\u02c8u\u02d0\u02d0p/)?", "Fight first.": "Fight, first."}
SAY_PART = [(r"\bAu\b", "A U"), (r"\bAg\b", "A G"), ("name-and-password", "name and password"), ("screen-lock", "screen lock"), ("Attackers try", "Attackers will try"),
            # brought across from Book Two's copy: two town names, and "mended", which the voice read as "men-died"
            ("Dunehaven", "Dune-haven"), ("Highmesa", "High Mesa"), (r"\b([Mm])ended\b", "[\\1ended](/m\u02c8\u025bnd\u026ad/)"),
            # an answer that is only a sum of money (it gets a full stop, or its last word is swallowed), and a last word that was cut short
            (r"^(\d+) Sol$", r"\1 soul."),
            # Sol, the money, is said like the English word "soul": it is spelled so for the voice, never on the screen
            (r"\bSol\b", "soul"), (r"photo$", "photo."),
            ("Glasstail", "Glass Tail"), ("Mudjaw", "Mud-jaw"),
            # the hero stories: "sulked" was read as "soaked" without a pause before it
            ("sank low and sulked", "sank low, and sulked")]
if os.environ.get("SAY_FILE"):                                        # trial pronunciations: {"text as written": "text to say"}
    SAY_LINE.update(json.load(open(os.environ["SAY_FILE"], encoding="utf-8")))


def spoken(text):
    if text in SAY_LINE:
        return SAY_LINE[text]
    for pattern, say in SAY_PART:
        text = re.sub(pattern, say, text)
    return text


def speak(who, text, out):
    if who not in VOICES:
        raise SystemExit("no voice is set for the speaker %r: add it to VOICES" % who)
    lang, voice, speed = VOICES[who][:3]
    effect = ["-af", VOICES[who][3]] if len(VOICES[who]) > 3 else []
    if lang not in pipes:                                         # the processor: Kokoro is small, and the graphics chip is left to the painting
        pipes[lang] = KPipeline(lang_code=lang, repo_id="hexgrad/Kokoro-82M", device="cpu")
    parts = [np.asarray(audio) for _, _, audio in pipes[lang](spoken(text), voice=voice, speed=speed)]
    wav = os.path.join(tempfile.gettempdir(), "eclipse_voice_%d.wav" % os.getpid())   # its own file, so two runs can work side by side
    sf.write(wav, np.concatenate(parts), 24000)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav] + effect + ["-c:a", "libvorbis", "-q:a", "4", out], check=True)
    os.remove(wav)


def main():
    scenes = json.load(open(sys.argv[1], encoding="utf-8"))
    for name in sys.argv[2:] or list(scenes):
        for i, line in enumerate(scenes[name]):
            if not line or not line.get("t"):                     # a number with no line (a scene that shares another scene's files)
                continue
            out = os.path.join(GAME, "sound", "voice", "%s_%d.ogg" % (name, i))
            if os.path.exists(out):
                continue
            t0 = time.time()
            speak(line["w"], line["t"], out)
            print("SAVED %s %.1f s" % (out, time.time() - t0), flush=True)


main()
