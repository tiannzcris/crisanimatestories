---
name: voice-clone-setup
description: >-
  Free voice cloning and studio audio workflow for laptops without an NVIDIA GPU
  using Edge TTS + free Google Colab T4 GPU RVC or direct mic + FFmpeg EQ.
---

# Voice Clone & Studio Audio Setup

Read `pipeline/colab/rvc_voice_clone_guide.md` for full instructions.

## Hardware-Safe Rules (8 GB RAM / Intel UHD Graphics)
- NEVER install or run local PyTorch/RVC training on this laptop.
- Train the user's 3–5 minute clean voice recording once on **Google Colab Free T4 GPU** (Applio / RVC v2).
- Generate native Tagalog/English base timing locally via `pipeline/voice_gen.py` (`edge-tts`), convert to the user's voice via Colab RVC inference, and feed the output back with:
  ```powershell
  python pipeline/build_episode.py --episode <path> --custom-audio <cloned_voice.wav>
  ```
- After the user completes their voice model, record the Google Drive model name & settings in `memory/STUDIO_MEMORY.md`.
