"""
100% Copyright-Free Procedural SFX & BGM Generator (pipeline/generate_sound_pack.py)
Generates clean studio-grade WAV -> MP3 sound effects and genre background music
using pure Python + FFmpeg (zero external downloads, zero copyright claims!).

Output folders:
  - public/audio/sfx/  (rain-loop, thunder-boom, clock-tick, heartbeat, whoosh, pop, boom-impact, ping, door-knock, gasp-sting, duck-quack)
  - public/audio/bgm/  (horror-drone, drama-warm, comedy-upbeat, doc-pulse)
"""
import math
import random
import shutil
import struct
import subprocess
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SAMPLE_RATE = 44100


def find_ffmpeg() -> str:
    found = shutil.which("ffmpeg")
    if found:
        return found
    winget = Path.home() / "AppData/Local/Microsoft/WinGet/Links/ffmpeg.exe"
    if winget.exists():
        return str(winget)
    raise RuntimeError("FFmpeg not found.")


def save_wav_as_mp3(
    samples: list[float],
    out_mp3: Path,
    af_filter: str | None = None,
    loop_duration: float | None = None,
    loop_fade: float = 0.05,
):
    out_mp3.parent.mkdir(parents=True, exist_ok=True)
    tmp_wav = out_mp3.with_suffix(".tmp.wav")

    peak = max((abs(s) for s in samples), default=1.0)
    norm = 0.88 / peak if peak > 0.001 else 1.0

    with wave.open(str(tmp_wav), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        frames = bytearray()
        for s in samples:
            val = max(-1.0, min(1.0, s * norm))
            frames.extend(struct.pack("<h", int(val * 32767)))
        wf.writeframes(bytes(frames))

    ffmpeg = find_ffmpeg()
    filters: list[str] = []
    if af_filter:
        filters.append(af_filter)
    if loop_duration is not None:
        fade_out_start = max(0.0, loop_duration - loop_fade)
        filters.append(
            f"atrim=0:{loop_duration:.4f},asetpts=PTS-STARTPTS,"
            f"afade=t=in:st=0:d={loop_fade:.4f},"
            f"afade=t=out:st={fade_out_start:.4f}:d={loop_fade:.4f}"
        )

    cmd = [ffmpeg, "-y", "-i", str(tmp_wav)]
    if filters:
        cmd += ["-af", ",".join(filters)]
    if loop_duration is not None:
        cmd += ["-t", f"{loop_duration:.4f}"]
    cmd += ["-b:a", "160k", str(out_mp3)]
    subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)
    tmp_wav.unlink(missing_ok=True)
    print(f"  [OK] {out_mp3.relative_to(ROOT)}")


def gen_rain_loop(duration: float = 8.0) -> list[float]:
    random.seed(42)
    n = int(SAMPLE_RATE * duration)
    out = []
    # Smooth pink-ish filtered noise for realistic steady rainfall
    b0 = b1 = b2 = 0.0
    for i in range(n):
        white = random.uniform(-1.0, 1.0)
        b0 = 0.997 * b0 + white * 0.029
        b1 = 0.985 * b1 + white * 0.032
        b2 = 0.950 * b2 + white * 0.048
        s = (b0 + b1 + b2 + white * 0.08) * 0.6
        # Gentle crossfade ends for seamless looping
        fade = 1.0
        if i < 4000:
            fade = i / 4000.0
        elif i > n - 4000:
            fade = (n - i) / 4000.0
        out.append(s * fade)
    return out


def gen_thunder_boom(duration: float = 3.2) -> list[float]:
    random.seed(99)
    n = int(SAMPLE_RATE * duration)
    out = []
    lp = 0.0
    for i in range(n):
        t = i / SAMPLE_RATE
        white = random.uniform(-1.0, 1.0)
        # Sharp initial crack followed by deep rolling rumble
        crack = math.exp(-t * 14.0) * white * 1.4
        lp = 0.985 * lp + 0.015 * white
        rumble_env = math.exp(-t * 1.15) * (0.65 + 0.35 * math.sin(t * 7.5))
        sub = math.sin(2 * math.pi * (55 - t * 8) * t) * math.exp(-t * 2.2) * 0.7
        out.append(crack + lp * rumble_env * 4.5 + sub)
    return out


