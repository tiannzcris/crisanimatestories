"""Black-box acceptance tests for Cris Animate Stories (R1, R2, R3)."""

from __future__ import annotations

import json
import os
import re
import subprocess
import unittest
from pathlib import Path

from tests.verify_ep02_renders import ffprobe_json, verify_render, volumedetect

ROOT = Path(__file__).resolve().parent.parent

EXPECTED_BGM = {
    "horror-drone.mp3": 16.0,
    "drama-warm.mp3": 16.0,
    "comedy-upbeat.mp3": 8.0,
    "doc-pulse.mp3": 8.0,
}

EXPECTED_SFX = {
    "rain-loop.mp3": 8.0,
    "thunder-boom.mp3": None,
    "clock-tick.mp3": 4.0,
    "heartbeat.mp3": 2.4,
    "whoosh.mp3": None,
    "pop.mp3": None,
    "ping.mp3": None,
    "boom-impact.mp3": None,
    "door-knock.mp3": None,
    "gasp-sting.mp3": None,
    "duck-quack.mp3": None,
}

SFX_ALIASES = {
    "rain": "rain-loop",
    "thunder": "thunder-boom",
    "clock": "clock-tick",
    "tick": "clock-tick",
    "clock-tick": "clock-tick",
    "heart": "heartbeat",
    "heartbeat": "heartbeat",
    "whoosh": "whoosh",
    "swoosh": "whoosh",
    "boom": "boom-impact",
    "impact": "boom-impact",
    "knock": "door-knock",
    "gasp": "gasp-sting",
    "sting": "gasp-sting",
    "quack": "duck-quack",
    "duck": "duck-quack",
}

BGM_ALIASES = {
    "horror": "horror-drone",
    "drama": "drama-warm",
    "comedy": "comedy-upbeat",
    "doc": "doc-pulse",
    "explainer": "doc-pulse",
}

VALID_SHOT_TYPES = {
    "wide",
    "medium",
    "closeup",
    "extreme-closeup",
    "low-angle",
    "over-shoulder",
    "insert",
}
VALID_TARGETS = {"far-left", "left", "center", "right", "far-right"}
VALID_DRIFTS = {"push-in", "pull-out", "static"}
VALID_TRANSITIONS = {"smooth", "cut"}


def resolve_audio_relpath(file: str, kind: str) -> str:
    trimmed = file.strip()
    lower = trimmed.lower()
    if "/" in trimmed or lower.endswith(".mp3") or lower.endswith(".wav"):
        return trimmed.lstrip("/")
    norm = re.sub(r"\s+", "-", lower)
    aliases = SFX_ALIASES if kind == "sfx" else BGM_ALIASES
    canonical = aliases.get(norm, norm)
    return f"audio/{kind}/{canonical}.mp3"


def load_registered_episode_paths() -> list[Path]:
    registry_ts = (ROOT / "studio" / "registry.ts").read_text(encoding="utf-8")
    rel_paths = re.findall(r'from\s+"(\.\./content/[^"]+\.json)"', registry_ts)
    return [(ROOT / "studio" / rp).resolve() for rp in rel_paths]


