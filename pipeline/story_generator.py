"""
Story & Episode JSON Generator (Free Multi-Provider AI)
1. Reads the target genre's long-term memory (memory/genres/<genre>.md) to avoid repeating plots.
2. Uses pipeline/llm_router.py (Groq -> Gemini Free -> OpenRouter :free) to draft a complete
   Remotion episode.json with Hook -> Build-up -> Plot Twist -> Payoff!
3. Saves the episode in content/<pinoy|english>/<genre>/<episode-id>/episode.json
4. Registers it automatically in studio/registry.ts!
"""
import argparse
import json
import re
from pathlib import Path
from llm_router import generate_text

ROOT = Path(__file__).resolve().parent.parent

GENRE_MEMORY_MAP = {
    ("pinoy", "pinoy-drama"): "pinoy-drama.md",
    ("pinoy", "horror"): "horror.md",
    ("pinoy", "explainer"): "explainer.md",
    ("pinoy", "comedy"): "comedy.md",
    ("pinoy", "mystery-maps"): "mystery-maps.md",
    ("english", "zack-explainers"): "english-zack.md",
    ("english", "horror"): "horror.md",
    ("english", "mystery-maps"): "mystery-maps.md",
    ("english", "life-stories"): "pinoy-drama.md",
}

DEFAULT_VOICE = {
    "pinoy": ("fil-PH-AngeloNeural", "+0%"),
    "english": ("en-US-AndrewNeural", "+6%"),
}

DEFAULT_BGM = {
    "horror": ("horror-drone", 0.18),
    "pinoy-drama": ("drama-warm", 0.14),
    "life-stories": ("drama-warm", 0.14),
    "comedy": ("comedy-upbeat", 0.14),
    "explainer": ("doc-pulse", 0.13),
    "mystery-maps": ("doc-pulse", 0.14),
    "zack-explainers": ("doc-pulse", 0.14),
}


def slugify(text: str) -> str:
    s = re.sub(r"[^a-zA-Z0-9]+", "-", text.lower()).strip("-")
    return s[:42] or "new-episode"


def register_episode_in_studio(ep_rel_import: str, var_name: str):
    registry_path = ROOT / "studio" / "registry.ts"
    content = registry_path.read_text(encoding="utf-8")
    if ep_rel_import in content:
        return

    import_line = f'import {var_name} from "{ep_rel_import}";\n'
    marker = "export const EPISODE_REGISTRY: EpisodeData[] = ["
    content = content.replace(marker, f"{import_line}\n{marker}")
    content = content.replace(
        "];",
        f"  {var_name} as unknown as EpisodeData,\n];",
    )
    registry_path.write_text(content, encoding="utf-8")


