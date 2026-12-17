"""
Story Finder — Online Inspiration & Research Tool (100% Free)
Supports:
  1. Searching public Reddit story communities (Pinoy & English) for trending story themes.
  2. Pulling YouTube video subtitles/transcripts via yt-dlp for pacing & hook research.

IMPORTANT: Always rewrite inspired themes into 100% original scripts via story_generator.py!
"""
import argparse
import json
import subprocess
import sys
from pathlib import Path
import requests


SUBREDDITS_BY_GENRE = {
    "pinoy-drama": ["Philippines", "AskPH", "OffMyChestPH"],
    "horror": ["Philippines", "nosleep", "Paranormal"],
    "explainer": ["explainlikeimfive", "philosophy", "AskPH"],
    "comedy": ["Philippines", "CasualPH"],
    "mystery-maps": ["todayilearned", "Damnthatsinteresting", "geography"],
    "zack-explainers": ["todayilearned", "explainlikeimfive", "Damnthatsinteresting"],
    "life-stories": ["TrueOffMyChest", "MadeMeSmile"],
}


def search_reddit(query: str, genre: str, limit: int = 8) -> list[dict]:
    subs = SUBREDDITS_BY_GENRE.get(genre, ["Philippines", "todayilearned"])
    results = []
    headers = {"User-Agent": "CrisAnimateStoriesResearch/1.0"}

    for sub in subs:
        url = f"https://www.reddit.com/r/{sub}/search.json"
        params = {"q": query, "restrict_sr": 1, "sort": "top", "t": "year", "limit": limit}
        try:
            resp = requests.get(url, params=params, headers=headers, timeout=15)
            if resp.status_code != 200:
                continue
            children = resp.json().get("data", {}).get("children", [])
            for item in children:
                d = item.get("data", {})
                results.append(
                    {
                        "source": f"r/{sub}",
                        "title": d.get("title", ""),
                        "score": d.get("score", 0),
                        "excerpt": (d.get("selftext", "") or "")[:400].replace("\n", " "),
                        "url": f"https://reddit.com{d.get('permalink', '')}",
                    }
                )
        except Exception:
            continue

    results.sort(key=lambda x: x["score"], reverse=True)
    return results[:limit]


def fetch_youtube_transcript(youtube_url: str, out_dir: Path) -> str:
    """Downloads auto/manual subtitles via yt-dlp without downloading the whole video."""
    out_dir.mkdir(parents=True, exist_ok=True)
    cmd = [
        sys.executable,
        "-m",
        "yt_dlp",
        "--skip-download",
        "--write-subs",
        "--write-auto-subs",
        "--sub-langs",
        "en,tl,fil",
        "--convert-subs",
        "srt",
        "-o",
        str(out_dir / "%(id)s.%(ext)s"),
        youtube_url,
    ]
    subprocess.run(cmd, check=True)
    srts = sorted(out_dir.glob("*.srt"), key=lambda p: p.stat().st_mtime, reverse=True)
    if not srts:
        return "No subtitles found for this URL."
    return srts[0].read_text(encoding="utf-8", errors="ignore")[:5000]


def main():
    parser = argparse.ArgumentParser(description="Find Pinoy & English story inspiration online")
    parser.add_argument("--query", help="Search keywords (e.g. 'pinoy urban legend' or 'point nemo')")
    parser.add_argument("--genre", default="horror", choices=list(SUBREDDITS_BY_GENRE.keys()))
    parser.add_argument("--youtube", help="Optional YouTube URL to fetch transcript via yt-dlp")
    parser.add_argument("--limit", type=int, default=8)
    args = parser.parse_args()

    if args.youtube:
        print(f"Fetching transcript via yt-dlp: {args.youtube}")
        text = fetch_youtube_transcript(args.youtube, Path("tmp/research"))
        print("\n--- TRANSCRIPT PREVIEW ---\n")
        print(text[:2500])
        return

    if not args.query:
        parser.error("Provide either --query or --youtube")

    ideas = search_reddit(args.query, args.genre, args.limit)
    print(json.dumps(ideas, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