class R1AudioPackTests(unittest.TestCase):
    def test_all_15_sound_pack_mp3s_valid_non_silent_and_exact_loops(self):
        bgm_dir = ROOT / "public" / "audio" / "bgm"
        sfx_dir = ROOT / "public" / "audio" / "sfx"

        self.assertEqual(
            sorted(p.name for p in bgm_dir.glob("*.mp3")),
            sorted(EXPECTED_BGM.keys()),
        )
        self.assertEqual(
            sorted(p.name for p in sfx_dir.glob("*.mp3")),
            sorted(EXPECTED_SFX.keys()),
        )

        checks = [(bgm_dir / name, dur) for name, dur in EXPECTED_BGM.items()] + [
            (sfx_dir / name, dur) for name, dur in EXPECTED_SFX.items()
        ]

        for mp3_path, expected_loop_dur in checks:
            with self.subTest(asset=mp3_path.name):
                self.assertTrue(mp3_path.exists(), f"Missing {mp3_path}")
                self.assertGreater(mp3_path.stat().st_size, 0, f"Empty {mp3_path}")

                probe = ffprobe_json(mp3_path)
                audio_streams = [
                    s for s in probe.get("streams", []) if s.get("codec_type") == "audio"
                ]
                self.assertTrue(audio_streams, f"No audio stream in {mp3_path.name}")
                self.assertEqual(audio_streams[0].get("codec_name"), "mp3")

                duration = float(probe["format"]["duration"])
                self.assertGreater(duration, 0.1)

                if expected_loop_dur is not None:
                    self.assertLessEqual(
                        abs(duration - expected_loop_dur),
                        0.05,
                        f"{mp3_path.name} loop duration {duration:.4f}s != {expected_loop_dur:.4f}s",
                    )

                vol = volumedetect(mp3_path)
                self.assertGreater(
                    vol["mean_volume"], -60.0, f"{mp3_path.name} appears silent: {vol}"
                )
                self.assertLess(
                    vol["max_volume"], 0.0, f"{mp3_path.name} clips: {vol}"
                )


class R2CinematographyAndRegistryTests(unittest.TestCase):
    def test_typescript_typecheck_passes(self):
        res = subprocess.run(
            ["npx.cmd", "tsc", "--noEmit"],
            cwd=ROOT,
            capture_output=True,
            text=True,
        )
        self.assertEqual(
            res.returncode,
            0,
            f"tsc --noEmit failed:\n{res.stdout}\n{res.stderr}",
        )

    def test_episode_player_and_scene_background_behavioral_harness(self):
        res = subprocess.run(
            ["node", "--test", "tests/verify_episode_player.mjs"],
            cwd=ROOT,
            capture_output=True,
            text=True,
        )
        self.assertEqual(
            res.returncode,
            0,
            f"verify_episode_player.mjs failed:\n{res.stdout}\n{res.stderr}",
        )

    def test_shot_cut_boundary_regression(self):
        res = subprocess.run(
            ["node", "--test", "tests/test_shot_cut_boundary_regression.mjs"],
            cwd=ROOT,
            capture_output=True,
            text=True,
        )
        self.assertEqual(
            res.returncode,
            0,
            f"test_shot_cut_boundary_regression.mjs failed:\n{res.stdout}\n{res.stderr}",
        )

    def test_all_5_registered_episodes_schema_and_asset_references(self):
        ep_paths = load_registered_episode_paths()
        self.assertEqual(len(ep_paths), 5, "Expected 5 registered episodes")
        expected_ids = {
            "ep01-sample-drama",
            "ep02-magsasaka-demo",
            "ep01-huling-biyahe",
            "ep02-suki-sa-tindahan",
            "ep01-point-nemo-en",
        }
        seen_ids = set()

        for ep_path in ep_paths:
            with self.subTest(episode=ep_path.parent.name):
                data = json.loads(ep_path.read_text(encoding="utf-8"))
                seen_ids.add(data["id"])
                self.assertIn(data["language"], {"pinoy", "english"})
                self.assertTrue(data["scenes"])

                if data.get("audioFile"):
                    audio_asset = ROOT / "public" / data["audioFile"].lstrip("/")
                    self.assertTrue(audio_asset.exists(), f"Missing {audio_asset}")

                bgm = data.get("bgmFile")
                if bgm and bgm.strip().lower() != "none":
                    bgm_asset = ROOT / "public" / resolve_audio_relpath(bgm, "bgm")
                    self.assertTrue(bgm_asset.exists(), f"Missing BGM {bgm_asset}")

                for scene in data["scenes"]:
                    self.assertGreater(scene["durationSec"], 0)
                    if "shot" in scene:
                        self.assertIn(scene["shot"], VALID_SHOT_TYPES)
                    if "shotTarget" in scene:
                        self.assertIn(scene["shotTarget"], VALID_TARGETS)
                    for cut in scene.get("shotCuts", []):
                        self.assertGreaterEqual(cut["startRatio"], 0.0)
                        self.assertLessEqual(cut["startRatio"], 1.0)
                        self.assertIn(cut["shot"], VALID_SHOT_TYPES)
                        if "target" in cut:
                            self.assertIn(cut["target"], VALID_TARGETS)
                        if "drift" in cut:
                            self.assertIn(cut["drift"], VALID_DRIFTS)
                        if "transition" in cut:
                            self.assertIn(cut["transition"], VALID_TRANSITIONS)
                        if "transitionFrames" in cut:
                            self.assertIsInstance(cut["transitionFrames"], int)
                            self.assertGreaterEqual(cut["transitionFrames"], 0)

                    ambient = scene.get("ambientSfx")
                    if ambient and ambient.strip().lower() != "none":
                        amb_asset = ROOT / "public" / resolve_audio_relpath(ambient, "sfx")
                        self.assertTrue(amb_asset.exists(), f"Missing ambient {amb_asset}")

                    raw_sfx = scene.get("sfx")
                    cues = (
                        [{"file": raw_sfx}]
                        if isinstance(raw_sfx, str)
                        else raw_sfx
                        if isinstance(raw_sfx, list)
                        else [raw_sfx]
                        if isinstance(raw_sfx, dict)
                        else []
                    )
                    for cue in cues:
                        sfx_asset = ROOT / "public" / resolve_audio_relpath(cue["file"], "sfx")
                        self.assertTrue(sfx_asset.exists(), f"Missing SFX {sfx_asset}")

        self.assertEqual(seen_ids, expected_ids)


