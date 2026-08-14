# 🔐 TOKEN REGISTRY — Alla API-nycklar i Ombra Prime Assets v2

**Senast uppdaterad:** 2026-07-07

Detta dokument är **kartan över alla hemligheter** som projektet använder. Här kan du se:

- Vilken tjänst
- Vilken nyckel det är
- Var den används (vilken fil)
- Hur du förnyar den
- När den går ut

**Faktiska nyckelvärden finns BARA i `.env` (chmod 600).**

---

## 📋 Översikt

| # | Tjänst | Env-variabel | Används av | Format |
|---|--------|--------------|------------|--------|
| 1 | MiniMax AI | `MINIMAX_API_KEY` | Text, bild, JSON-analys | `sk-cp-...` |
| 2 | Fal AI | `FAL_KEY` | Wireframe + photorealistic | `2d7818e7-...:67c85ef...` |
| 3 | ElevenLabs | `ELEVENLABS_API_KEY` | TTS narration | `00abfb0c...` |
| 4 | GitHub | `GITHUB_TOKEN` | Deploy till Pages | `ghp_...` |

---

## 1️⃣ MiniMax API Key

**Vad:** MiniMax AI API — textgenerering, JSON-analys  
**Env-variabel:** `MINIMAX_API_KEY`  
**Används av:**
- `src/steps/01-backstory.js` (generera logbook-story)
- `src/steps/02-spec.js` (teknisk spec)
- `src/steps/03-image-prompt.js` (wireframe-prompt)
- `src/steps/05-photorealistic.js` (context-prompt)
- `src/extract/extract-asset.js` (analysera → JSON)
- `src/extract/extract-character.js` (hitta karaktärer)
- `src/extract/extract-material.js` (hitta material)

**Hur du förnyar:**
1. Gå till https://api.minimax.io
2. Logga in
3. Skapa ny nyckel
4. Uppdatera `.env`: ändra värdet efter `MINIMAX_API_KEY=`
5. Testa: `node src/lib/minimax.js` (eller kör pipeline)

**Längd:** ~150 tecken  
**Går ut:** Aldrig (om inte återkallad)

---

## 2️⃣ Fal AI Key

**Vad:** Fal AI — bildgenerering (text-to-image och image-to-image)  
**Env-variabel:** `FAL_KEY`  
**Används av:**
- `src/steps/04-wireframe.js` (Fal nano-banana-2, text-to-image)
- `src/steps/05-photorealistic.js` (Fal nano-banana-2/edit, img2img)

**Hur du förnyar:**
1. Gå till https://fal.ai
2. Logga in
3. Gå till Dashboard → API Keys
4. Skapa ny nyckel (eller kopiera befintlig)
5. Uppdatera `.env`: ändra värdet efter `FAL_KEY=`
6. Testa: kör steg 04 mot en befintlig prompt

**Format:** `<key_id>:<secret>`  
**Går ut:** Aldrig (om inte återkallad)

---

## 3️⃣ ElevenLabs API Key

**Vad:** ElevenLabs — text-to-speech narration  
**Env-variabel:** `ELEVENLABS_API_KEY`  
**Används av:**
- `src/steps/06-tts.js`

**Hur du förnyar:**
1. Gå till https://elevenlabs.io
2. Logga in
3. Profile → API Keys
4. Skapa ny nyckel
5. Uppdatera `.env`: ändra värdet efter `ELEVENLABS_API_KEY=`
6. Testa: kör steg 06 mot en befintlig backstory

**Längd:** 64 tecken (hex)  
**Går ut:** Aldrig (om inte återkallad)

---

## 4️⃣ GitHub Personal Access Token

**Vad:** GitHub — push till GitHub Pages  
**Env-variabel:** `GITHUB_TOKEN`  
**Används av:**
- `src/steps/08-deploy.js`

**Hur du förnyar:**
1. Gå till https://github.com/settings/tokens
2. "Generate new token" → **Classic**
3. Scopes: `repo` (full)
4. Expiration: **No expiration** (eller längsta möjliga)
5. Kopiera token (visas bara en gång!)
6. Uppdatera `.env`: ändra värdet efter `GITHUB_TOKEN=`
7. **VIKTIGT:** Ta bort token från git remote URL om den var inbakad:
   ```bash
   cd ~/assets
   git remote set-url origin https://github.com/steffost/assets.git
   # Nu används .env istället
   ```

**Format:** `ghp_...`  
**Går ut:** ⚠️ JA — gamla tokens har expiration. Förnya INNAN den går ut!

---

## 🔄 Förnyelseprocedur (snabbguide)

När en nyckel går ut eller du vill förnya alla i förebyggande syfte:

```bash
# 1. Hämta nya nycklar från respektive tjänst
# 2. Redigera .env
nano ~/moltron/projects/ombra-prime-assets-v2/.env

# 3. Verifiera att allt fungerar
cd ~/moltron/projects/ombra-prime-assets-v2
node src/pipeline.js "test hint" --only=08 --name=TestAsset

# Om deploy fungerar → alla nycklar är OK
```

---

## 🔒 Säkerhet

**Denna fil är offentlig (i Git). Den innehåller INGA faktiska nyckelvärden.**

**`.env` är privat:**
- `chmod 600` (bara ägaren får läsa)
- Aldrig committas till git
- Backup hanteras av `~/.openclaw/workspace/backups/backup.sh` (utanför projektet)

**Om en nyckel läcker:**
1. Återkalla omedelbart hos tjänsten
2. Skapa ny nyckel
3. Uppdatera `.env`
4. Testa
5. Rotera eventuellt även andra nycklar (som försiktighetsåtgärd)

---

## 📅 Förnyelsekalender

| Nyckel | Förnya senast | Kommentar |
|--------|---------------|-----------|
| GitHub token | **Var 90:e dag** (eller aldrig om "No expiration") | Den enda som faktiskt GÅR UT |
| MiniMax | Vid behov | Går inte ut |
| Fal AI | Vid behov | Går inte ut |
| ElevenLabs | Vid behov | Går inte ut |

---

*Senast uppdaterad: 2026-07-07 av Oris Grimace*