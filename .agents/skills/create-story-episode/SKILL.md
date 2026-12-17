---
name: create-story-episode
description: >-
  End-to-end workflow to research, write, generate voice & Whisper captions, and
  render a dual-format (16:9 YouTube + 9:16 Reels/Shorts) Pinoy or English story
  episode in Cris Animate Stories.
---

# Create Story Episode Workflow

Follow this exact sequence whenever creating a new video episode in `C:\crisanimatestories`.

## 1. Load ONLY the Target Genre Memory
- Identify `language` (`pinoy` or `english`) and `genre` (`pinoy-drama`, `horror`, `explainer`, `comedy`, `mystery-maps`, `zack-explainers`, `life-stories`).
- Read `memory/genres/<genre>.md` so you never repeat a past plot and stay consistent with recurring characters & pacing.
- Also read the matching craft skill if needed:
  - Pinoy genres → `.agents/skills/genre-pinoy-stories/SKILL.md`
  - English Zack/Maps genres → `.agents/skills/genre-english-zack/SKILL.md`

## 2. Optional Online Research (Inspiration Only)
- To find trending themes or study hooks:
  ```powershell
  python pipeline/story_finder.py --genre horror --query "pinoy urban legend"
  ```
- Or pull a reference YouTube transcript via `yt-dlp`:
  ```powershell
  python pipeline/story_finder.py --youtube "https://www.youtube.com/watch?v=..."
  ```
- **Rule:** Never copy scripts verbatim. Transform inspiration into a 100% original story.

## 3. Generate or Draft `episode.json`
- **Free-first route (saves paid subscription quota!):**
  ```powershell
  python pipeline/story_generator.py --lang pinoy --genre horror --topic "Ang lumang elevator sa dorm"
  ```
- **Direct creative route:** Write `content/<lang>/<genre>/<ep-id>/episode.json` directly following `studio/types/episode.ts` and register it in `studio/registry.ts`.

## 4. Build Voice, Captions & Dual-Format Renders (16:9 + 9:16)
- Run the low-RAM orchestrator (`--concurrency=2` for 8 GB RAM):
  ```powershell
  python pipeline/build_episode.py --episode content/<lang>/<genre>/<ep-id>
  ```
- If using a personal RVC voice clone or mic recording:
  ```powershell
  python pipeline/build_episode.py --episode content/<lang>/<genre>/<ep-id> --custom-audio path\to\voice.wav
  ```

## 5. Update Long-Term Memory
- Append a 1-line summary (Episode ID, Title, Hook/Twist, Characters used) to `memory/genres/<genre>.md`.
- Output videos land cleanly in `output/<lang>/<genre>/<ep-id>/`.
