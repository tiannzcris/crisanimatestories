"""
Cris Animate Stories — One-Command Fresh-Clone Studio Setup (`python setup.py`)
Safe to re-run anytime (never overwrites existing .env or existing voice models!).

What this script sets up automatically after `git clone`:
  1. Verifies Python, Node.js, npm, and FFmpeg/FFprobe.
  2. Creates `.env` from `.env.example` if missing.
  3. Creates required ignored workspace folders (output, tmp, voice-samples/*, public/audio/*).
  4. Installs Node.js dependencies (`npm install`) if needed.
  5. Installs Python dependencies (`pip install -r pipeline/requirements.txt`).
  6. Generates all 15 copyright-free SFX & BGM assets (`pipeline/generate_sound_pack.py`).
  7. Prints a clean readiness checklist (.env keys + RVC voice model restore status).

Flags:
  --force       Re-run npm install and regenerate all 15 SFX/BGM audio assets.
  --skip-npm    Skip `npm install`.
  --skip-pip    Skip `pip install`.
"""
import argparse
import os
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def find_bin(name: str) -> str | None:
    for candidate in (name, f"{name}.cmd", f"{name}.exe"):
        found = shutil.which(candidate)
        if found:
            return found
    if name in ("ffmpeg", "ffprobe"):
        winget = Path.home() / "AppData/Local/Microsoft/WinGet/Links" / f"{name}.exe"
        if winget.exists():
            return str(winget)
    if name in ("node", "npm", "npx"):
        for ext in (".cmd", ".exe"):
            cand = Path("C:/Program Files/nodejs") / f"{name}{ext}"
            if cand.exists():
                return str(cand)
    return None


def run_cmd(cmd: list[str], label: str):
    print(f"\n>>> {label}")
    print(f"    {' '.join(cmd)}")
    subprocess.run(cmd, cwd=str(ROOT), check=True)


def check_env_keys(env_path: Path) -> dict[str, bool]:
    status = {"GROQ_API_KEY": False, "GEMINI_API_KEY": False, "OPENROUTER_API_KEY": False}
    if not env_path.exists():
        return status
    for line in env_path.read_text(encoding="utf-8").splitlines():
        s = line.strip()
        if not s or s.startswith("#") or "=" not in s:
            continue
        k, v = s.split("=", 1)
        k = k.strip()
        if k in status:
            status[k] = bool(v.strip())
    return status


