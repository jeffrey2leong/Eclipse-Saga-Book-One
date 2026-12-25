# Credits

Eclipse Saga, Book One: The Black Sun.

## Created by

Jeffrey Leong ([@jeffrey2leong](https://github.com/jeffrey2leong)): concept, direction, design decisions and review.

## Tools

Everything below ran on my own laptop. No cloud service made any picture, voice, clip or model.

- [Claude Code](https://claude.com/claude-code) by Anthropic: research, game code and testing.
- [FastSD CPU](https://github.com/rupeshs/fastsdcpu) by Rupesh Sreeraman, with OpenVINO: runs the image model on an Intel processor or its built-in graphics.
- FLUX.3 Klein by Black Forest Labs: the image model that painted the pictures. The pictures in this repository are AI-generated.
- [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) by hexgrad (Apache 2.0 licence): the voice model that speaks the lines, run on the laptop, one voice for each character. The hero chapters of v1.1 added voices for Sergeant Bors and the Stranger. The voices in this repository are AI-generated.
- [LTX-Video](https://huggingface.co/Lightricks/LTX-Video) by Lightricks, run with OpenVINO on Intel Arc graphics: the nine living video clips. The clips in this repository are AI-generated.
- [Hunyuan3D-2](https://github.com/Tencent/Hunyuan3D-2) by Tencent, run with PyTorch on Intel Arc graphics: turns a painting into a 3D shape. The 3D models in this repository are AI-generated.
- [three.js](https://threejs.org/) (MIT licence, a copy is in `js/lib/three`): draws the 3D characters in the browser.
- [Whisper](https://github.com/openai/whisper) by OpenAI, in OpenVINO form, run on the laptop's NPU: listened to every spoken line to check it against the script.
- [PyTorch](https://pytorch.org/) with Intel GPU support, [OpenVINO](https://github.com/openvinotoolkit/openvino), [trimesh](https://trimesh.org/), [PyMeshLab](https://github.com/cnr-isti-vclab/PyMeshLab), [xatlas](https://github.com/mworchel/xatlas-python) and [OpenCV](https://opencv.org/): the tools behind the 3D models and their colours.
- [Pillow](https://python-pillow.org/): the pictures on the README page.
- [FFmpeg](https://ffmpeg.org/): sound conversion.

## Sound

All sound in this repository is public domain (CC0 1.0). No credit is required; the sources are listed with thanks.

- **Battle music:** "Epic Boss Battle [Seamlessly Looping]" by Juhani Junkala, from [OpenGameArt](https://opengameart.org/content/boss-battle-music).
- **Music for towns, the map, journeys, shrines and the tower:** six tracks from "Orchestral and World Music Pack" by Ragnar Random, from [OpenGameArt](https://opengameart.org/content/orchestral-and-world-music-pack). They were made smaller with FFmpeg; nothing else was changed. Which track is which file is in [`sound/SOURCES.txt`](sound/SOURCES.txt).
- **Effects:** chosen from "150 Combat Sound Effects" by Untamed Pixels, from [OpenGameArt](https://opengameart.org/node/195932), which collects CC0 sounds by Cosmo Myzrail Gorynych (CoMiGo's Bleeps and Bloops), Kenney (Impact Sounds, RPG Audio, Sci-fi Sounds), Kronbits (200 Free SFX) and lentikula (Basic, Druid and Healing Spell Impacts, Sci-Fi Weapon Shots). The game uses 39 of them, in `sound/sfx`. The pack's own source list, with a link for each, is kept in [`sound/SOURCES.txt`](sound/SOURCES.txt).
