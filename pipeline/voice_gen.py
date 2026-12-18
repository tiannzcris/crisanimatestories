"""
Free Tagalog & English Voiceover Generator (Gemini 2.5 Flash TTS + Edge TTS + FFmpeg)
- Supports `--tts gemini` (Gemini 2.5 Flash Preview TTS — expressive, natural Tagalog/English
  storytelling intonation with genre-matched acting direction!), `--tts edge` (Microsoft Edge
  Neural TTS, unlimited free fallback), and `--tts auto` (Gemini when GEMINI_API_KEY is set,
  falling back to Edge TTS automatically).
- Measures each scene's EXACT spoken duration via ffprobe and updates `durationSec` in
  episode.json so visuals & audio stay perfectly locked!
- Concatenates all scenes into public/audio/<episode-id>.mp3 with clean studio EQ.
- Also supports `--custom-audio path/to/your_rvc_or_mic_voice.wav` for direct mic recordings
  or Google Colab RVC voice-cloned audio (`cris_narrator_v1`).
"""
import argparse
import asyncio
import base64
import json
import os
import re
import shutil
import subprocess
import sys
import time
import wave
from pathlib import Path
import edge_tts
import requests
from dotenv import load_dotenv

load_dotenv()
ROOT = Path(__file__).resolve().parent.parent

GEMINI_TTS_MODEL = os.getenv("GEMINI_TTS_MODEL", "gemini-2.5-flash-preview-tts")

GENRE_ACTING_STYLE = {
    ("pinoy", "horror"): (
        "Charon",
        "Speak in natural native Filipino Tagalog as an engaging, eerie, suspenseful short-form horror storyteller "
        "(like viral Pinoy Reels/TikTok horror). Keep every Tagalog syllable stress authentic and clear, with crisp "
        "steady pacing (not overly slow and no long dead-air pauses over 0.5 seconds). "
        "Read ONLY the exact text below without adding extra words:",
    ),
    ("pinoy", "pinoy-drama"): (
        "Orus",
        "Speak in natural, warm, heartfelt native Filipino Tagalog storytelling tone with clear diction "
        "and authentic Pinoy intonation. Read ONLY the exact text below without adding extra words:",
    ),
    ("pinoy", "comedy"): (
        "Puck",
        "Speak in lively, expressive, natural native Filipino Tagalog with playful storytelling timing. "
        "Read ONLY the exact text below without adding extra words:",
    ),
    ("pinoy", "explainer"): (
        "Orus",
        "Speak in clear, engaging, conversational Filipino Tagalog like a smart explainer host. "
        "Read ONLY the exact text below without adding extra words:",
    ),
    ("pinoy", "mystery-maps"): (
        "Charon",
        "Speak in an intriguing, crisp, documentary-style native Filipino Tagalog storytelling voice. "
        "Read ONLY the exact text below without adding extra words:",
    ),
    ("english", "zack-explainers"): (
        "Puck",
        "Speak in a crisp, punchy, fast-paced, curious English viral explainer voice. "
        "Read ONLY the exact text below without adding extra words:",
    ),
    ("english", "horror"): (
        "Charon",
        "Speak in a calm, chilling, suspenseful English horror narrator voice with deliberate pacing. "
        "Read ONLY the exact text below without adding extra words:",
    ),
    ("english", "mystery-maps"): (
        "Charon",
        "Speak in an engaging, authoritative English documentary narrator voice. "
        "Read ONLY the exact text below without adding extra words:",
    ),
    ("english", "life-stories"): (
        "Orus",
        "Speak in a warm, emotional, engaging English storytelling narrator voice. "
        "Read ONLY the exact text below without adding extra words:",
    ),
}


def find_ffmpeg_tool(name: str) -> str | None:
    found = shutil.which(name)
    if found:
        return found
    # Check common WinGet Gyan.FFmpeg install path
    winget_links = Path.home() / "AppData/Local/Microsoft/WinGet/Links" / f"{name}.exe"
    if winget_links.exists():
        return str(winget_links)
    return None