def gen_clock_tick(duration: float = 4.0) -> list[float]:
    n = int(SAMPLE_RATE * duration)
    out = [0.0] * n
    for beat in range(int(duration)):
        # Offset by +0.06s so Beat 0 clears the 0.04s loop-seam fade-in while keeping exact 1.0s spacing
        start = int((beat + 0.06) * SAMPLE_RATE)
        freq = 1650 if beat % 2 == 0 else 1280
        for j in range(int(SAMPLE_RATE * 0.07)):
            if start + j < n:
                t = j / SAMPLE_RATE
                env = math.exp(-t * 95.0)
                out[start + j] += (
                    math.sin(2 * math.pi * freq * t) * 0.7
                    + math.sin(2 * math.pi * freq * 2.1 * t) * 0.3
                ) * env
    return out


def gen_heartbeat(duration: float = 2.4) -> list[float]:
    n = int(SAMPLE_RATE * duration)
    out = [0.0] * n
    beats = [0.05, 0.32, 1.25, 1.52]
    for b_idx, bt in enumerate(beats):
        start = int(bt * SAMPLE_RATE)
        amp = 1.0 if b_idx % 2 == 0 else 0.72
        for j in range(int(SAMPLE_RATE * 0.22)):
            if start + j < n:
                t = j / SAMPLE_RATE
                f = 62.0 - t * 140.0
                env = math.sin(min(1.0, t / 0.03) * math.pi * 0.5) * math.exp(-t * 18.0)
                out[start + j] += math.sin(2 * math.pi * max(28.0, f) * t) * env * amp
    return out


def gen_whoosh(duration: float = 0.55) -> list[float]:
    random.seed(7)
    n = int(SAMPLE_RATE * duration)
    out = []
    lp = 0.0
    for i in range(n):
        t = i / SAMPLE_RATE
        p = t / duration
        env = math.sin(p * math.pi) ** 1.6
        cutoff = 0.04 + 0.32 * math.sin(p * math.pi)
        lp = (1.0 - cutoff) * lp + cutoff * random.uniform(-1.0, 1.0)
        out.append(lp * env)
    return out


def gen_pop(duration: float = 0.16) -> list[float]:
    n = int(SAMPLE_RATE * duration)
    out = []
    for i in range(n):
        t = i / SAMPLE_RATE
        freq = 320.0 + t * 2400.0
        env = math.exp(-t * 32.0)
        out.append(math.sin(2 * math.pi * freq * t) * env)
    return out


def gen_ping(duration: float = 0.45) -> list[float]:
    n = int(SAMPLE_RATE * duration)
    out = []
    for i in range(n):
        t = i / SAMPLE_RATE
        env = math.exp(-t * 9.0)
        s = math.sin(2 * math.pi * 1046.5 * t) * 0.6 + math.sin(2 * math.pi * 1568.0 * t) * 0.4
        out.append(s * env)
    return out


def gen_boom_impact(duration: float = 2.0) -> list[float]:
    n = int(SAMPLE_RATE * duration)
    out = []
    phase = 0.0
    for i in range(n):
        t = i / SAMPLE_RATE
        freq = 110.0 * math.exp(-t * 2.4) + 32.0
        phase += 2 * math.pi * freq / SAMPLE_RATE
        env = math.exp(-t * 1.9)
        s = math.sin(phase) + 0.35 * math.sin(phase * 2.0) * math.exp(-t * 6.0)
        out.append(s * env)
    return out


def gen_door_knock(duration: float = 1.65) -> list[float]:
    random.seed(33)
    n = int(SAMPLE_RATE * duration)
    out = [0.0] * n
    # Three deliberate wooden knocks
    for kt in [0.08, 0.56, 1.04]:
        start = int(kt * SAMPLE_RATE)
        for j in range(int(SAMPLE_RATE * 0.14)):
            if start + j < n:
                t = j / SAMPLE_RATE
                env = math.exp(-t * 48.0)
                wood = (
                    math.sin(2 * math.pi * 195.0 * t) * 0.6
                    + math.sin(2 * math.pi * 340.0 * t) * 0.35
                    + random.uniform(-1.0, 1.0) * math.exp(-t * 140.0) * 0.45
                )
                out[start + j] += wood * env
    return out


