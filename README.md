# Cris Animate Stories

Free-first, multi-genre **Pinoy & English** animated storytelling studio for **YouTube (16:9)** and **Reels / TikTok / Shorts (9:16)** — built on **Remotion, FFmpeg, Gemini 2.5 Flash TTS, Edge TTS, Groq Whisper, and Colab RVC**, optimized for **8 GB RAM + Intel Core i5 (no NVIDIA GPU needed)**.

---

## Fresh PC / Clone Setup (One Command!)

If you clone this repo on a new PC or after formatting Windows, follow these exact steps:

### Prerequisites (Install Once on a Fresh PC)
- **Git** (`winget install Git.Git`)
- **Node.js LTS** (`winget install OpenJS.NodeJS.LTS`)
- **Python 3.11+** (`winget install Python.Python.3.12`)
- **FFmpeg** (`winget install Gyan.FFmpeg`) — *restart terminal after installing*

### 1. Clone & Run One-Command Bootstrap
```powershell
git clone https://github.com/tiannzcris/crisanimatestories.git
cd crisanimatestories
python setup.py
```

**What `python setup.py` automatically creates & restores for you:**
- Creates `.env` from `.env.example` *(never overwrites an existing `.env`)*
- Creates all git-ignored folders (`output/`, `tmp/`, `references/`, `public/audio/sfx/`, `public/audio/bgm/`, `voice-samples/raw_voice/`, `voice-samples/clean/`, `voice-samples/model/`)
- Installs Remotion & React dependencies (`npm install`)
- Installs Python pipeline packages (`pip install -r pipeline/requirements.txt`)
- Regenerates all **15 copyright-free SFX & BGM MP3 assets** (`python pipeline/generate_sound_pack.py`)
- Prints a live readiness check for your API keys and voice clone model

### 2. Restore Your 2 Private Items (Not Stored on GitHub for Security)
1. **Paste your free API keys into `.env`** *(created automatically by `python setup.py`)*:
   - `GROQ_API_KEY` → `https://console.groq.com/keys` *(Free Whisper word-level captions + fast free LLM)*
   - `GEMINI_API_KEY` → `https://aistudio.google.com/apikey` *(Free Gemini LLM + expressive Gemini 2.5 Flash TTS for natural Tagalog/English!)*
   - `OPENROUTER_API_KEY` → optional `:free` fallback
2. **(Optional) Restore your trained RVC Voice Clone Model** from your Google Drive backup (`My Drive/ApplioBackup/cris_narrator_v1/`) into `voice-samples/model/`:
   - `cris_narrator_v1_200e_2800s.pth`
   - `cris_narrator_v1.index`

---

## Daily Studio Commands

### Preview All Episodes Live in Remotion Studio
```powershell
npm run studio
```
*(Grouped into `Pinoy/` and `English/` → Genre → `9x16` Reels/Shorts & `16x9` YouTube.)*

### Generate a Brand-New Episode Automatically (Free AI Router)
```powershell
# Pinoy Horror (with cinematography shots, BGM, and micro-SFX cues)
python pipeline/story_generator.py --lang pinoy --genre horror --topic "Ang lumang elevator sa boarding house"

# English Zack-Style Fast Explainer
python pipeline/story_generator.py --lang english --genre zack-explainers --topic "What happens if you fall into a volcano"
```

### Build & Render an Episode (Voice + Whisper Captions + 9:16 & 16:9 MP4)
```powershell
# Uses Gemini 2.5 Flash TTS by default (auto-falls back to Edge TTS)
python pipeline/build_episode.py --episode content/pinoy/horror/ep02-suki-sa-tindahan --format 9x16

# Or supply your Colab RVC cloned voice / direct mic WAV:
python pipeline/build_episode.py --episode content/pinoy/horror/ep02-suki-sa-tindahan --custom-audio voice-samples/suki_cris_voice_v2.wav --format both
```
*(Remotion runs at `--concurrency=2` by default so 8 GB RAM laptops stay fast and stable.)*

### Regenerate the 15-Asset Copyright-Free Sound Pack Anytime
```powershell
python pipeline/generate_sound_pack.py
```

---

## Project Structure

```text
crisanimatestories/
├── setup.py                            # One-command fresh-clone studio bootstrap
├── .env.example                        # Template auto-copied to .env by setup.py
├── GEMINI.md / AGENTS.md / CLAUDE.md   # Shared AI Studio Brain (Antigravity, Codex & Claude Code)
├── memory/
│   ├── STUDIO_MEMORY.md                # Global studio state, API & voice clone log
│   └── genres/*.md                     # Per-genre long-term memory (episode history & tone rules)
├── .agents/skills/                     # On-demand workspace production skills
├── content/
│   ├── pinoy/                          # Tagalog / Taglish (pinoy-drama, horror, explainer, comedy, mystery-maps)
│   └── english/                        # English (zack-explainers, horror, mystery-maps, life-stories)
├── studio/                             # Reusable Remotion 2D/2.5D Studio Engine
│   ├── shared/EpisodePlayer.tsx        # Cinematography Shot Rig (7 shots + shotCuts) & multi-layer SFX/BGM audio
│   ├── shared/characters/              # OvalCharacter (silent acting vs. viseme lip-sync, wardrobes/hats/poses)
│   ├── shared/scenes/                  # Stylized 2.5D procedural & toon backgrounds + weather/lightning
│   ├── shared/overlays/                # PhoneUI, FB Live, CCTV, Signboard, LineGraph, KineticText, MapTelemetry
│   └── shared/captions/                # AutoCaptions (Groq Whisper word-level + scene fallback)
├── pipeline/                           # Free-first Python automation scripts
│   ├── llm_router.py                   # Free AI Router: Groq -> Gemini Free -> OpenRouter :free
│   ├── story_finder.py                 # Online story/trend research (Reddit + yt-dlp transcripts)
│   ├── story_generator.py              # Generates cinematic episode.json + registers in Remotion + logs memory
│   ├── voice_gen.py                    # Gemini 2.5 Flash TTS + Edge TTS fallback + custom/RVC voice + FFmpeg EQ
│   ├── captions_gen.py                 # Free Groq Whisper API word-level timestamps (0 local RAM!)
│   ├── generate_sound_pack.py          # Procedural 100% copyright-free SFX & BGM generator (15 MP3s)
│   ├── audio_mix.py                    # FFmpeg voice + auto-ducked BGM + loudness normalization
│   ├── build_episode.py                # One-command build & render (9:16 Reels + 16:9 YouTube)
│   └── colab/rvc_voice_clone_guide.md  # Free Google Colab T4 GPU voice cloning guide
└── output/                             # Rendered MP4s (git-ignored, generated locally)
```
