---
name: genre-english-zack
description: >-
  Zack D. Films-style fast-paced English storytelling for zack-explainers,
  mystery-maps, horror, and life-stories in content/english/.
---

# English Fast-Paced Storytelling (Zack D. Films Style)

Use this guide when creating episodes in `content/english/`.

## Pacing & Script Formula (40–60 Seconds Ideal for Shorts/Reels)
1. **Zero-Fluff Hook (0–2.5s):** Start immediately with "If you...", "What happens if...", or a shocking concrete fact.
   - Example: *"If you get stranded at Point Nemo, the closest humans to you aren't on Earth."*
2. **Visual Beat Every 2.5–4 Seconds:** Never leave a static screen. Combine:
   - `mapOverlay` (radar rings, distance lines, animated counters, `dangerZone`, `impacts`, `iss`/`boat` icons)
   - `kineticOverlay` (`popText`, `stampText`, `badgeNumber`, `vsLeft`/`vsRight`)
   - `camera` (`zoom-in`, `pan-right`, `shake` on impact)
3. **Clear Simple English:** 6th-grade reading level, crisp active verbs, concrete numbers (`400 km`, `260+ spacecraft`, `46 hours`).
4. **Loopable / Comment-Bait Outro:** End with a twist fact or a 1-sentence question that triggers comments (*"Would you ever sail across it?"*).
5. **Voiceover Settings (Free Edge TTS):**
   - `en-US-AndrewNeural` or `en-US-GuyNeural`, `voiceRate`: `"+6%"` to `"+8%"` for crisp Shorts pacing.