def gen_gasp_sting(duration: float = 1.9) -> list[float]:
    n = int(SAMPLE_RATE * duration)
    out = []
    p1 = p2 = 0.0
    for i in range(n):
        t = i / SAMPLE_RATE
        # Dissonant horror string/metallic screech swell
        f1 = 587.33 + t * 140.0
        f2 = 622.25 + t * 148.0
        p1 += 2 * math.pi * f1 / SAMPLE_RATE
        p2 += 2 * math.pi * f2 / SAMPLE_RATE
        env = min(1.0, t / 0.12) * math.exp(-max(0.0, t - 0.12) * 1.85)
        s = (
            math.sin(p1) * 0.5
            + math.sin(p2) * 0.48
            + math.sin(p1 * 2.0) * 0.18
        ) * env
        out.append(s)
    return out


def gen_duck_quack(duration: float = 1.2) -> list[float]:
    n = int(SAMPLE_RATE * duration)
    out = [0.0] * n
    for qt in [0.05, 0.42, 0.74]:
        start = int(qt * SAMPLE_RATE)
        for j in range(int(SAMPLE_RATE * 0.22)):
            if start + j < n:
                t = j / SAMPLE_RATE
                env = math.sin(min(1.0, t / 0.22) * math.pi) ** 0.7
                f = 420.0 + 180.0 * math.sin(t * 24.0) - t * 380.0
                # Nasal duck harmonic stack
                s = (
                    math.sin(2 * math.pi * f * t) * 0.55
                    + math.sin(2 * math.pi * f * 2.0 * t) * 0.35
                    + math.sin(2 * math.pi * f * 3.0 * t) * 0.22
                )
                out[start + j] += s * env
    return out


def gen_horror_drone(duration: float = 16.0) -> list[float]:
    n = int(SAMPLE_RATE * duration)
    out = []
    # Dissonant minor horror drone (D2 + Eb2 + A2 subtle pulse)
    freqs = [73.42, 77.78, 110.0, 146.83]
    for i in range(n):
        t = i / SAMPLE_RATE
        lfo = 0.72 + 0.28 * math.sin(2 * math.pi * 0.25 * t)
        s = (
            math.sin(2 * math.pi * freqs[0] * t) * 0.45
            + math.sin(2 * math.pi * freqs[1] * t) * 0.16 * (0.5 + 0.5 * math.sin(t * 0.7))
            + math.sin(2 * math.pi * freqs[2] * t) * 0.22
            + math.sin(2 * math.pi * freqs[3] * t) * 0.12 * math.sin(t * 0.4)
        ) * lfo
        fade = 1.0
        if i < 22050:
            fade = i / 22050.0
        elif i > n - 22050:
            fade = (n - i) / 22050.0
        out.append(s * fade)
    return out


