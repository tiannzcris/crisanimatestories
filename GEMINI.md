# Cris Animate Stories — Shared Studio Brain (Always-On Memory)

Read this at the start of every session in `C:\crisanimatestories`.

## 1. Studio Mission & Dual-Language Structure
This studio produces high-retention animated storytelling videos for **both 16:9 (YouTube)** and **9:16 (Reels / TikTok / Shorts)** across two clearly separated catalogs:
- **`content/pinoy/`** (Tagalog / Taglish, default voice: `fil-PH-AngeloNeural` or user's RVC voice clone)
  - `pinoy-drama/` — Heartfelt, relatable Pinoy stories with viral plot twists & moral lessons
  - `horror/` — Pinoy horror, multo, urban legends, creepy true-to-life twists
  - `explainer/` — Philosophy, faith, psychology & deep-dive life insights (2D cartoon explainer)
  - `comedy/` — Kwentong barbero & Pinoy humor with punchline twists
  - `mystery-maps/` — Strange places, PH & world geography trivia (tilted map + radar telemetry)
- **`content/english/`** (English, default voice: `en-US-AndrewNeural` or user's RVC voice clone)
  - `zack-explainers/` — Fast-paced 45–60s "What happens if..." / weird science / bizarre history (Zack D. Films style)
  - `horror/` — English creepy tales, mysteries & urban legends
  - `mystery-maps/` — Global geography, space & history documentaries
  - `life-stories/` — Emotional & motivational stories with plot twists

## 2. Hardware Constraints (CRITICAL)
- **PC:** Intel Core i5-1235U (10c/12t), **8 GB DDR4 RAM**, NVMe SSD, **Intel UHD Graphics (NO NVIDIA GPU)**.
- **Always obey these rules:**
  - Keep Remotion concurrency at **`--concurrency=2`** (configured in `remotion.config.ts`).
  - Keep visuals **lightweight 2D SVG / React / Canvas** (avoid heavy local 3D WebGL or local PyTorch GPU models).
  - Use **Groq Whisper Free API** for captions (0 RAM load on laptop); use `faster-whisper tiny` only as offline fallback.
  - Run **RVC voice cloning** on **free Google Colab (T4 GPU)**, never locally on this laptop.

## 2.5. Visual Quality, Acting & Lip-Sync Standard (MANDATORY)
- **Silent Acting vs. Dialogue Lip-Sync:** When the **narrator** is talking, set `speaking: false` on actors so they act silently (blink, head tilt, walk, expressions, `sweat`, `reactionMark`). Set `speaking: true` + `dialogueText` (with `dialogueStartRatio`/`dialogueEndRatio`) **ONLY** during direct quoted character dialogue so viseme mouth shapes (`A/O/E/M`) match speech accurately.
- **Story-Matched Characters:** Always match `outfit`, `hat`, `hairStyle`, `hasMustache`, `hasWrinkles`, and `pose` to the character's role (e.g., farmer with `straw-hat`/`salakot` & `farmer-vest`, marites with `bun-hairpin` & `floral`).
- **Style Consistency (CRITICAL — User Preference):** NEVER use moody photorealistic photo backgrounds behind 2D cartoon characters (causes sticker-like mismatch!). Always use **clean, vibrant, stylized cartoon / cel-shaded 3D-toon environments** (`SceneBackground.tsx` stylized places, or strictly cel-shaded/low-poly toon art) that visually match `OvalCharacter`.
- **Planted Grounded Animation:** Feet and ground shadows MUST stay 100% planted (no trampoline bounce on idle!). Keep camera moves smooth & subtle (never long camera shake).

## 2.6. Cinematography, Audio Storytelling & Writing Standard (Mang Ussop / Aling Nena Style)
- **Film Shot Variety (Every 2–4 Seconds):** Never stay frozen on one front-facing shot! Use `shot` / intra-scene `shotCuts` in `episode.json` (`wide` establishing → `medium` dialogue → `closeup` / `extreme-closeup` reaction on `focusActor` → `low-angle` → `over-shoulder` peek → `insert` detail focus).
- **Audio Storytelling (50% of Impact):** Every episode MUST include genre-matched `bgmFile` (`horror-drone`, `drama-warm`, `comedy-upbeat`, `doc-pulse`) + timed micro-SFX cues per scene (`rain-loop`, `thunder-boom`, `clock-tick`, `heartbeat`, `door-knock`, `gasp-sting`, `boom-impact`, `whoosh`, `pop`, `ping`, `duck-quack`) from `public/audio/`.
- **High-Retention Story Craft:** Open with a 0–5s counter-intuitive/curiosity hook → build escalation & antagonist/chismis tension → deliver a surprising twist (plus real-world insight where fitting) → land a memorable emotional or funny callback payoff.

## 3. Tiered Free-to-Optional-Subscription Policy (Quota Saver)
- **Tier 1 (Optional Paid Subscriptions):** Antigravity, Claude Code, Codex — reserve for heavy Remotion animation coding, architecture upgrades, and visual QA.
- **Tier 2 (Free Auto-Failover Gateway):** **OmniRoute** (`http://localhost:20128/v1`) pooling free-tier providers (**Groq**, **Google AI Studio / Gemini Free**, **NVIDIA NIM**, **OpenRouter `:free`**) via `pipeline/llm_router.py` (auto-switches if any free provider hits rate limits!).
- **Tier 3 (Free Backup Agent + Virtual Studio Team):** **Hermes Agent** (`configs/hermes-omniroute/hermes_config.yaml`) + **`pipeline/studio_team.py`** (4-agent live team chat: Producer → Scriptwriter → Cinematography Director → QA Builder, with optional Human-in-the-Loop checkpoints).

## 4. Long-Term Memory Rules (How to Read & Update Memory)
- **Studio-wide updates** (new reusable components, voice clone status, channel branding, workflow tweaks): update `memory/STUDIO_MEMORY.md`.
- **Genre-specific work**: BEFORE writing or editing an episode in a genre, read its memory file in `memory/genres/<genre>.md` so you never repeat plots, keep recurring characters consistent, and follow that genre's tone/pacing.
- **After completing an episode**: append a short entry to the corresponding `memory/genres/<genre>.md` (Episode ID, Title, Hook, Twist, Characters, Notes/Learnings).

## 5. Key Commands
- Preview Studio: `npm.cmd run studio`
- Check Free Providers & OmniRoute Status: `python pipeline/llm_router.py --status`
- Run 4-Agent Virtual Studio Team (with optional checkpoints): `python pipeline/studio_team.py --lang pinoy --genre horror --topic "..."`
- Generate Storyboard JSON directly (single-shot): `python pipeline/story_generator.py --lang pinoy --genre horror --topic "..."`
- Research Story Ideas Online: `python pipeline/story_finder.py --query "pinoy urban legends"`
- Full Episode Build (Voice + Captions + Audio Mix + Render 16:9 & 9:16): `python pipeline/build_episode.py --episode content/pinoy/horror/ep01-huling-biyahe`