def main():
    parser = argparse.ArgumentParser(description="Generate a structured episode.json using free LLM APIs")
    parser.add_argument("--lang", required=True, choices=["pinoy", "english"])
    parser.add_argument(
        "--genre",
        required=True,
        choices=[
            "pinoy-drama",
            "horror",
            "explainer",
            "comedy",
            "mystery-maps",
            "zack-explainers",
            "life-stories",
        ],
    )
    parser.add_argument("--topic", required=True, help="Story idea, urban legend, or explainer topic")
    parser.add_argument("--ep-id", help="Optional custom episode id (e.g. ep02-balete-drive)")
    parser.add_argument("--scenes", type=int, default=6, help="Number of scenes (default: 6)")
    args = parser.parse_args()

    mem_file = ROOT / "memory" / "genres" / GENRE_MEMORY_MAP.get((args.lang, args.genre), "pinoy-drama.md")
    genre_memory = mem_file.read_text(encoding="utf-8") if mem_file.exists() else ""

    ep_id = args.ep_id or f"ep-{slugify(args.topic)}"
    voice, rate = DEFAULT_VOICE[args.lang]
    default_bgm, default_bgm_vol = DEFAULT_BGM.get(args.genre, ("drama-warm", 0.14))

    system_prompt = (
        "You are an expert viral video scriptwriter and Remotion storyboard director. "
        "Output ONLY valid JSON matching the requested schema. No markdown fences."
    )

    user_prompt = f"""
Create a high-retention {args.scenes}-scene animated story episode JSON for:
- Language: {args.lang.upper()} ({'Natural conversational Tagalog/Taglish' if args.lang == 'pinoy' else 'Crisp punchy Zack D. Films-style English'})
- Genre: {args.genre}
- Topic: {args.topic}
- Episode ID: {ep_id}

GENRE MEMORY & PAST EPISODES (do NOT repeat past plots):
{genre_memory}

STORY, CINEMATOGRAPHY & AUDIO RULES (CRITICAL — MANG USSOP / ALING NENA STANDARD):
1. Scene 1 MUST have an irresistible 0-5 second counter-intuitive curiosity/emotional hook.
2. Follow high-retention structure: Hook -> Escalation / Antagonist or Chismis tension -> Twist + Real-World Insight (when applicable) -> Memorable Emotional or Funny Payoff.
3. Keep each scene's narration concise (1-2 punchy sentences, ~15-28 words).
4. SILENT ACTING vs. DIALOGUE LIP-SYNC:
   - When the NARRATOR is telling the story, set `speaking: false` on ALL actors (they act silently via expressions, poses, walking, sweat, reactionMark!).
   - Set `speaking: true` AND provide exact `dialogueText` (with `dialogueStartRatio` & `dialogueEndRatio`) ONLY on the specific character speaking direct quoted dialogue in that scene!
5. CINEMATOGRAPHY SHOT SYSTEM (NEVER stay frozen on one framing!):
   - Vary film shots every 2-4 seconds using `shot` or intra-scene `shotCuts`:
     - `"wide"` (establishing setting), `"medium"` (two-shot/dialogue), `"closeup"` (reaction shot with `focusActor`), `"extreme-closeup"` (intense twist/shock with `focusActor`), `"low-angle"` (ground/heroic perspective), `"over-shoulder"` (chismis/suspense peek shot with `focusActor`), `"insert"` (detail/prop/clock focus).
   - For scenes >= 4.5s, include 2-3 `shotCuts` (e.g. `[{{"startRatio": 0.0, "shot": "wide"}}, {{"startRatio": 0.5, "shot": "closeup", "focusActor": "char1"}}]`).
6. AUDIO STORYTELLING (50% OF IMPACT!):
   - Always set top-level `"bgmFile": "{default_bgm}"` and `"bgmVolume": {default_bgm_vol}` (valid BGMs: "horror-drone", "drama-warm", "comedy-upbeat", "doc-pulse").
   - Add 1-2 timed micro-SFX cues per scene via `"sfx": [{{"file": "...", "delaySec": 0.3, "volume": 0.4}}]` and optional `"ambientSfx"`.
   - Valid SFX pack names: "rain-loop", "thunder-boom", "clock-tick", "heartbeat", "whoosh", "pop", "ping", "boom-impact", "door-knock", "gasp-sting", "duck-quack".
7. STORY-MATCHED WARDROBE: Match every character's `outfit` ("hoodie"|"farmer-vest"|"polo"|"floral"|"jersey"|"suit"|"apron"|"plain"), `hat` ("none"|"straw-hat"|"salakot"|"cap"|"top-hat"|"nurse-cap"), `hairStyle` ("tuft"|"bun"|"bun-hairpin"|"curly"|"neat"|"bald-beard"|"side-hair"|"long"|"elder"), `hasMustache`, `hasGlasses`, `hasWrinkles` to their role!
8. Valid backgrounds: "rice-field", "rice-field-harvest", "sari-sari-store", "bahay-kubo", "vintage-hall", "clock-3am", "bedroom-candle", "night-street", "bedroom-night", "kitchen-warm", "church-plaza", "studio-cream", "dark-forest", "ocean-map", "black-title". You can also set `weather` ("none"|"rain"|"sunset"|"night-tint"), `lightning: true`, `foregroundGrass: true`, `ducksCount`, and `storeName`.
9. Valid camera: "static", "zoom-in", "zoom-out", "pan-left", "pan-right", "shake".
10. Valid expression: "neutral", "happy", "laugh", "sad", "scared", "shocked", "angry", "crying", "smug", "grit", "nervous", "wink", "ghost".
11. Valid pose: "idle", "walk", "wave", "hold-phone", "hold-candle", "hold-suitcase", "hold-sprayer", "point", "think", "arms-crossed". Optional `sweat: true`, `reactionMark: "!" | "?" | "anger"`.
12. Use phoneOverlay, fbLiveOverlay, signboardOverlay, lineGraphOverlay, cctvOverlay, kineticOverlay, or mapOverlay where visually exciting!

Return JSON with this exact top-level structure:
{{
  "id": "{ep_id}",
  "title": "Short Catchy Title",
  "language": "{args.lang}",
  "genre": "{args.genre}",
  "fps": 30,
  "voice": "{voice}",
  "voiceRate": "{rate}",
  "audioFile": "audio/{ep_id}.mp3",
  "bgmFile": "{default_bgm}",
  "bgmVolume": {default_bgm_vol},
  "characters": {{
    "char1": {{
      "name": "...",
      "skinColor": "#C68B59",
      "hairStyle": "tuft",
      "hairColor": "#1C1410",
      "shirtColor": "#334155",
      "accentColor": "#94A3B8"
    }}
  }},
  "scenes": [
    {{
      "id": "scene-01-hook",
      "durationSec": 4.5,
      "narration": "...",
      "background": "night-street",
      "camera": "static",
      "shotCuts": [
        {{"startRatio": 0.0, "shot": "wide", "drift": "push-in"}},
        {{"startRatio": 0.55, "shot": "closeup", "focusActor": "char1", "drift": "push-in"}}
      ],
      "sfx": [
        {{"file": "whoosh", "delaySec": 0.0, "volume": 0.3}}
      ],
      "actors": [
        {{"characterId": "char1", "position": "center", "expression": "neutral", "pose": "idle", "speaking": false}}
      ]
    }}
  ]
}}
"""

    raw, provider = generate_text(user_prompt, system=system_prompt, json_mode=True)
    # Strip markdown code fences if a provider wrapped JSON
    cleaned = re.sub(r"^```(?:json)?\s*|\s*```$", "", raw.strip(), flags=re.MULTILINE)
    ep_data = json.loads(cleaned)

    ep_dir = ROOT / "content" / args.lang / args.genre / ep_id
    ep_dir.mkdir(parents=True, exist_ok=True)
    ep_file = ep_dir / "episode.json"
    ep_file.write_text(json.dumps(ep_data, indent=2, ensure_ascii=False), encoding="utf-8")

    # Register in studio/registry.ts
    rel_import = f"../content/{args.lang}/{args.genre}/{ep_id}/episode.json"
    var_name = re.sub(r"[^a-zA-Z0-9]", "_", f"{args.lang}_{args.genre}_{ep_id}")
    register_episode_in_studio(rel_import, var_name)

    # Append summary to genre memory
    if mem_file.exists():
        with mem_file.open("a", encoding="utf-8") as f:
            f.write(f"\n- `{ep_id}` — *{ep_data.get('title', ep_id)}* (Topic: {args.topic}, generated via {provider}).\n")

    print(f"Episode generated via [{provider}] -> {ep_file}")
    print(f"Next step: python pipeline/build_episode.py --episode content/{args.lang}/{args.genre}/{ep_id}")


if __name__ == "__main__":
    main()
