---
name: genre-pinoy-stories
description: >-
  Pinoy storytelling craft for Tagalog/Taglish videos (pinoy-drama, horror,
  explainer, comedy, mystery-maps) with viral hooks, plot twists, and moral payoffs.
---

# Pinoy Storytelling Craft Guide

Use this guide when writing scripts & `episode.json` for `content/pinoy/`.

## Core Retention Formula
1. **0–3 Second Hook:** Open right in the middle of intrigue, conflict, or irony. Never start with "Magandang araw mga ka-..."
   - *Drama example:* "Dalawang beses nag-viral si Mama dahil sa 'kin. Yung una... dahil nagsinungaling ako."
   - *Horror example:* "Alas-tres nang sumakay ang huling pasahero — pero walang anino sa sahig."
   - *Explainer example:* "Gumagamit ka ng logic para sabihing walang Diyos — pero saan galing ang logic?"
2. **Short Punchy Beats:** 12–25 words per scene so captions stay crisp and visuals change every 3–5 seconds.
3. **Acting, Lip-Sync & Story-Matched Visuals (STRICT RULE):**
   - **Silent Acting vs. Dialogue Lip-Sync:** When the **narrator** is speaking, set `speaking: false` on actors so their mouths stay closed and they act with expressions (`wink`, `laugh`, `grit`, `nervous`, `scared`, `crying`), poses (`walk`, `hold-suitcase`, `hold-phone`), `sweat: true`, and `reactionMark` (`"!"`, `"?"`, `"anger"`). Set `speaking: true` + `dialogueText` **ONLY** when a character speaks direct dialogue!
   - **Match Character Wardrobe to Story:** Farmers get `hat: "straw-hat" | "salakot"` and `outfit: "farmer-vest" | "polo"`; sari-sari store marites gets `hairStyle: "bun-hairpin"`, `outfit: "floral"`; doctors/professionals get `outfit: "suit"` or `hat: "nurse-cap"`.
   - **2.5D Realistic Depth:** Use `foregroundGrass: true`, `weather` (`"rain"`, `"sunset"`), and whenever possible generate a custom 3D-lit background image in `public/scenes/` and set `backgroundImage` on the scene for that true 3D-environment + 2D-character look!
   - Use `phoneOverlay`, `fbLiveOverlay`, `signboardOverlay`, `lineGraphOverlay`, and `kineticOverlay` at key story beats.
4. **Voiceover Settings (Free Edge TTS):**
   - Male narrator: `fil-PH-AngeloNeural` (`-6%` for horror, `+0%` for drama, `+4%` for comedy/explainer)
   - Female narrator: `fil-PH-BlessicaNeural`
