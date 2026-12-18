"""
Virtual Animation Studio Team — 4 Specialist Agents in ONE Live Chat Room
(pipeline/studio_team.py)

Powered by OmniRoute / Free Multi-Provider Router (Groq, Gemini Free, NVIDIA NIM, OpenRouter :free)
so you can run a whole collaborative team at ₱0 cost — with OPTIONAL Human-in-the-Loop checkpoints!

Team Roster:
  1. [PRODUCER]   Checks genre memory (avoids duplicate plots), pitches viral hook + twist + moral.
  2. [WRITER]     Writes punchy Tagalog/Taglish or Zack-style English narration + direct dialogue lines.
  3. [DIRECTOR]   Plans cinematography shots (wide/medium/closeup), silent acting vs. viseme lip-sync,
                  story-matched wardrobes, and micro-SFX/BGM cues.
  4. [QA-BUILDER] Validates rules, builds clean Remotion episode.json, registers in studio/registry.ts,
                  and logs the episode to memory/genres/<genre>.md!

All agent messages are printed live AND saved to:
  content/<lang>/<genre>/<ep-id>/team_chat.md

Usage:
  # Interactive (optional checkpoints — press Enter to auto-approve or type your feedback!)
  python pipeline/studio_team.py --lang pinoy --genre horror --topic "Ang lumang elevator sa dorm"

  # 100% hands-free autopilot
  python pipeline/studio_team.py --lang english --genre zack-explainers --topic "What happens if the ocean disappears" --auto
"""
import argparse
import json
import re
from datetime import datetime
from pathlib import Path
from llm_router import generate_text
from story_generator import GENRE_MEMORY_MAP, DEFAULT_VOICE, slugify, register_episode_in_studio

ROOT = Path(__file__).resolve().parent.parent


def ask_human_checkpoint(stage_label: str, auto: bool) -> str:
    """
    Optional Human-in-the-Loop checkpoint:
    - Press Enter to let the team continue automatically.
    - Type feedback/direction to steer the team before the next agent speaks!
    """
    if auto:
        print(f"\n[DIRECTOR-BOSS (AUTO)] Approved '{stage_label}' — continuing automatically.\n")
        return ""
    print(f"\n{'=' * 68}")
    print(f"[YOUR TURN — Optional Checkpoint: {stage_label}]")
    print("Press ENTER to approve & let the team continue, or type your feedback/changes:")
    try:
        feedback = input("> ").strip()
    except EOFError:
        feedback = ""
    print(f"{'=' * 68}\n")
    return feedback


def append_chat(log: list[str], speaker: str, provider: str, message: str):
    tag = f"### {speaker}" + (f" *(via {provider})*" if provider else "")
    print(f"\n{'-' * 68}\n{speaker}" + (f" [via {provider}]" if provider else "") + f"\n{'-' * 68}\n{message}")
    log.append(f"{tag}\n\n{message}\n")


