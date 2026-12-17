# Cris Animate Stories (`C:\crisanimatestories`)

Free-first, multi-genre **Pinoy & English** animated storytelling studio for **YouTube (16:9)** and **Reels / TikTok / Shorts (9:16)** — built on **Remotion, FFmpeg, yt-dlp, Edge TTS, and Groq Whisper**, optimized for **8 GB RAM + Intel Core i5-1235U**.

---

## Project Structure

```text
C:\crisanimatestories\
├── GEMINI.md / AGENTS.md / CLAUDE.md   # Shared AI Studio Brain (works across Antigravity, Codex & Claude Code!)
├── memory/
│   ├── STUDIO_MEMORY.md                # Global studio log & voice clone status
│   └── genres/*.md                     # Per-genre long-term memory (episode history & style rules)
├── .agents/skills/                     # On-demand Antigravity workspace skills
├── content/
│   ├── pinoy/                          # 🇵🇭 Tagalog / Taglish Stories
│   │   ├── pinoy-drama/                # Heartfelt / viral twist & moral (Sample #1 style)
│   │   ├── horror/                     # Pinoy horror & urban legends
│   │   ├── explainer/                  # Philosophy / faith / life insights (Sample #2 style)
│   │   ├── comedy/                     # Kwentong barbero & Pinoy humor
│   │   └── mystery-maps/               # Strange places & geography trivia (Sample #3 style)
│   └── english/                        # 🌍 English Stories
│       ├── zack-explainers/            # Zack D. Films-style 45-60s fast explainers
│       ├── horror/                     # English creepy stories & mysteries
│       ├── mystery-maps/               # World geography & history documentaries
│       └── life-stories/               # Emotional stories with twists
├── studio/                             # Reusable Remotion 2D Studio Engine
│   ├── shared/characters/              # OvalCharacter (auto-blink, lip-sync, expressions, poses)
│   ├── shared/overlays/                # PhoneUI, KineticText, MapTelemetry
│   └── shared/captions/                # AutoCaptions (Groq Whisper word-level + scene fallback)
├── pipeline/                           # Free-first Python automation scripts
│   ├── llm_router.py                   # Free AI Router: Groq -> Gemini Free -> OpenRouter :free
│   ├── story_finder.py                 # Online research (Reddit + yt-dlp transcripts)
│   ├── story_generator.py              # Generates episode.json + registers in Remotion + logs memory
│   ├── voice_gen.py                    # Free Edge TTS (Tagalog & English) + custom/RVC voice + FFmpeg EQ
│   ├── captions_gen.py                 # Free Groq Whisper API word-level timestamps (0 RAM!)
│   ├── audio_mix.py                    # FFmpeg voice + auto-ducked BGM + loudness normalization
│   └── build_episode.py                # One-command full render (9:16 Reels + 16:9 YouTube)
└── output/                             # Rendered MP4s grouped by language -> genre -> episode
```

---

## Quick Start

### 1. (Optional) Add Free API Keys for AI Story Generation & Whisper Captions
Copy `.env.example` to `.env` and paste your free keys (no credit card needed):
- **Groq** (`console.groq.com/keys`) — Free Whisper captions + Llama 3.3 70B
- **Google AI Studio** (`aistudio.google.com/apikey`) — Free Gemini API (best for natural Tagalog!)
- **OpenRouter** (`openrouter.ai/keys`) — Free fallback models

### 2. Preview All Episodes Live in Remotion Studio
```powershell
npm run studio
```
*(Opens in browser with folders grouped into `Pinoy/` and `English/` -> Genre -> `9x16` & `16x9`!)*

### 3. Generate a Brand-New Episode Automatically (Free AI Router)
```powershell
# Pinoy Horror
python pipeline/story_generator.py --lang pinoy --genre horror --topic "Ang lumang elevator sa boarding house"

# English Zack-Style Explainer
python pipeline/story_generator.py --lang english --genre zack-explainers --topic "What happens if you fall into a volcano"
```

### 4. Render Voice + Captions + Both 9:16 Reels & 16:9 YouTube MP4s
```powershell
python pipeline/build_episode.py --episode content/pinoy/horror/ep01-huling-biyahe
```
*(To render only vertical Reels first: add `--format 9x16`.)*

### 5. Use Your Own Cloned Voice (Free Google Colab RVC)
See [`pipeline/colab/rvc_voice_clone_guide.md`](pipeline/colab/rvc_voice_clone_guide.md).