def gen_drama_warm(duration: float = 16.0) -> list[float]:
    n = int(SAMPLE_RATE * duration)
    out = []
    # Emotional Pinoy ballad chord loop: C -> G -> Am -> F (4s each)
    chords = [
        [261.63, 329.63, 392.00, 130.81],
        [246.94, 293.66, 392.00, 196.00],
        [220.00, 261.63, 329.63, 110.00],
        [174.61, 220.00, 261.63, 174.61],
    ]
    for i in range(n):
        t = i / SAMPLE_RATE
        c_idx = int(t // 4.0) % len(chords)
        local_t = t % 4.0
        env = min(1.0, local_t / 0.18) * math.exp(-local_t * 0.32)
        s = sum(math.sin(2 * math.pi * f * t) for f in chords[c_idx]) * 0.25 * env
        # Warm soft harmonic
        s += math.sin(2 * math.pi * chords[c_idx][0] * 2.0 * t) * 0.08 * env
        out.append(s)
    return out


def gen_comedy_upbeat(duration: float = 8.0) -> list[float]:
    n = int(SAMPLE_RATE * duration)
    out = []
    notes = [261.63, 329.63, 392.00, 523.25, 392.00, 329.63, 293.66, 392.00] * 2
    step = 0.5
    for i in range(n):
        t = i / SAMPLE_RATE
        idx = int(t // step) % len(notes)
        lt = t % step
        env = math.exp(-lt * 8.5)
        f = notes[idx]
        s = (math.sin(2 * math.pi * f * t) * 0.7 + math.sin(2 * math.pi * f * 2 * t) * 0.2) * env
        out.append(s)
    return out


def gen_doc_pulse(duration: float = 8.0) -> list[float]:
    n = int(SAMPLE_RATE * duration)
    out = []
    for i in range(n):
        t = i / SAMPLE_RATE
        lt = t % 0.5
        pulse = math.exp(-lt * 10.0)
        bass = math.sin(2 * math.pi * 82.41 * t) * pulse * 0.65
        pad = math.sin(2 * math.pi * 246.94 * t) * 0.18 + math.sin(2 * math.pi * 329.63 * t) * 0.14
        out.append(bass + pad)
    return out


def main():
    sfx_dir = ROOT / "public" / "audio" / "sfx"
    bgm_dir = ROOT / "public" / "audio" / "bgm"
    print("Generating copyright-free SFX & BGM sound pack...")

    save_wav_as_mp3(
        gen_rain_loop(),
        sfx_dir / "rain-loop.mp3",
        "lowpass=f=4200,highpass=f=220",
        loop_duration=8.0,
        loop_fade=0.08,
    )
    save_wav_as_mp3(gen_thunder_boom(), sfx_dir / "thunder-boom.mp3", "lowpass=f=1800,aecho=0.8:0.7:120:0.4")
    save_wav_as_mp3(
        gen_clock_tick(),
        sfx_dir / "clock-tick.mp3",
        "aecho=0.8:0.6:90:0.35",
        loop_duration=4.0,
        loop_fade=0.04,
    )
    save_wav_as_mp3(
        gen_heartbeat(),
        sfx_dir / "heartbeat.mp3",
        "lowpass=f=280",
        loop_duration=2.4,
        loop_fade=0.04,
    )
    save_wav_as_mp3(gen_whoosh(), sfx_dir / "whoosh.mp3")
    save_wav_as_mp3(gen_pop(), sfx_dir / "pop.mp3")
    save_wav_as_mp3(gen_ping(), sfx_dir / "ping.mp3", "aecho=0.8:0.5:60:0.25")
    save_wav_as_mp3(gen_boom_impact(), sfx_dir / "boom-impact.mp3", "lowpass=f=420,aecho=0.8:0.7:140:0.4")
    save_wav_as_mp3(gen_door_knock(), sfx_dir / "door-knock.mp3", "lowpass=f=1600,aecho=0.8:0.5:85:0.3")
    save_wav_as_mp3(gen_gasp_sting(), sfx_dir / "gasp-sting.mp3", "highpass=f=320,aecho=0.8:0.7:130:0.45")
    save_wav_as_mp3(gen_duck_quack(), sfx_dir / "duck-quack.mp3", "bandpass=f=950:width_type=h:w=900")

    save_wav_as_mp3(
        gen_horror_drone(),
        bgm_dir / "horror-drone.mp3",
        "lowpass=f=900,aecho=0.8:0.8:220:0.45",
        loop_duration=16.0,
        loop_fade=0.12,
    )
    save_wav_as_mp3(
        gen_drama_warm(),
        bgm_dir / "drama-warm.mp3",
        "lowpass=f=2200,aecho=0.8:0.7:160:0.35",
        loop_duration=16.0,
        loop_fade=0.12,
    )
    save_wav_as_mp3(
        gen_comedy_upbeat(),
        bgm_dir / "comedy-upbeat.mp3",
        "lowpass=f=3200",
        loop_duration=8.0,
        loop_fade=0.04,
    )
    save_wav_as_mp3(
        gen_doc_pulse(),
        bgm_dir / "doc-pulse.mp3",
        "lowpass=f=1800,aecho=0.8:0.6:110:0.3",
        loop_duration=8.0,
        loop_fade=0.08,
    )

    print("\nAll 15 copyright-free SFX & BGM assets generated cleanly!")


if __name__ == "__main__":
    main()
