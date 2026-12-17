# Free Voice Cloning Guide (Boses Mo, ₱0 Gastos — Google Colab T4 GPU + Edge TTS + RVC)

Dahil **8 GB RAM + Intel UHD Graphics** ang laptop mo (walang dedicated NVIDIA GPU), huwag natin pahirapan ang laptop sa local RVC training. Gagamitin natin ang **100% LIBRENG NVIDIA T4 GPU ng Google Colab**!

---

## Bakit `Edge TTS + RVC` ang Best Free Method para sa Tagalog & English?
- Ang zero-shot voice cloners (XTTS, F5-TTS) ay madalas may **foreign accent** kapag nagbabasa ng malalim na Tagalog.
- Sa **`Edge TTS + RVC`**:
  1. Si **Edge TTS** (`fil-PH-AngeloNeural` o `en-US-AndrewNeural`) ang nagbibigay ng **100% native pronunciation** at timing.
  2. Si **RVC** naman ang nagpapalit ng boses niya into **EXACTLY YOUR VOICE**!

---

## Step 1: Mag-Record ng 3–5 Minutes na Boses Mo (Isang Beses Lang!)
1. Pumunta sa tahimik na kwarto (patayin muna ang electric fan na nakatutok sa mic).
2. Mag-record ng **3 to 5 minutes** gamit ang cellphone o PC mic (WAV o MP3).
   - Magbasa ng **Tagalog at English storytelling lines** na may normal, malungkot, at nakakakilabot na tono.
3. Linisin agad ang noise/EQ gamit ang FFmpeg sa project mo:
   ```powershell
   ffmpeg -i raw_voice.wav -af "highpass=f=80,afftdn=nf=-25,loudnorm=I=-16:TP=-1.5:LRA=11" my_clean_voice.wav
   ```

---

## Step 2: I-Train ang Voice Model Mo nang LIBRE sa Google Colab (15–20 mins, One-Time)
1. Buksan ang Google Colab (`colab.research.google.com`) → **Runtime → Change runtime type → T4 GPU (Free)**.
2. Gumamit ng open-source **Applio / RVC v2 Colab Notebook** (i-search sa GitHub: `IAHispano/Applio` Colab).
3. I-upload ang `my_clean_voice.wav`, i-set:
   - **Sample Rate:** `40k`
   - **Pitch Extraction:** `rmvpe`
   - **Epochs:** `150`–`250` (sapat na para sa 3–5 min clean audio!)
4. I-save ang na-train na `.pth` at `.index` model files sa Google Drive mo.

---

## Step 3: Gamitin sa Bawat Bagong Episode
1. Gumawa muna ng base Tagalog/English audio dito sa PC:
   ```powershell
   python pipeline/voice_gen.py --episode content/pinoy/horror/ep01-huling-biyahe
   ```
   *(Gagawa ito ng `public/audio/ep01-huling-biyahe.mp3`.)*
2. I-upload ang MP3 sa Colab RVC Inference tab (30 seconds lang!) → i-download ang cloned voice WAV (`ep01_cloned.wav`).
3. Ipasok sa `build_episode.py` para mag-auto-EQ, auto-caption, at mag-render ng **16:9 + 9:16**:
   ```powershell
   python pipeline/build_episode.py --episode content/pinoy/horror/ep01-huling-biyahe --custom-audio ep01_cloned.wav
   ```

---

## Bonus Pro Tip (0-Training & Pinaka-Natural sa Horror/Drama)
Para sa mga **super emotional na plot twist** o **nakakatakot na bulong**, pwede mo ring i-record mismo ang sarili mong boses sa script (3 mins lang!) tapos i-pass directly sa `--custom-audio` — automatic na lilinisin ng FFmpeg at i-sy-sync ng Groq Whisper ang captions mo!
