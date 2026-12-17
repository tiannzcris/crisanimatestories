"""
Free-First Multi-Provider LLM Router
Automatically tries FREE API providers in order with automatic fallback:
  1. Groq Free Tier (Llama 3.3 70B — ultra-fast)
  2. Google AI Studio Free Tier (Gemini 2.5 Flash — great for natural Tagalog!)
  3. OpenRouter Free Tier (:free models — reliable backup)

Saves your paid Antigravity / Claude / Codex subscriptions for heavy coding & direction!
"""
import os
import json
import requests
from dotenv import load_dotenv

load_dotenv()


def _call_groq(prompt: str, system: str, json_mode: bool) -> str:
    api_key = os.getenv("GROQ_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError("GROQ_API_KEY not set")

    candidates = [
        m for m in [
            os.getenv("GROQ_MODEL", "").strip(),
            "openai/gpt-oss-120b",
            "qwen/qwen3.8-27b",
            "openai/gpt-oss-20b",
        ]
        if m
    ]

    last_err = None
    for model in candidates:
        try:
            payload = {
                "model": model,
                "messages": [
                    {"role": "system", "content": system},
                    {"role": "user", "content": prompt},
                ],
                "temperature": 0.75,
            }
            if json_mode:
                payload["response_format"] = {"type": "json_object"}

            resp = requests.post(
                "https://api.groq.com/openai/v1/chat/completions",
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json",
                },
                json=payload,
                timeout=60,
            )
            resp.raise_for_status()
            return resp.json()["choices"][0]["message"]["content"]
        except Exception as exc:
            last_err = exc
    raise RuntimeError(f"Groq failed: {last_err}")


def _call_gemini(prompt: str, system: str, json_mode: bool) -> str:
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError("GEMINI_API_KEY not set")

    candidates = [
        m for m in [
            os.getenv("GEMINI_MODEL", "").strip(),
            "gemini-flash-latest",
            "gemini-3.1-flash-lite",
            "gemini-3-flash-preview",
        ]
        if m
    ]

    gen_config = {"temperature": 0.75}
    if json_mode:
        gen_config["responseMimeType"] = "application/json"

    payload = {
        "system_instruction": {"parts": [{"text": system}]},
        "contents": [{"role": "user", "parts": [{"text": prompt}]}],
        "generationConfig": gen_config,
    }

    last_err = None
    for model in candidates:
        try:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
            resp = requests.post(url, params={"key": api_key}, json=payload, timeout=60)
            resp.raise_for_status()
            data = resp.json()
            return data["candidates"][0]["content"]["parts"][0]["text"]
        except Exception as exc:
            last_err = exc
    raise RuntimeError(f"Gemini failed: {last_err}")


def _call_openrouter(prompt: str, system: str, json_mode: bool) -> str:
    api_key = os.getenv("OPENROUTER_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError("OPENROUTER_API_KEY not set")

    free_models = [
        os.getenv("OPENROUTER_MODEL", "meta-llama/llama-3.3-70b-instruct:free"),
        "google/gemma-3-27b-it:free",
    ]

    last_err = None
    for model in free_models:
        try:
            payload = {
                "model": model,
                "messages": [
                    {"role": "system", "content": system},
                    {"role": "user", "content": prompt},
                ],
                "temperature": 0.75,
            }
            if json_mode:
                payload["response_format"] = {"type": "json_object"}

            resp = requests.post(
                "https://openrouter.ai/api/v1/chat/completions",
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json",
                    "HTTP-Referer": "https://crisanimatestories.local",
                    "X-Title": "Cris Animate Stories",
                },
                json=payload,
                timeout=60,
            )
            resp.raise_for_status()
            return resp.json()["choices"][0]["message"]["content"]
        except Exception as exc:
            last_err = exc
    raise RuntimeError(f"OpenRouter failed: {last_err}")


PROVIDERS = {
    "groq": _call_groq,
    "gemini": _call_gemini,
    "openrouter": _call_openrouter,
}


def generate_text(prompt: str, system: str = "You are a helpful creative writer.", json_mode: bool = False) -> tuple[str, str]:
    """
    Returns (response_text, provider_used).
    Automatically falls back across configured free providers.
    """
    order_raw = os.getenv("LLM_PROVIDER_ORDER", "groq,gemini,openrouter")
    order = [p.strip().lower() for p in order_raw.split(",") if p.strip() in PROVIDERS]

    errors = []
    for name in order:
        try:
            text = PROVIDERS[name](prompt, system, json_mode)
            return text, name
        except Exception as exc:
            errors.append(f"{name}: {exc}")

    raise RuntimeError(
        "No free LLM provider succeeded. Add at least one free key in .env "
        "(GROQ_API_KEY, GEMINI_API_KEY, or OPENROUTER_API_KEY).\n"
        + "\n".join(errors)
    )


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description="Test the free multi-provider LLM router")
    parser.add_argument("--prompt", required=True, help="Prompt to send")
    parser.add_argument("--json", action="store_true", help="Request JSON output")
    args = parser.parse_args()

    out, provider = generate_text(args.prompt, json_mode=args.json)
    print(f"[Provider used: {provider}]\n")
    print(out)