def probe_duration_sec(audio_path: Path) -> float:
    ffprobe = find_ffmpeg_tool("ffprobe")
    if ffprobe:
        out = subprocess.check_output(
            [
                ffprobe,
                "-v",
                "error",
                "-show_entries",
                "format=duration",
                "-of",
                "default=noprint_wrappers=1:nokey=1",
                str(audio_path),
            ],
            text=True,
        ).strip()
        return float(out)
    # Fallback rough estimate if ffprobe isn't in PATH yet (48kbps mp3 ~ 6000 bytes/sec)
    return max(2.0, audio_path.stat().st_size / 6000.0)


async def synth_scene_edge(text: str, voice: str, rate: str, out_mp3: Path):
    communicate = edge_tts.Communicate(text=text, voice=voice, rate=rate)
    await communicate.save(str(out_mp3))


def synth_scene_gemini(
    text: str,
    language: str,
    genre: str,
    out_mp3: Path,
    gemini_voice: str | None = None,
    ffmpeg: str | None = None,
):
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError("GEMINI_API_KEY not set in .env")

    default_voice, style_prompt = GENRE_ACTING_STYLE.get(
        (language, genre),
        (
            "Orus",
            "Speak naturally and clearly as a storyteller. Read ONLY the exact text below:",
        ),
    )
    voice_name = gemini_voice or default_voice
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_TTS_MODEL}:generateContent"
    payload = {
        "contents": [{"parts": [{"text": f"{style_prompt}\n\n{text}"}]}],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {
                "voiceConfig": {
                    "prebuiltVoiceConfig": {"voiceName": voice_name}
                }
            },
        },
    }

    last_err = None
    for attempt in range(3):
        try:
            resp = requests.post(url, params={"key": api_key}, json=payload, timeout=60)
            if resp.status_code == 429 and attempt < 2:
                wait_s = 6 * (attempt + 1)
                print(f"  [Gemini TTS] Rate-limited (429), waiting {wait_s}s...")
                time.sleep(wait_s)
                continue
            resp.raise_for_status()
            data = resp.json()
            inline = data["candidates"][0]["content"]["parts"][0]["inlineData"]
            mime = inline.get("mimeType", "audio/L16;codec=pcm;rate=24000")
            raw_bytes = base64.b64decode(inline["data"])

            m_rate = re.search(r"rate=(\d+)", mime)
            sample_rate = int(m_rate.group(1)) if m_rate else 24000

            tmp_wav = out_mp3.with_suffix(".gemini.wav")
            if "pcm" in mime.lower() or "l16" in mime.lower():
                with wave.open(str(tmp_wav), "wb") as wf:
                    wf.setnchannels(1)
                    wf.setsampwidth(2)
                    wf.setframerate(sample_rate)
                    wf.writeframes(raw_bytes)
            else:
                tmp_wav.write_bytes(raw_bytes)

            if ffmpeg:
                subprocess.run(
                    [
                        ffmpeg,
                        "-y",
                        "-i",
                        str(tmp_wav),
                        "-af",
                        "silenceremove=start_periods=1:start_threshold=-48dB,areverse,silenceremove=start_periods=1:start_threshold=-48dB,areverse",
                        "-ar",
                        "44100",
                        "-ac",
                        "1",
                        "-b:a",
                        "192k",
                        str(out_mp3),
                    ],
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.DEVNULL,
                    check=True,
                )
                tmp_wav.unlink(missing_ok=True)
            else:
                tmp_wav.replace(out_mp3)
            return voice_name
        except Exception as exc:
            last_err = exc
            if attempt < 2:
                time.sleep(2)
    raise RuntimeError(f"Gemini TTS failed: {last_err}")


