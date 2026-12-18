"""Independent MP4 stream and audio-mix rubric verifier for ep02-suki-sa-tindahan."""

from __future__ import annotations

import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "output" / "pinoy" / "horror" / "ep02-suki-sa-tindahan"

EXPECTED_RENDERS = {
    "9x16": {
        "path": OUT_DIR / "ep02-suki-sa-tindahan-9x16.mp4",
        "width": 1080,
        "height": 1920,
    },
    "16x9": {
        "path": OUT_DIR / "ep02-suki-sa-tindahan-16x9.mp4",
        "width": 1920,
        "height": 1080,
    },
}


def find_tool(name: str) -> str:
    found = shutil.which(name)
    if found:
        return found
    winget = Path.home() / "AppData/Local/Microsoft/WinGet/Links" / f"{name}.exe"
    if winget.exists():
        return str(winget)
    raise RuntimeError(f"{name} not found on PATH")


def ffprobe_json(path: Path) -> dict:
    ffprobe = find_tool("ffprobe")
    res = subprocess.run(
        [
            ffprobe,
            "-v",
            "error",
            "-show_streams",
            "-show_format",
            "-of",
            "json",
            str(path),
        ],
        capture_output=True,
        text=True,
        check=True,
    )
    return json.loads(res.stdout)


def volumedetect(
    path: Path, start_sec: float | None = None, duration_sec: float | None = None
) -> dict[str, float]:
    ffmpeg = find_tool("ffmpeg")
    cmd = [ffmpeg, "-hide_banner", "-nostats"]
    if start_sec is not None:
        cmd += ["-ss", f"{start_sec:.3f}"]
    if duration_sec is not None:
        cmd += ["-t", f"{duration_sec:.3f}"]
    cmd += ["-i", str(path), "-vn", "-af", "volumedetect", "-f", "null", "-"]
    res = subprocess.run(cmd, capture_output=True, text=True, check=True)
    stderr = res.stderr
    mean_m = re.search(r"mean_volume:\s*([-\d.]+)\s*dB", stderr)
    max_m = re.search(r"max_volume:\s*([-\d.]+)\s*dB", stderr)
    if not mean_m or not max_m:
        raise AssertionError(f"volumedetect output missing metrics for {path}:\n{stderr}")
    return {
        "mean_volume": float(mean_m.group(1)),
        "max_volume": float(max_m.group(1)),
    }


def verify_render(label: str) -> dict:
    spec = EXPECTED_RENDERS[label]
    mp4: Path = spec["path"]
    if not mp4.exists() or mp4.stat().st_size == 0:
        raise AssertionError(f"Missing or empty render: {mp4}")

    probe = ffprobe_json(mp4)
    streams = probe.get("streams", [])
    v_streams = [s for s in streams if s.get("codec_type") == "video"]
    a_streams = [s for s in streams if s.get("codec_type") == "audio"]
    if not v_streams:
        raise AssertionError(f"{mp4.name}: missing video stream")
    if not a_streams:
        raise AssertionError(f"{mp4.name}: missing audio stream")

    vs = v_streams[0]
    aus = a_streams[0]
    if vs.get("codec_name") != "h264":
        raise AssertionError(f"{mp4.name}: expected h264 video, got {vs.get('codec_name')}")
    if (vs.get("width"), vs.get("height")) != (spec["width"], spec["height"]):
        raise AssertionError(
            f"{mp4.name}: expected {spec['width']}x{spec['height']}, got {vs.get('width')}x{vs.get('height')}"
        )
    if vs.get("r_frame_rate") != "30/1":
        raise AssertionError(f"{mp4.name}: expected 30/1 fps, got {vs.get('r_frame_rate')}")

    duration = float(probe["format"]["duration"])
    if abs(duration - 30.20) > 0.15:
        raise AssertionError(f"{mp4.name}: expected ~30.20s duration, got {duration:.3f}s")

    if aus.get("codec_name") != "aac":
        raise AssertionError(f"{mp4.name}: expected aac audio, got {aus.get('codec_name')}")
    if int(aus.get("channels", 0)) != 2 or int(aus.get("sample_rate", 0)) != 48000:
        raise AssertionError(
            f"{mp4.name}: expected 48kHz stereo audio, got {aus.get('channels')}ch @ {aus.get('sample_rate')}Hz"
        )

    full_vol = volumedetect(mp4)
    if full_vol["max_volume"] >= 0.0:
        raise AssertionError(f"{mp4.name}: full mix clips (>= 0 dB): {full_vol}")
    if not (-30.0 <= full_vol["mean_volume"] <= -8.0):
        raise AssertionError(f"{mp4.name}: unexpected full mean_volume: {full_vol}")

    whoosh_win = volumedetect(mp4, start_sec=24.4, duration_sec=0.7)
    if whoosh_win["max_volume"] >= 0.0 or whoosh_win["mean_volume"] <= -45.0:
        raise AssertionError(f"{mp4.name}: Scene 4 whoosh window failed: {whoosh_win}")

    s1_peak = volumedetect(mp4, start_sec=0.4, duration_sec=3.1)
    if s1_peak["max_volume"] >= 0.0 or s1_peak["mean_volume"] <= -35.0:
        raise AssertionError(f"{mp4.name}: Scene 1 peak window failed: {s1_peak}")

    s3_peak = volumedetect(mp4, start_sec=15.5, duration_sec=3.5)
    if s3_peak["max_volume"] >= 0.0 or s3_peak["mean_volume"] <= -35.0:
        raise AssertionError(f"{mp4.name}: Scene 3 peak window failed: {s3_peak}")

    return {
        "file": str(mp4.relative_to(ROOT)),
        "size_bytes": mp4.stat().st_size,
        "duration_sec": duration,
        "resolution": f"{vs['width']}x{vs['height']}",
        "fps": vs["r_frame_rate"],
        "full_vol": full_vol,
        "whoosh_win": whoosh_win,
        "s1_peak": s1_peak,
        "s3_peak": s3_peak,
    }


def main() -> int:
    results = {}
    for label in ("9x16", "16x9"):
        results[label] = verify_render(label)
    print(json.dumps(results, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
