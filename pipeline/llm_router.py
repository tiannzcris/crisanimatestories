"""
Free-First Tiered Multi-Provider LLM Router (pipeline/llm_router.py)

Automatically routes requests across FREE gateways & providers with seamless failover:
  1. OmniRoute Local Gateway (http://localhost:20128/v1) — auto-pools & switches free models!
  2. Groq Free Tier (llama-3.3-70b-versatile — ultra-fast)
  3. Google AI Studio Free Tier (gemini-2.5-flash — strongest natural Tagalog!)
  4. NVIDIA NIM Free Tier (meta/llama-3.3-70b-instruct — generous free credits)
  5. OpenRouter Free Tier (:free models — reliable backup)

Saves your optional paid Antigravity / Claude Code / Codex subscriptions for heavy
animation coding & creative direction!
"""
import os
import requests
from dotenv import load_dotenv

load_dotenv()


def _call_openai_compat(
    base_url: str,
    api_key: str,
    model: str,
    prompt: str,
    system: str,
    json_mode: bool,
    extra_headers: dict | None = None,
    timeout: int = 60,
) -> str:
    url = base_url.rstrip("/") + "/chat/completions"
    headers = {
        "Content-Type": "application/json",
    }
    if api_key:
        headers["Authorization"] = f"Bearer {api_key}"
    if extra_headers:
        headers.update(extra_headers)

    payload: dict = {
        "model": model,
        "messages": [
            {"role": "system", "content": system},
            {"role": "user", "content": prompt},
        ],
        "temperature": 0.75,
    }
    if json_mode:
        payload["response_format"] = {"type": "json_object"}

    resp = requests.post(url, headers=headers, json=payload, timeout=timeout)
    resp.raise_for_status()
    return resp.json()["choices"][0]["message"]["content"]


def _call_omniroute(prompt: str, system: str, json_mode: bool) -> str:
    """
    Calls local OmniRoute gateway (http://localhost:20128/v1) if running.
    OmniRoute handles multi-provider free model rotation & rate-limit failover automatically.
    """
    base_url = os.getenv("OMNIROUTE_BASE_URL", "http://localhost:20128/v1").strip()
    if not base_url:
        raise RuntimeError("OMNIROUTE_BASE_URL disabled")
    api_key = os.getenv("OMNIROUTE_API_KEY", "omniroute-local-key").strip()
    model = os.getenv("OMNIROUTE_MODEL", "auto").strip()
    # Fast connect timeout so if OmniRoute isn't running, we fall back instantly!
    return _call_openai_compat(
        base_url=base_url,
        api_key=api_key,
        model=model,
        prompt=prompt,
        system=system,
        json_mode=json_mode,
        timeout=45,
    )


def _call_groq(prompt: str, system: str, json_mode: bool) -> str:
    api_key = os.getenv("GROQ_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError("GROQ_API_KEY not set")
    model = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")
    return _call_openai_compat(
        base_url="https://api.groq.com/openai/v1",
        api_key=api_key,
        model=model,
        prompt=prompt,
        system=system,
        json_mode=json_mode,
    )


def _call_gemini(prompt: str, system: str, json_mode: bool) -> str:
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError("GEMINI_API_KEY not set")

    model = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"

    gen_config: dict = {"temperature": 0.75}
    if json_mode:
        gen_config["responseMimeType"] = "application/json"

    payload = {
        "system_instruction": {"parts": [{"text": system}]},
        "contents": [{"role": "user", "parts": [{"text": prompt}]}],
        "generationConfig": gen_config,
    }
    resp = requests.post(url, json=payload, timeout=60)
    resp.raise_for_status()
    data = resp.json()
    return data["candidates"][0]["content"]["parts"][0]["text"]


def _call_nvidia_nim(prompt: str, system: str, json_mode: bool) -> str:
    api_key = os.getenv("NVIDIA_NIM_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError("NVIDIA_NIM_API_KEY not set")
    model = os.getenv("NVIDIA_NIM_MODEL", "meta/llama-3.3-70b-instruct")
    return _call_openai_compat(
        base_url="https://integrate.api.nvidia.com/v1",
        api_key=api_key,
        model=model,
        prompt=prompt,
        system=system,
        json_mode=json_mode,
    )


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
            return _call_openai_compat(
                base_url="https://openrouter.ai/api/v1",
                api_key=api_key,
                model=model,
                prompt=prompt,
                system=system,
                json_mode=json_mode,
                extra_headers={
                    "HTTP-Referer": "https://crisanimatestories.local",
                    "X-Title": "Cris Animate Stories",
                },
            )
        except Exception as exc:
            last_err = exc
    raise RuntimeError(f"OpenRouter failed: {last_err}")


PROVIDERS = {
    "omniroute": _call_omniroute,
    "groq": _call_groq,
    "gemini": _call_gemini,
    "nvidia": _call_nvidia_nim,
    "openrouter": _call_openrouter,
}


def generate_text(
    prompt: str,
    system: str = "You are a helpful creative writer.",
    json_mode: bool = False,
    preferred_order: list[str] | None = None,
) -> tuple[str, str]:
    """
    Returns (response_text, provider_used).
    Automatically falls back across OmniRoute + configured free providers.
    """
    if preferred_order:
        order = [p for p in preferred_order if p in PROVIDERS]
    else:
        order_raw = os.getenv("LLM_PROVIDER_ORDER", "omniroute,groq,gemini,nvidia,openrouter")
        order = [p.strip().lower() for p in order_raw.split(",") if p.strip() in PROVIDERS]

    errors = []
    for name in order:
        try:
            text = PROVIDERS[name](prompt, system, json_mode)
            return text, name
        except Exception as exc:
            errors.append(f"{name}: {exc}")

    raise RuntimeError(
        "No free LLM provider succeeded. Start OmniRoute (`npx omniroute`) OR add at least one "
        "free API key in .env (GROQ_API_KEY, GEMINI_API_KEY, NVIDIA_NIM_API_KEY, OPENROUTER_API_KEY).\n"
        + "\n".join(errors)
    )


def check_providers_status() -> dict[str, str]:
    """Quick diagnostic showing which free providers are configured/reachable."""
    status: dict[str, str] = {}
    omni_url = os.getenv("OMNIROUTE_BASE_URL", "http://localhost:20128/v1").strip()
    try:
        r = requests.get(omni_url.rstrip("/") + "/models", timeout=2)
        status["omniroute"] = f"ONLINE ({omni_url})" if r.status_code < 500 else f"ERROR ({r.status_code})"
    except Exception:
        status["omniroute"] = "OFFLINE (start with: npx omniroute)"

    for env_key, label in [
        ("GROQ_API_KEY", "groq"),
        ("GEMINI_API_KEY", "gemini"),
        ("NVIDIA_NIM_API_KEY", "nvidia"),
        ("OPENROUTER_API_KEY", "openrouter"),
    ]:
        status[label] = "CONFIGURED" if os.getenv(env_key, "").strip() else "NOT SET"
    return status


if __name__ == "__main__":
    import argparse
    import json

    parser = argparse.ArgumentParser(description="Test or check the free multi-provider LLM router")
    parser.add_argument("--status", action="store_true", help="Check configured providers & OmniRoute status")
    parser.add_argument("--prompt", help="Prompt to send")
    parser.add_argument("--json", action="store_true", help="Request JSON output")
    args = parser.parse_args()

    if args.status:
        print(json.dumps(check_providers_status(), indent=2))
    elif args.prompt:
        out, provider = generate_text(args.prompt, json_mode=args.json)
        print(f"[Provider used: {provider}]\n")
        print(out)
    else:
        parser.print_help()
