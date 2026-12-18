# Tiered Free-to-Optional-Subscription Guide (OmniRoute + Hermes + Free LLM APIs)

Ito ang setup para **makatipid sa paid subscriptions** (Antigravity / Claude Code / Codex) at tuloy-tuloy pa rin ang paggawa ng animated videos kahit maubos ang quota — gamit ang **OmniRoute + Hermes Agent + Free LLM Providers**.

---

## Paano Gumagana ang 3-Tier Setup

1. **Tier 1 — Paid Subscriptions (Optional, Best Quality):**
   - **Antigravity / Claude Code / Codex** — gamitin para sa bagong Remotion animations, visual upgrades, at complex debugging.
2. **Tier 2 — OmniRoute Gateway (`http://localhost:20128/v1`):**
   - Pinagsasama lahat ng **free LLM providers** (Groq, Google AI Studio / Gemini Free, OpenRouter `:free`, NVIDIA NIM) sa iisang local endpoint.
   - Kapag na-rate-limit o naubusan ng free quota ang isang model, **automatic na nagpapalit si OmniRoute** sa kasunod na available free model!
3. **Tier 3 — Hermes Agent + `pipeline/studio_team.py`:**
   - Parehong nakakabit sa **OmniRoute** at parehong nagbabasa ng **`GEMINI.md` / `AGENTS.md` / `memory/genres/*.md`**!

---

## Step 1: I-Install at Patakbuhin si OmniRoute (1 Command)
Sa VS Code terminal:
```powershell
npm.cmd install -g omniroute
omniroute
```
*(O kahit hindi global install: `npx.cmd omniroute`)*

Bubukas ang **OmniRoute Dashboard** sa browser (`http://localhost:20128`):
1. I-add ang free API keys mo mula sa:
   - **Groq** (`console.groq.com/keys`)
   - **Google AI Studio / Gemini Free** (`aistudio.google.com/apikey`)
   - **OpenRouter** (`openrouter.ai/keys` — i-filter lang sa `:free` models!)
   - **NVIDIA NIM** (`build.nvidia.com` — optional free credits)
2. Gumawa ng **Combo / Auto-Route** na puro **free models** (may tool-calling support, hal. Llama 3.3 70B / Gemini 2.5 Flash / Nemotron).

---

## Step 2: I-Connect si Hermes Agent kay OmniRoute
Kapag naubos ang usage ng paid subscriptions mo (o gusto mong free mode):
1. Kopyahin ang `configs/hermes-omniroute/hermes_config.yaml` papunta sa `~/.hermes/config.yaml`.
2. Siguraduhing naka-on si `omniroute` sa isang terminal tab.
3. Patakbuhin si Hermes sa loob ng `C:\crisanimatestories` — automatic na niyang mababasa ang `GEMINI.md` at `memory/STUDIO_MEMORY.md`!

*(Bonus: Pwede mo ring i-point ang **Claude Code** o **Codex CLI** sa `http://localhost:20128/v1` kung gusto mong gamitin si OmniRoute sa loob nila!)*

---

## Step 3: Gamitin sa `studio_team.py` & `story_generator.py`
Hindi mo kailangang baguhin ang code! Automatic na chine-check ng `pipeline/llm_router.py` kung naka-on si **OmniRoute** (`localhost:20128/v1`) — at kung naka-off siya, automatic na magfa-fallback sa direct free keys mo sa `.env` (`Groq → Gemini → NVIDIA → OpenRouter`).

I-check ang status ng lahat ng providers anytime:
```powershell
python pipeline/llm_router.py --status
```
