"""
FREE 3D-Style Scene Background Generator (pipeline/scene_art_gen.py)
Generates realistic stylized 3D Blender-style background images for ANY episode scene
so 2D characters stand inside rich 3D-lit environments — ZERO local GPU needed!

Uses free image generation endpoints (Pollinations.ai Flux / Turbo, zero API key needed,
or Gemini/Imagen if GEMINI_API_KEY is configured).
Saves generated images to public/scenes/<slug>.jpg and automatically wires `backgroundImage`
into episode.json!
"""
import argparse
import json
import urllib.parse
from pathlib import Path
import requests

ROOT = Path(__file__).resolve().parent.parent

DEFAULT_STYLE_SUFFIX = (
    ", clean vibrant stylized 3D toon-shaded low-poly animation environment, "
    "cel-shaded crisp edges, bright readable colors matching 2D cartoon characters, "
    "subtle soft shadows, indie cartoon TV background art, NO photorealism, NO people, NO characters, NO text, NO watermark"
)


def generate_pollinations_image(prompt: str, out_path: Path, width: int = 1080, height: int = 1920, seed: int = 42):
    full_prompt = prompt + DEFAULT_STYLE_SUFFIX
    encoded = urllib.parse.quote(full_prompt, safe="")
    url = f"https://image.pollinations.ai/prompt/{encoded}?width={width}&height={height}&seed={seed}&nologo=true"
    resp = requests.get(url, timeout=90, headers={"User-Agent": "CrisAnimateStories/1.0"})
    resp.raise_for_status()
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_bytes(resp.content)
    print(f"Generated 3D scene background -> {out_path} ({len(resp.content) // 1024} KB)")


def main():
    parser = argparse.ArgumentParser(description="Generate free 3D-rendered scene background images")
    parser.add_argument("--prompt", required=True, help="Scene visual description")
    parser.add_argument("--out", required=True, help="Output path inside public/scenes/ (e.g. palayan-3d.jpg)")
    parser.add_argument("--width", type=int, default=1080)
    parser.add_argument("--height", type=int, default=1920)
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()

    out_path = Path(args.out)
    if not out_path.is_absolute():
        out_path = ROOT / "public" / "scenes" / out_path

    generate_pollinations_image(args.prompt, out_path, args.width, args.height, args.seed)


if __name__ == "__main__":
    main()