async def generate_episode_voice(
    episode_dir: Path,
    custom_audio: Path | None = None,
    studio_eq: bool = True,
    tts_engine: str = "auto",
    gemini_voice: str | None = None,
    export_wav: Path | None = None,
):
    ep_json_path = episode_dir / "episode.json"
    ep = json.loads(ep_json_path.read_text(encoding="utf-8"))
    ep_id = ep["id"]
    language = ep.get("language", "pinoy")
    genre = ep.get("genre", "pinoy-drama")

    public_audio_dir = ROOT / "public" / "audio"
    public_audio_dir.mkdir(parents=True, exist_ok=True)
    final_mp3 = public_audio_dir / f"{ep_id}.mp3"

    ffmpeg = find_ffmpeg_tool("ffmpeg")

    # Mode A: User supplied their own mic recording or Colab RVC cloned voice file
    if custom_audio:
        if not custom_audio.exists():
            raise FileNotFoundError(f"Custom audio not found: {custom_audio}")
        if ffmpeg and studio_eq:
            subprocess.run(
                [
                    ffmpeg,
                    "-y",
                    "-i",
                    str(custom_audio),
                    "-af",
                    "highpass=f=80,acompressor=threshold=-18dB:ratio=3:attack=5:release=50,loudnorm=I=-16:TP=-1.5:LRA=11",
                    "-b:a",
                    "192k",
                    str(final_mp3),
                ],
                check=True,
            )
        else:
            shutil.copy2(custom_audio, final_mp3)
        ep["audioFile"] = f"audio/{ep_id}.mp3"
        ep_json_path.write_text(json.dumps(ep, indent=2, ensure_ascii=False), encoding="utf-8")
        print(f"Custom voice installed -> {final_mp3}")
        return final_mp3

    # Mode B: Gemini 2.5 Flash TTS or Edge TTS per scene (exact scene-to-audio sync!)
    use_gemini = (
        tts_engine == "gemini"
        or (tts_engine == "auto" and bool(os.getenv("GEMINI_API_KEY", "").strip()))
    )
    edge_voice = ep.get("voice") or (
        "fil-PH-AngeloNeural" if language == "pinoy" else "en-US-AndrewNeural"
    )
    rate = ep.get("voiceRate", "+0%")
    g_voice = gemini_voice or ep.get("geminiVoice")
    tmp_dir = ROOT / "tmp" / "tts" / ep_id
    tmp_dir.mkdir(parents=True, exist_ok=True)

    scene_files: list[Path] = []
    pause_pad = 0.35
    used_engine_label = edge_voice

    for idx, scene in enumerate(ep["scenes"]):
        narration = (scene.get("narration") or "").strip()
        scene_mp3 = tmp_dir / f"scene_{idx:02d}.mp3"
        if narration:
            if use_gemini:
                try:
                    vn = synth_scene_gemini(
                        narration,
                        language=language,
                        genre=genre,
                        out_mp3=scene_mp3,
                        gemini_voice=g_voice,
                        ffmpeg=ffmpeg,
                    )
                    used_engine_label = f"gemini-tts:{vn}"
                    print(f"  [Gemini TTS:{vn}] Scene {idx + 1}/{len(ep['scenes'])} OK")
                    if idx + 1 < len(ep["scenes"]):
                        time.sleep(0.9)
                except Exception as exc:
                    if tts_engine == "gemini":
                        raise
                    print(f"  [WARN] Gemini TTS fallback to Edge TTS on scene {idx + 1}: {exc}")
                    await synth_scene_edge(narration, edge_voice, rate, scene_mp3)
                    used_engine_label = edge_voice
            else:
                await synth_scene_edge(narration, edge_voice, rate, scene_mp3)

            dur = probe_duration_sec(scene_mp3)
            # Add gentle breathing pause pad if ffmpeg is available
            if ffmpeg:
                padded = tmp_dir / f"scene_{idx:02d}_pad.mp3"
                subprocess.run(
                    [
                        ffmpeg,
                        "-y",
                        "-i",
                        str(scene_mp3),
                        "-af",
                        f"apad=pad_dur={pause_pad}",
                        "-b:a",
                        "192k",
                        str(padded),
                    ],
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.DEVNULL,
                    check=True,
                )
                scene_files.append(padded)
                scene["durationSec"] = round(dur + pause_pad, 2)
            else:
                scene_files.append(scene_mp3)
                scene["durationSec"] = round(dur, 2)
        else:
            # Silent scene fallback
            scene["durationSec"] = scene.get("durationSec", 3.0)

    if ffmpeg and scene_files:
        concat_list = tmp_dir / "concat.txt"
        concat_list.write_text(
            "\n".join(f"file '{p.resolve().as_posix()}'" for p in scene_files),
            encoding="utf-8",
        )
        af_filter = (
            "highpass=f=75,loudnorm=I=-16:TP=-1.5:LRA=11"
            if studio_eq
            else "anull"
        )
        subprocess.run(
            [
                ffmpeg,
                "-y",
                "-f",
                "concat",
                "-safe",
                "0",
                "-i",
                str(concat_list),
                "-af",
                af_filter,
                "-b:a",
                "192k",
                str(final_mp3),
            ],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            check=True,
        )
        if export_wav:
            export_wav.parent.mkdir(parents=True, exist_ok=True)
            subprocess.run(
                [
                    ffmpeg,
                    "-y",
                    "-i",
                    str(final_mp3),
                    "-ar",
                    "40000",
                    "-ac",
                    "1",
                    "-c:a",
                    "pcm_s16le",
                    str(export_wav),
                ],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                check=True,
            )
            print(f"Exported 40kHz RVC-ready base WAV -> {export_wav}")
    elif scene_files:
        # Pure-Python MP3 byte concatenation fallback if FFmpeg is not installed yet
        with final_mp3.open("wb") as out_f:
            for sf in scene_files:
                out_f.write(sf.read_bytes())

    ep["audioFile"] = f"audio/{ep_id}.mp3"
    ep_json_path.write_text(json.dumps(ep, indent=2, ensure_ascii=False), encoding="utf-8")
    total_dur = sum(s["durationSec"] for s in ep["scenes"])
    print(f"Generated voiceover ({used_engine_label}, {total_dur:.1f}s) -> {final_mp3}")
    return final_mp3


