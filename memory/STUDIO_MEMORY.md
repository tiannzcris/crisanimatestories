# Studio Long-Term Memory (`STUDIO_MEMORY.md`)

> Shared operational log across all chats and AI sessions. Keep concise and factual.

## Channel & Brand Identity
- **Project Name:** Cris Animate Stories (`C:\crisanimatestories`)
- **Target Platforms:** YouTube (`16:9` 1920x1080) + Facebook Reels / TikTok / YouTube Shorts (`9:16` 1080x1920)
- **Visual Signature:**
  - Story / Explainer / Horror / Comedy genres: Clean 2D/2.5D oval-head stick-limb animated characters (`OvalCharacter.tsx`), animated Phone UI inserts (`PhoneUI.tsx`), kinetic comic text (`KineticText.tsx`), and word-synced bold captions (`AutoCaptions.tsx`).
  - Mystery / Geography / Trivia genres: Tilted map telemetry with radar pings, distance lines, holographic icons, and animated counters (`MapTelemetry.tsx`).

## Voice & Audio Status
- **Primary Storytelling TTS (Free, Natural Tagalog/English Acting):** **Gemini 2.5 Flash TTS** (`gemini-2.5-flash-preview-tts`, genre-directed voices: `Charon` horror/mystery, `Orus` drama/explainer, `Puck` comedy/Zack) via `pipeline/voice_gen.py --tts auto`
- **Fallback TTS (Free, Unlimited):** `edge-tts` (`fil-PH-AngeloNeural` / `en-US-AndrewNeural`)
- **Personal Voice Clone (RVC via Free Google Colab T4):** **TRAINED!** Model `cris_narrator_v1` (`cris_narrator_v1_200e_2800s.pth` + `cris_narrator_v1.index`, 40k HiFi-GAN, `rmvpe`, 200 epochs / 2800 steps, lowest gen loss `14.753` at ep 195). Trained on 3m56s clean Tagalog+English dataset (`voice-samples/clean/cris_voice_dataset_40k.wav`). Recommended Applio settings: `Index Rate 0.40–0.50`, `Protect Voiceless Consonants 0.38`, `RMS Mix Rate 0.25`.

## Free API Providers Configured
- Groq (`GROQ_API_KEY` — Whisper `whisper-large-v3-turbo` captions + `openai/gpt-oss-120b` LLM): **Configured & verified in `.env`**
- Google AI Studio (`GEMINI_API_KEY` — `gemini-flash-latest` / `gemini-3.1-flash-lite` Free Tier): **Configured & verified in `.env`**
- OpenRouter (`OPENROUTER_API_KEY` — `:free` fallback): _Optional / not needed yet_

## Studio Decisions Log
- **2026-12-16:** Initialized dual-language (`content/pinoy/` + `content/english/`) Remotion studio optimized for 8 GB RAM / Intel Core i5-1235U (`--concurrency=2`) with 3-layer memory (`GEMINI.md` + `memory/genres/*.md` + `.agents/skills/`).
- **2026-12-18:** Upgraded to Tiered Free-to-Optional-Subscription routing: added **OmniRoute** (`localhost:20128/v1`) + **NVIDIA NIM** to `pipeline/llm_router.py`, added `configs/hermes-omniroute/` for Hermes Agent fallback, and built `pipeline/studio_team.py` (4-agent live studio chat room with optional Human-in-the-Loop checkpoints & `team_chat.md` logs).
- **2026-12-18:** User trained personal RVC voice model (`voice-samples/model/cris_narrator_v1_200e_2800s.pth` & `.index`).
- **2026-12-17:** Adopted the Mang Ussop / Aling Nena Cinematography & Audio Craft Standard across the studio: generated 15 100% copyright-free SFX & BGM assets (`pipeline/generate_sound_pack.py` → `public/audio/sfx/` & `public/audio/bgm/`), built the Cinematography Shot System (`wide`, `medium`, `closeup`, `extreme-closeup`, `low-angle`, `over-shoulder`, `insert` + 2–4s intra-scene `shotCuts`) and multi-layer audio engine (`bgmFile` auto-fade + `ambientSfx` + timed `sfx` cues) in `EpisodePlayer.tsx`, and updated `story_generator.py` & `GEMINI.md` so all future episodes use them automatically.
