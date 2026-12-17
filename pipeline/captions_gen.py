"""
Word-Level Auto-Captions Generator (0 RAM via Groq Whisper Free API!)
- Uses Groq's free `whisper-large-v3-turbo` API for super-accurate Tagalog, Taglish,
  and English word-level timestamps in ~2 seconds with ZERO laptop RAM usage.
- If GROQ_API_KEY is not configured yet, safely skips without failing (Remotion's
  AutoCaptions component automatically falls back to scene-narration chunking!).
"""
import argparse
import json
import os
from pathlib import Path
import requests
from dotenv import load_dotenv

load_dotenv()
ROOT = Path(__file__).resolve().parent.parent


def transcribe_groq_whisper(audio_path: Path, language: str) -> list[dict]:
    api_key = os.getenv("GROQ_API_KEY", "").strip()
    if not api_key:
        return []

    lang_code = "tl" if language == "pinoy" else "en"
    with audio_path.open("rb") as f:
        resp = requests.post(
            "https://api.groq.com/openai/v1/audio/transcriptions",
            headers={"Authorization": f"Bearer {api_key}"},
            files={"file": (audio_path.name, f, "audio/mpeg")},
            data={
                "model": "whisper-large-v3-turbo",
                "language": lang_code,
                "response_format": "verbose_json",
                "timestamp_granularities[]": "word",
            },
            timeout=90,
        )
    resp.raise_for_status()
    payload = resp.json()
    words = payload.get("words", [])
    return [
        {
            "text": w["word"].strip(),
            "startSec": round(float(w["start"]), 3),
            "endSec": round(float(w["end"]), 3),
        }
        for w in words
        if w.get("word", "").strip()
    ]


def main():
    parser = argparse.ArgumentParser(description="Generate word-level captions via Groq Whisper Free API")
    parser.add_argument("--episode", required=True, help="Episode folder (e.g. content/pinoy/horror/ep01-huling-biyahe)")
    args = parser.parse_args()

    ep_dir = Path(args.episode)
    if not ep_dir.is_absolute():
        ep_dir = ROOT / ep_dir

    ep_json = ep_dir / "episode.json"
    ep = json.loads(ep_json.read_text(encoding="utf-8"))

    audio_rel = ep.get("audioFile")
    if not audio_rel:
        print("No audioFile in episode.json. Run pipeline/voice_gen.py first.")
        return

    audio_path = ROOT / "public" / audio_rel
    if not audio_path.exists():
        print(f"Audio file missing: {audio_path}")
        return

    if not os.getenv("GROQ_API_KEY", "").strip():
        print("GROQ_API_KEY not set in .env -> skipping Whisper API (Remotion auto-captions fallback will be used).")
        return

    words = transcribe_groq_whisper(audio_path, ep.get("language", "pinoy"))
    if words:
        ep["captions"] = words
        ep_json.write_text(json.dumps(ep, indent=2, ensure_ascii=False), encoding="utf-8")
        print(f"Saved {len(words)} word-level captions into {ep_json}")
    else:
        print("Groq Whisper returned no word timestamps; fallback captions will be used.")


if __name__ == "__main__":
    main()