def main():
    parser = argparse.ArgumentParser(description="Generate free Tagalog/English voiceover (Gemini 2.5 Flash TTS or Edge TTS)")
    parser.add_argument("--episode", required=True, help="Episode directory path (e.g. content/pinoy/horror/ep01-huling-biyahe)")
    parser.add_argument("--custom-audio", help="Optional path to your own recorded or RVC-cloned audio file")
    parser.add_argument("--tts", default="auto", choices=["auto", "gemini", "edge"], help="TTS engine: auto (Gemini -> Edge fallback), gemini, or edge")
    parser.add_argument("--gemini-voice", help="Optional Gemini prebuilt voice (e.g. Charon, Orus, Puck, Fenrir, Kore)")
    parser.add_argument("--export-wav", help="Optional path to also export a 40kHz mono WAV for RVC voice cloning")
    parser.add_argument("--no-eq", action="store_true", help="Disable broadcast loudness/EQ pass")
    args = parser.parse_args()

    ep_dir = Path(args.episode)
    if not ep_dir.is_absolute():
        ep_dir = ROOT / ep_dir
    custom = Path(args.custom_audio) if args.custom_audio else None
    export_wav = Path(args.export_wav) if args.export_wav else None
    if export_wav and not export_wav.is_absolute():
        export_wav = ROOT / export_wav

    asyncio.run(
        generate_episode_voice(
            ep_dir,
            custom_audio=custom,
            studio_eq=not args.no_eq,
            tts_engine=args.tts,
            gemini_voice=args.gemini_voice,
            export_wav=export_wav,
        )
    )


if __name__ == "__main__":
    main()