def main():
    parser = argparse.ArgumentParser(description="One-command setup for Cris Animate Stories")
    parser.add_argument("--force", action="store_true", help="Force reinstall npm deps & regenerate SFX/BGM pack")
    parser.add_argument("--skip-npm", action="store_true", help="Skip npm install")
    parser.add_argument("--skip-pip", action="store_true", help="Skip pip install")
    args = parser.parse_args()

    print("=" * 68)
    print("  CRIS ANIMATE STORIES — ONE-COMMAND STUDIO SETUP")
    print("=" * 68)

    # 1. Check required binaries
    node_bin = find_bin("node")
    npm_bin = find_bin("npm")
    ffmpeg_bin = find_bin("ffmpeg")
    ffprobe_bin = find_bin("ffprobe")

    print("\n[1/6] Checking system tools...")
    print(f"  Python : {sys.executable} ({sys.version.split()[0]})")
    print(f"  Node   : {node_bin or 'MISSING -> install Node.js LTS from https://nodejs.org'}")
    print(f"  npm    : {npm_bin or 'MISSING'}")
    print(f"  FFmpeg : {ffmpeg_bin or 'MISSING -> run: winget install Gyan.FFmpeg'}")
    print(f"  FFprobe: {ffprobe_bin or 'MISSING -> run: winget install Gyan.FFmpeg'}")

    # 2. Ensure .env exists (never overwrite!)
    print("\n[2/6] Checking .env file...")
    env_file = ROOT / ".env"
    env_example = ROOT / ".env.example"
    if env_file.exists():
        print("  [OK] .env already exists (kept untouched).")
    elif env_example.exists():
        shutil.copy2(env_example, env_file)
        print("  [CREATED] .env created from .env.example — paste your free API keys inside!")
    else:
        print("  [WARN] .env.example not found.")

    # 3. Create required ignored local folders
    print("\n[3/6] Creating local workspace folders...")
    folders = [
        "output",
        "tmp",
        "references",
        "public/audio/sfx",
        "public/audio/bgm",
        "voice-samples/raw_voice",
        "voice-samples/clean",
        "voice-samples/model",
    ]
    for rel in folders:
        (ROOT / rel).mkdir(parents=True, exist_ok=True)
    print(f"  [OK] Verified {len(folders)} local folders.")

    # 4. Install Node.js packages (Remotion Studio)
    print("\n[4/6] Checking Node.js dependencies...")
    node_modules = ROOT / "node_modules"
    if args.skip_npm:
        print("  [SKIP] --skip-npm passed.")
    elif not npm_bin:
        print("  [WARN] npm not found — install Node.js LTS first, then re-run `python setup.py`.")
    elif node_modules.exists() and not args.force:
        print("  [OK] node_modules/ already installed (use --force to reinstall).")
    else:
        run_cmd([npm_bin, "install"], "Installing Remotion & React dependencies")

    # 5. Install Python pipeline packages
    print("\n[5/6] Checking Python pipeline packages...")
    req_file = ROOT / "pipeline" / "requirements.txt"
    if args.skip_pip:
        print("  [SKIP] --skip-pip passed.")
    elif req_file.exists():
        run_cmd(
            [sys.executable, "-m", "pip", "install", "-q", "-r", str(req_file)],
            "Installing Python packages (edge-tts, yt-dlp, requests, python-dotenv)",
        )
        print("  [OK] Python pipeline packages installed.")

    # 6. Generate 15 copyright-free SFX & BGM assets
    print("\n[6/6] Checking copyright-free SFX & BGM pack (15 assets)...")
    expected_sfx = [
        "rain-loop.mp3", "thunder-boom.mp3", "clock-tick.mp3", "heartbeat.mp3",
        "whoosh.mp3", "pop.mp3", "ping.mp3", "boom-impact.mp3",
        "door-knock.mp3", "gasp-sting.mp3", "duck-quack.mp3",
    ]
    expected_bgm = [
        "horror-drone.mp3", "drama-warm.mp3", "comedy-upbeat.mp3", "doc-pulse.mp3",
    ]
    missing_audio = [
        f for f in expected_sfx if not (ROOT / "public/audio/sfx" / f).exists()
    ] + [
        f for f in expected_bgm if not (ROOT / "public/audio/bgm" / f).exists()
    ]

    if not missing_audio and not args.force:
        print("  [OK] All 15 SFX & BGM MP3 assets already exist in public/audio/.")
    elif not ffmpeg_bin:
        print("  [WARN] FFmpeg is required to generate SFX/BGM. Install via `winget install Gyan.FFmpeg` and re-run `python setup.py`.")
    else:
        run_cmd(
            [sys.executable, str(ROOT / "pipeline/generate_sound_pack.py")],
            "Generating 15 copyright-free SFX & BGM MP3 files",
        )

    # Final Readiness Report
    keys = check_env_keys(env_file)
    model_dir = ROOT / "voice-samples" / "model"
    pth_files = list(model_dir.glob("*.pth"))
    idx_files = list(model_dir.glob("*.index"))

    print("\n" + "=" * 68)
    print("  STUDIO READINESS SUMMARY")
    print("=" * 68)
    print(f"  GROQ_API_KEY       : {'SET' if keys['GROQ_API_KEY'] else 'EMPTY -> paste free key in .env (https://console.groq.com/keys)'}")
    print(f"  GEMINI_API_KEY     : {'SET' if keys['GEMINI_API_KEY'] else 'EMPTY -> paste free key in .env (https://aistudio.google.com/apikey)'}")
    print(f"  OPENROUTER_API_KEY : {'SET' if keys['OPENROUTER_API_KEY'] else 'Optional (fallback)'}")
    if pth_files and idx_files:
        print(f"  RVC Voice Model    : FOUND ({pth_files[0].name} + {idx_files[0].name})")
    else:
        print("  RVC Voice Model    : Not in voice-samples/model/ yet (optional: copy your backed-up .pth & .index from Google Drive)")

    print("\nNext commands:")
    print("  1) Preview in browser : npm run studio")
    print("  2) Generate new story : python pipeline/story_generator.py --lang pinoy --genre horror --topic \"...\"")
    print("  3) Build & render MP4 : python pipeline/build_episode.py --episode content/pinoy/horror/ep02-suki-sa-tindahan --format 9x16")
    print("=" * 68)


if __name__ == "__main__":
    main()
