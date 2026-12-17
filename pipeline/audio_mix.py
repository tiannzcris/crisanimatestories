"""
FFmpeg Audio Mixer (Voiceover + Auto-Ducking BGM + Loudness Normalization)
Light on CPU/RAM — tuned for Intel Core i5-1235U / 8 GB RAM.
"""
import argparse
import shutil
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def find_ffmpeg() -> str:
    found = shutil.which("ffmpeg")
    if found:
        return found
    winget = Path.home() / "AppData/Local/Microsoft/WinGet/Links/ffmpeg.exe"
    if winget.exists():
        return str(winget)
    raise RuntimeError("FFmpeg not found in PATH.")


def mix_voice_and_bgm(voice_path: Path, bgm_path: Path, out_path: Path, bgm_volume: float = 0.18):
    ffmpeg = find_ffmpeg()
    out_path.parent.mkdir(parents=True, exist_ok=True)
    # Loop BGM, duck under speech using sidechaincompress, normalize final mix to -14 LUFS (YouTube/Reels standard)
    filter_complex = (
        f"[1:a]volume={bgm_volume}[bgm];"
        f"[bgm][0:a]sidechaincompress=threshold=0.03:ratio=6:attack=15:release=250[ducked];"
        f"[0:a][ducked]amix=inputs=2:duration=first:dropout_transition=2,"
        f"loudnorm=I=-14:TP=-1.5:LRA=11[out]"
    )
    subprocess.run(
        [
            ffmpeg,
            "-y",
            "-i",
            str(voice_path),
            "-stream_loop",
            "-1",
            "-i",
            str(bgm_path),
            "-filter_complex",
            filter_complex,
            "-map",
            "[out]",
            "-b:a",
            "192k",
            str(out_path),
        ],
        check=True,
    )
    print(f"Mixed studio audio -> {out_path}")


def main():
    parser = argparse.ArgumentParser(description="Mix voiceover with auto-ducked background music via FFmpeg")
    parser.add_argument("--voice", required=True, help="Voiceover MP3/WAV path")
    parser.add_argument("--bgm", required=True, help="Background music MP3/WAV path")
    parser.add_argument("--out", required=True, help="Output mixed MP3 path")
    parser.add_argument("--bgm-volume", type=float, default=0.18)
    args = parser.parse_args()

    mix_voice_and_bgm(Path(args.voice), Path(args.bgm), Path(args.out), args.bgm_volume)


if __name__ == "__main__":
    main()
