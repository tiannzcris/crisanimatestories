"""
One-Command Episode Builder:
  1. Generates voiceover via edge-tts (or installs your custom/RVC voice file) & syncs scene durations.
  2. Generates word-level captions via Groq Whisper Free API (if GROQ_API_KEY is set).
  3. Optionally mixes BGM with FFmpeg auto-ducking.
  4. Renders BOTH 9:16 (Reels/TikTok/Shorts) and 16:9 (YouTube) MP4s via Remotion
     using low-RAM settings (--concurrency=2).
"""
import argparse
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def find_npx() -> str:
    found = shutil.which("npx") or shutil.which("npx.cmd")
    if found:
        return found
    candidate = Path("C:/Program Files/nodejs/npx.cmd")
    if candidate.exists():
        return str(candidate)
    raise RuntimeError("npx not found. Restart terminal after installing Node.js.")


def run_step(cmd: list[str], cwd: Path = ROOT):
    print(f"\n>>> Running: {' '.join(cmd)}")
    env = os.environ.copy()
    nodejs_dir = "C:\\Program Files\\nodejs"
    if nodejs_dir not in env.get("PATH", ""):
        env["PATH"] = nodejs_dir + os.pathsep + env.get("PATH", "")
    subprocess.run(cmd, cwd=str(cwd), env=env, check=True)


def main():
    parser = argparse.ArgumentParser(description="Build & render an episode (16:9 YouTube + 9:16 Reels/Shorts)")
    parser.add_argument("--episode", required=True, help="Episode path (e.g. content/pinoy/horror/ep01-huling-biyahe)")
    parser.add_argument("--format", default="both", choices=["both", "9x16", "16x9"], help="Target aspect ratio(s)")
    parser.add_argument("--custom-audio", help="Optional custom voiceover or RVC-cloned audio path")
    parser.add_argument("--tts", default="auto", choices=["auto", "gemini", "edge"], help="TTS engine (default: auto -> Gemini 2.5 Flash TTS with Edge fallback)")
    parser.add_argument("--gemini-voice", help="Optional Gemini TTS voice name (Charon, Orus, Puck, etc.)")
    parser.add_argument("--skip-voice", action="store_true", help="Skip voiceover generation")
    parser.add_argument("--skip-captions", action="store_true", help="Skip Whisper caption generation")
    parser.add_argument("--concurrency", type=int, default=2, help="Remotion render concurrency (keep 2 for 8GB RAM)")
    args = parser.parse_args()

    ep_dir = Path(args.episode)
    if not ep_dir.is_absolute():
        ep_dir = ROOT / ep_dir

    ep_json_path = ep_dir / "episode.json"
    if not ep_json_path.exists():
        raise FileNotFoundError(f"episode.json not found in {ep_dir}")

    ep = json.loads(ep_json_path.read_text(encoding="utf-8"))
    ep_id = ep["id"]
    lang = ep["language"]
    genre = ep["genre"]
    safe_id = "".join(c if c.isalnum() or c == "-" else "-" for c in ep_id)

    # 1. Voiceover generation & scene duration sync
    if not args.skip_voice:
        v_cmd = [sys.executable, str(ROOT / "pipeline/voice_gen.py"), "--episode", str(ep_dir), "--tts", args.tts]
        if args.custom_audio:
            v_cmd += ["--custom-audio", args.custom_audio]
        if args.gemini_voice:
            v_cmd += ["--gemini-voice", args.gemini_voice]
        run_step(v_cmd)

    # 2. Captions via Groq Whisper Free API (auto-skips gracefully if no API key yet)
    if not args.skip_captions:
        c_cmd = [sys.executable, str(ROOT / "pipeline/captions_gen.py"), "--episode", str(ep_dir)]
        run_step(c_cmd)

    # 3. Render with Remotion (low-RAM concurrency=2)
    npx = find_npx()
    out_dir = ROOT / "output" / lang / genre / ep_id
    out_dir.mkdir(parents=True, exist_ok=True)

    formats = ["9x16", "16x9"] if args.format == "both" else [args.format]
    for fmt in formats:
        comp_id = f"{safe_id}-{fmt}"
        out_mp4 = out_dir / f"{ep_id}-{fmt}.mp4"
        r_cmd = [
            npx,
            "remotion",
            "render",
            "studio/index.ts",
            comp_id,
            str(out_mp4),
            f"--concurrency={args.concurrency}",
        ]
        run_step(r_cmd)
        print(f"\n[DONE] Rendered {fmt} -> {out_mp4}")


if __name__ == "__main__":
    main()