class R3Ep02SukiInvariantsTests(unittest.TestCase):
    def test_ep02_suki_preservation_and_audited_cues(self):
        mp3 = ROOT / "public" / "audio" / "ep02-suki-sa-tindahan.mp3"
        self.assertTrue(mp3.exists())
        probe = ffprobe_json(mp3)
        dur = float(probe["format"]["duration"])
        self.assertAlmostEqual(dur, 30.211, delta=0.05)

        ep_path = (
            ROOT / "content" / "pinoy" / "horror" / "ep02-suki-sa-tindahan" / "episode.json"
        )
        ep = json.loads(ep_path.read_text(encoding="utf-8"))

        self.assertEqual(ep.get("voice"), "cris_narrator_v1")
        self.assertEqual(ep.get("audioFile"), "audio/ep02-suki-sa-tindahan.mp3")
        self.assertEqual(len(ep.get("captions", [])), 58)

        scenes = ep["scenes"]
        self.assertEqual([s["durationSec"] for s in scenes], [4.91, 6.83, 8.25, 10.22])
        self.assertAlmostEqual(sum(s["durationSec"] for s in scenes), 30.21, places=2)

        # Scene 2 audited shotCuts & synced door-knock cue
        s2 = scenes[1]
        self.assertEqual(s2["id"], "clock-3am")
        self.assertEqual(
            [(c["startRatio"], c["shot"]) for c in s2["shotCuts"]],
            [(0.0, "wide"), (0.52, "insert")],
        )
        knock_cues = [c for c in s2.get("sfx", []) if c.get("file") == "door-knock"]
        self.assertEqual(len(knock_cues), 1)
        self.assertAlmostEqual(knock_cues[0]["delaySec"], 2.95, delta=0.05)

        # Scene 3 audited 3-cut sequence
        s3 = scenes[2]
        self.assertEqual(s3["id"], "cctv-reveal")
        self.assertEqual(
            [(c["startRatio"], c["shot"], c.get("drift")) for c in s3["shotCuts"]],
            [
                (0.0, "wide", "push-in"),
                (0.44, "closeup", "push-in"),
                (0.71, "wide", "pull-out"),
            ],
        )

    @unittest.skipUnless(
        os.environ.get("VERIFY_RENDERS") == "1",
        "Set VERIFY_RENDERS=1 to run dual-format MP4 inspection after M3 renders",
    )
    def test_ep02_dual_format_renders_rubric(self):
        for label in ("9x16", "16x9"):
            with self.subTest(format=label):
                verify_render(label)


if __name__ == "__main__":
    unittest.main()