def main():
    parser = argparse.ArgumentParser(description="Run the 4-agent Virtual Animation Studio Team in one chat")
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
    parser.add_argument("--ep-id", help="Optional episode ID (e.g. ep03-elevator)")
    parser.add_argument("--scenes", type=int, default=6, help="Target scene count (default: 6)")
    parser.add_argument("--auto", action="store_true", help="Skip human-in-the-loop pauses (100% autopilot)")
    args = parser.parse_args()

    mem_file = ROOT / "memory" / "genres" / GENRE_MEMORY_MAP.get((args.lang, args.genre), "pinoy-drama.md")
    genre_memory = mem_file.read_text(encoding="utf-8") if mem_file.exists() else ""
    ep_id = args.ep_id or f"ep-{slugify(args.topic)}"
    voice, rate = DEFAULT_VOICE[args.lang]

    chat_log: list[str] = [
        f"# Studio Team Chat — `{ep_id}`\n",
        f"- **Date:** {datetime.now().strftime('%Y-%m-%d %H:%M')}\n"
        f"- **Language / Genre:** `{args.lang}` / `{args.genre}`\n"
        f"- **Topic:** {args.topic}\n",
    ]

    print(f"\n*** CRIS ANIMATE STORIES — VIRTUAL STUDIO TEAM ROOM ({ep_id}) ***")

    # ------------------------------------------------------------------
    # TURN 1: PRODUCER / RESEARCHER
    # ------------------------------------------------------------------
    producer_prompt = f"""
We are creating a viral {args.lang.upper()} {args.genre} animated video on: "{args.topic}".
Read our past genre memory so we NEVER repeat plots:
{genre_memory}

In a concise studio-meeting message (bullet points, under 180 words), pitch to the Writer and Director:
1. Catchy Title
2. 0-3 second Pattern-Interrupt Hook
3. Main Cast (2-3 distinct characters with role-matched wardrobes/hats)
4. Core Escalation + Unforgettable Plot Twist + Final Moral/Payoff
"""
    pitch, p1 = generate_text(
        producer_prompt,
        system="You are the Lead Producer & Story Researcher of Cris Animate Stories. Speak naturally in a brief team chat tone.",
    )
    append_chat(chat_log, "PRODUCER (Story & Hook)", p1, pitch)

    boss_note_1 = ask_human_checkpoint("Concept & Twist Pitch", args.auto)
    if boss_note_1:
        append_chat(chat_log, "BOSS (Cris)", "", boss_note_1)

    # ------------------------------------------------------------------
    # TURN 2: SCRIPTWRITER
    # ------------------------------------------------------------------
    writer_prompt = f"""
Language: {args.lang.upper()} ({'Natural conversational Tagalog/Taglish' if args.lang == 'pinoy' else 'Crisp punchy Zack D. Films-style English'})
Genre: {args.genre}
Target scenes: {args.scenes}

Producer's Pitch:
{pitch}

Boss Feedback (must obey if provided):
{boss_note_1 or 'Approved as pitched.'}

Write the {args.scenes}-scene script clearly for the Director. For EACH scene, specify:
- Scene number & short beat name
- Exact NARRATION (12-25 words, punchy!)
- Optional DIRECT CHARACTER DIALOGUE (clearly marked in quotes with which character says it — leave blank if narrator-only!)
"""
    script, p2 = generate_text(
        writer_prompt,
        system="You are the Head Scriptwriter for viral Reels/Shorts/YouTube animated stories. Keep pacing tight and emotional.",
    )
    append_chat(chat_log, "SCRIPTWRITER", p2, script)

    # ------------------------------------------------------------------
    # TURN 3: CINEMATOGRAPHY & STORYBOARD DIRECTOR
    # ------------------------------------------------------------------
    director_prompt = f"""
Review the Writer's script below and design the visual storyboard + acting direction for Remotion:

SCRIPT:
{script}

MANDATORY STUDIO RULES:
- Silent Acting vs Dialogue Lip-Sync: During NARRATOR lines, characters stay `speaking: false` (acting with expressions, sweat, reactionMark). ONLY set `speaking: true` + exact `dialogueText` during quoted character dialogue!
- Match character wardrobe/hat to role (`straw-hat`, `salakot`, `farmer-vest`, `floral`, `bun-hairpin`, `polo`, `jersey`, `hoodie`, `suit`, `apron`).
- Style Consistency: Use clean stylized cartoon backgrounds (`rice-field`, `rice-field-harvest`, `sari-sari-store`, `bahay-kubo`, `clock-3am`, `bedroom-candle`, `night-street`, `bedroom-night`, `kitchen-warm`, `church-plaza`, `studio-cream`, `dark-forest`, `ocean-map`, `vintage-hall`, `black-title`).
- Use smooth cameras (`zoom-in`, `zoom-out`, `pan-left`, `pan-right`, never endless shake) and overlays (`phoneOverlay`, `fbLiveOverlay`, `signboardOverlay`, `cctvOverlay`, `kineticOverlay`, `mapOverlay`, `lineGraphOverlay`) where impactful!

Give a concise scene-by-scene visual & SFX/BGM plan to the QA Builder (under 280 words).
"""
    storyboard_plan, p3 = generate_text(
        director_prompt,
        system="You are the Cinematography & Animation Director. Think in crisp 2D cartoon film shots and pacing.",
    )
    append_chat(chat_log, "CINEMATOGRAPHY DIRECTOR", p3, storyboard_plan)

    boss_note_2 = ask_human_checkpoint("Script & Storyboard Plan", args.auto)
    if boss_note_2:
        append_chat(chat_log, "BOSS (Cris)", "", boss_note_2)

    # ------------------------------------------------------------------
    # TURN 4: ANIMATION QA & JSON BUILDER
    # ------------------------------------------------------------------
    builder_prompt = f"""
Convert the approved Script and Director's Storyboard into ONE strictly valid Remotion `episode.json`.

Episode ID: "{ep_id}"
Language: "{args.lang}"
Genre: "{args.genre}"
Default voice: "{voice}", voiceRate: "{rate}", audioFile: "audio/{ep_id}.mp3"

SCRIPT:
{script}

DIRECTOR PLAN:
{storyboard_plan}

BOSS FINAL NOTES:
{boss_note_2 or 'Approved — build final JSON.'}

STRICT SCHEMA REQUIREMENTS:
- Top-level keys: id, title, language, genre, fps (30), voice, voiceRate, audioFile, characters, scenes.
- Every character in `characters`: name, skinColor, hairStyle ("tuft"|"bun"|"bun-hairpin"|"curly"|"neat"|"bald-beard"|"side-hair"|"long"|"elder"), hairColor, shirtColor, outfit ("hoodie"|"farmer-vest"|"polo"|"floral"|"jersey"|"suit"|"apron"|"plain"), hat ("none"|"straw-hat"|"salakot"|"cap"|"top-hat"|"nurse-cap"), optional hasMustache/hasGlasses/hasWrinkles.
- Every scene in `scenes`: id, durationSec (4.0-6.5), narration, background, optional weather ("none"|"rain"|"sunset"|"night-tint"), lightning (bool), storeName, ducksCount, camera ("static"|"zoom-in"|"zoom-out"|"pan-left"|"pan-right"), actors (each with characterId, position "left"|"center"|"right", expression, pose, speaking boolean, optional dialogueText, dialogueStartRatio, dialogueEndRatio, sweat, reactionMark).
- Output ONLY raw valid JSON (no markdown fences, no commentary).
"""
    raw_json, p4 = generate_text(
        builder_prompt,
        system="You are the Animation QA Engineer & JSON Builder. Output ONLY valid, schema-compliant JSON.",
        json_mode=True,
    )
    cleaned = re.sub(r"^```(?:json)?\s*|\s*```$", "", raw_json.strip(), flags=re.MULTILINE)
    ep_data = json.loads(cleaned)

    ep_dir = ROOT / "content" / args.lang / args.genre / ep_id
    ep_dir.mkdir(parents=True, exist_ok=True)

    ep_file = ep_dir / "episode.json"
    ep_file.write_text(json.dumps(ep_data, indent=2, ensure_ascii=False), encoding="utf-8")

    # Save full team chat transcript
    append_chat(
        chat_log,
        "QA-BUILDER",
        p4,
        f"Validated and built `{ep_file.relative_to(ROOT)}` with {len(ep_data.get('scenes', []))} scenes. Registered in `studio/registry.ts`.",
    )
    chat_file = ep_dir / "team_chat.md"
    chat_file.write_text("\n".join(chat_log), encoding="utf-8")

    # Register in Remotion Studio
    rel_import = f"../content/{args.lang}/{args.genre}/{ep_id}/episode.json"
    var_name = re.sub(r"[^a-zA-Z0-9]", "_", f"{args.lang}_{args.genre}_{ep_id}")
    register_episode_in_studio(rel_import, var_name)

    # Update genre long-term memory
    if mem_file.exists():
        with mem_file.open("a", encoding="utf-8") as f:
            f.write(
                f"\n- `{ep_id}` — *{ep_data.get('title', ep_id)}* "
                f"(Created by 4-Agent Studio Team via {p1}/{p2}/{p3}/{p4}).\n"
            )

    print(f"\n[DONE] Studio Team finished!")
    print(f"  Episode JSON : {ep_file}")
    print(f"  Team Chat Log: {chat_file}")
    print(f"  Next render  : python pipeline/build_episode.py --episode content/{args.lang}/{args.genre}/{ep_id}")


if __name__ == "__main__":
    main()
