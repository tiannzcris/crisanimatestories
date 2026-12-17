# CLAUDE.md — Claude Code Shared Memory Pointer

This project (`C:\crisanimatestories`) shares one unified studio brain across **Antigravity** (`GEMINI.md`), **Codex** (`AGENTS.md`), and **Claude Code** (`CLAUDE.md`).

Before doing any work, read:
1. `GEMINI.md` — Shared studio architecture, hardware limits (8 GB RAM, Intel UHD, `--concurrency=2`), dual-language structure (`content/pinoy/` + `content/english/`), and free-first pipeline rules.
2. `memory/STUDIO_MEMORY.md` — Global studio state, voice clone status, and decisions log.
3. `memory/genres/<genre>.md` — Genre-specific episode history and style rules (load ONLY the target genre).
4. `.agents/skills/` — Reusable multi-step production workflows.

## Multi-Agent Role Split (Safe Across CLIs)
- **Researcher / Writer Agent:** Uses `pipeline/story_finder.py` & `pipeline/story_generator.py` (or drafts `episode.json` directly) and updates `memory/genres/<genre>.md`.
- **Audio & Captions Agent:** Runs `pipeline/voice_gen.py`, `pipeline/captions_gen.py`, and `pipeline/audio_mix.py`.
- **Scene & Animation Director Agent:** Edits `studio/` Remotion components or refines `episode.json` visual cues.
- **Render & QA Agent:** Runs `npm run typecheck` and `pipeline/build_episode.py` to export `16:9` YouTube + `9:16` Reels/Shorts.
