# 🔄 PIPELINE FLOW — Komplett steg-för-steg

**Senast uppdaterad:** 2026-07-07  
**Testad:** ✅ Ja, Skördarens_Öga skapades komplett

Detta dokument beskriver **exakt** vad som händer när du kör pipelinen, vilka filer som skapas, vart de hamnar, och varför.

---

## 🎯 Översikt

**Input:** En kreativ hint (t.ex. "en liten mekanisk varelse från the_pearl-zonen")
**Output:** En komplett asset med HTML-presentation, färdig att deployas
**Tid:** ~5-8 minuter per asset

---

## 📍 Var ALLT hamnar

**Projektrot:** `~/moltron/projects/ombra-prime-assets-v2/`

```
ombra-prime-assets-v2/
├── .env                       🔐 ALLA API-nycklar (chmod 600)
├── package.json
├── README.md
├── docs/                      📚 Dokumentation
├── src/                       ⚙️ Källkod
│   ├── pipeline.js            🎬 Orchestrator
│   ├── lib/                   🔌 API-wrappers (4 st)
│   ├── steps/                 📋 Pipeline-steg (8 st)
│   └── extract/               📚 World Bible-extraherare (3 st)
├── output/                    ✅ GENERERADE ASSETS (16 MB)
│   └── Skördarens_Öga/        ← Exempel
│       ├── SPEC.txt           (2.3 KB)
│       ├── backstory.txt      (4.2 KB)
│       ├── image_prompt.txt   (1.9 KB)
│       ├── hint.txt           (47 B)
│       ├── asset_image.png    (1.6 MB wireframe)
│       ├── photorealistic.png (1.5 MB)
│       ├── backstory.mp3      (3.7 MB TTS)
│       └── presentation.html  (9.0 MB komplett HTML)
├── staging/                   ⏳ Deploy-mellanlagring
├── world_bible/               🌐 Symlink → global World Bible
└── tests/                     🧪 Tester (tom, för framtida bruk)
```

**Viktigt:** ALLT skapas inom projektet. Inget hamnar utanför.

---

## 🔄 De 11 stegen i detalj

### 📥 INPUT: Hint

```
"en liten mekanisk varelse från the_pearl-zonen"
```

---

### 📜 STEG 1: BACKSTORY

**Fil:** `src/steps/01-backstory.js`
**Läser:** World Bible XML-filer (via `WORLD_BIBLE_DIR` från `.env`)
**AI-anrop:** MiniMax (`src/lib/minimax.js`)
**Prompt till AI:** "Skapa en kreativ backstory med logbook-entry"
**Output:**

```
output/Skördarens_Öga/
├── backstory.txt   ← Logbook-story (4.2 KB)
└── hint.txt        ← Sparar original-hint (47 B)
```

**Asset-namnet** extraheras från AI:ns svar (rad som börjar med `NAME:`).

---

### 📋 STEG 2: SPEC.TXT

**Fil:** `src/steps/02-spec.js`
**Läser:** `output/<name>/backstory.txt`
**AI-anrop:** MiniMax (strukturerad output)
**Output:**

```
output/Skördarens_Öga/
└── SPEC.txt   ← Strukturerad spec (NAMN, SPECS, VISUELL DESIGN, MATERIAL, FUNKTION, HISTORIA)
```

**Exempel på SPEC.txt:**
```
NAME: Skördarens Öga
NICKNAME: "Cultivation Monitor"

SPECS:
- Diameter: 18 cm
- Vikt: 240 gram
- Räckvidd: 12 meter
...

VISUELL DESIGN:
- Sfärisk huvudkropp i titan
- 6 sensorögon i ring
...

MATERIAL:
- Titanlegering
- Myceliumkomposit
...
```

---

### 📝 STEG 3: IMAGE PROMPT

**Fil:** `src/steps/03-image-prompt.js`
**Läser:** `output/<name>/SPEC.txt`
**AI-anrop:** MiniMax
**Output:**

```
output/Skördarens_Öga/
└── image_prompt.txt   ← Detaljerad wireframe-prompt
```

**Prompt-struktur:**
```
Technical wireframe blueprint style:
- Background: dark charcoal, technical grid
- Subject: 3D isometric wireframe, cyan + gold lines
- Subject content: [AI beskriver vad som ska ritas baserat på SPEC]
```

---

### 🖼️ STEG 4: WIREFRAME-BILD

**Fil:** `src/steps/04-wireframe.js`
**Läser:** `output/<name>/image_prompt.txt`
**AI-anrop:** Fal AI `fal-ai/nano-banana-2` (text-to-image)
**Bildstorlek:** 1024×1024 (från `.env`: `IMAGE_SIZE_WIDTH/HEIGHT`)
**Output:**

```
output/Skördarens_Öga/
└── asset_image.png   ← Wireframe (1.6 MB, 1024×1024)
```

**Process:**
1. Skicka prompt till Fal AI
2. Får `request_id` + `status_url`
3. Polling tills status är `COMPLETED`
4. Hämta bild-URL från `response_url`
5. Ladda ner PNG till output/

---

### 🎨 STEG 5: PHOTOREALISTIC

**Fil:** `src/steps/05-photorealistic.js`
**Läser:** `output/<name>/{asset_image.png, SPEC.txt, backstory.txt}`
**AI-anrop 1:** MiniMax (skapa cinematic context-prompt)
**AI-anrop 2:** Fal AI `fal-ai/nano-banana-2/edit` (img2img, strength=0.35)
**Output:**

```
output/Skördarens_Öga/
└── photorealistic.png   ← Photorealistic version (1.5 MB)
```

**Process:**
1. Generera cinematic prompt (kombinerar SPEC + backstory)
2. Skicka wireframe som base64 + prompt till Fal img2img
3. Strength 0.35 = behåller 65% av wireframe-struktur, lägger till 35% realism
4. Ladda ner photorealistic PNG

---

### 🎙️ STEG 6: TTS NARRATION

**Fil:** `src/steps/06-tts.js`
**Läser:** `output/<name>/backstory.txt`
**AI-anrop:** ElevenLabs (`src/lib/elevenlabs.js`)
**Voice:** `EndJAbYxDIXT6vykQlMB` (från `.env`: `DEFAULT_TTS_VOICE` - "The Storyteller")
**Model:** `eleven_turbo_v2` (från `.env`: `DEFAULT_TTS_MODEL`)
**Output:**

```
output/Skördarens_Öga/
└── backstory.mp3   ← TTS narration (3.7 MB)
```

**Process:**
1. Läs backstory
2. Filtrera bort NAME:-metadata
3. Skicka till ElevenLabs (max 5000 tecken)
4. Ladda ner MP3

---

### 📄 STEG 7: HTML-PRESENTATION

**Fil:** `src/steps/07-html.js`
**Läser:** `output/<name>/{SPEC.txt, asset_image.png, photorealistic.png, backstory.mp3, backstory.txt}`
**Output:**

```
output/Skördarens_Öga/
└── presentation.html   ← Komplett HTML (9.0 MB med inbäddade resurser)
```

**Design:**
- Cyber/sci-fi stil med cyan/gold färgschema
- JetBrains Mono + Orbitron fonts
- Wireframe-bild + photorealistic-bild sida vid sida
- SPEC.txt som pre-formatted text
- Backstory som pre-formatted text
- Inbäddad MP3-spelare
- "Back to Asset Registry"-länk

**Varför 9 MB?** Alla bilder och ljud är base64-inkodade inline i HTML:en. Alternativt skulle vi ha separata filer, men inline = en enda fil som är lätt att deploya.

---

### 📤 STEG 8: DEPLOY (inte testad än)

**Fil:** `src/steps/08-deploy.js`
**Pushar till:** `https://github.com/steffost/assets.git` (via `GITHUB_USER/REPO` från `.env`)
**Filer som pushas:**

```
assets/Skördarens_Öga.html              (från presentation.html)
assets/Skördarens_Öga_SPEC.txt          (från SPEC.txt)
assets/Skördarens_Öga_backstory.txt     (från backstory.txt)
assets/Skördarens_Öga_photo.png         (från photorealistic.png)
assets/Skördarens_Öga_wireframe.png     (från asset_image.png)
assets/Skördarens_Öga_audio.mp3         (från backstory.mp3)
```

**Live URL:** `https://steffost.github.io/assets/Skördarens_Öga.html`

**⚠️ Inte testad än.** Gamla git remote URL har utgången token inbakad. Måste köra:
```bash
cd ~/assets && git remote set-url origin https://github.com/steffost/assets.git
```

---

### 📚 STEG 9: WORLD BIBLE — ASSET

**Fil:** `src/extract/extract-asset.js`
**Läser:** `output/<name>/{backstory.txt, SPEC.txt, hint.txt}`
**AI-anrop:** MiniMax (analys → JSON)
**Output:**

```
world_bible/generated_assets.xml   ← Uppdateras med <asset>-tagg
```

**Exempel:**
```xml
<asset id="Skördarens Öga" type="tool" zone="the_pearl">
    <name>Skördarens Öga</name>
    <nickname>Cultivation Monitor</nickname>
    <description>Sensor array for fungal cultivation</description>
    <folder>Skördarens_Öga</folder>
    <characters>
        <character>Ines Holm</character>
    </characters>
    <tags>
        <tag>robotics</tag>
        <tag>agriculture</tag>
    </tags>
    <created>2026-07-07T15:11:00</created>
</asset>
```

---

### 👤 STEG 10: WORLD BIBLE — KARAKTÄRER

**Fil:** `src/extract/extract-character.js`
**Läser:** `output/<name>/backstory.txt`
**AI-anrop:** MiniMax (hitta karaktärer → JSON)
**Output:**

```
world_bible/characters/male/generated_characters_male.xml    ← Män
world_bible/characters/female/generated_characters_female.xml ← Kvinnor
world_bible/characters/robots/generated_characters_robots.xml ← Robotar/AIs
```

**Exempel:** Skördarens_Öga gav 4 karaktärer:
- Ines Holm (male, logbook-keeper)
- Skördarens Öga (robots, monitoring robot)
- Ljusmoder (robots, ship's lighting AI)
- The Heart (robots, ship's central entity)

---

### ⚗️ STEG 11: WORLD BIBLE — MATERIAL

**Fil:** `src/extract/extract-material.js`
**Läser:** `output/<name>/{SPEC.txt, backstory.txt}`
**AI-anrop:** MiniMax (identifiera material → JSON)
**Output:**

```
world_bible/materials.xml   ← Uppdateras med <material>-taggar
```

**Exempel:** Skördarens_Öga gav 7 nya material:
- Myceliumkomposit (organic)
- Titanlegering (metal)
- Obsidian (crystal)
- Syntetisk korund (crystal)
- Organisk energi-membran (organic)
- Organisk neuralmatris (composite)
- Komprimerad hyf (organic)

---

## 📊 Statistik för Skördarens_Öga

| Mätning | Värde |
|---------|-------|
| Total körtid | ~7 minuter |
| API-anrop | 11 (5× MiniMax, 2× Fal, 1× ElevenLabs, 3× extract) |
| Output-filer | 8 |
| Total storlek | 16 MB |
| World Bible-tillägg | 1 asset, 4 karaktärer, 7 material |

---

## 🔐 Hemligheter & säkerhet

**Alla nycklar i `.env` (chmod 600):**
- `MINIMAX_API_KEY` — text/analys
- `FAL_KEY` — bilder
- `ELEVENLABS_API_KEY` — TTS
- `GITHUB_TOKEN` — deploy

**Inga hårdkodade nycklar i någon fil.**

Se `docs/TOKEN_REGISTRY.md` för förnyelseinfo.

---

## 🔄 Dataflöde (visualisering)

```
HINT
  ↓
[01] Backstory ← World Bible (XML)
  ↓ backstory.txt
[02] SPEC
  ↓ SPEC.txt
[03] Image Prompt
  ↓ image_prompt.txt
[04] Wireframe → Fal AI
  ↓ asset_image.png
[05] Photorealistic ← SPEC + backstory, → Fal img2img
  ↓ photorealistic.png
[06] TTS → ElevenLabs
  ↓ backstory.mp3
[07] HTML ← alla ovanstående
  ↓ presentation.html
[08] Deploy → GitHub Pages ← .env (GITHUB_TOKEN)
  ↓
[09] Extract Asset → world_bible/generated_assets.xml
[10] Extract Characters → world_bible/characters/{...}.xml
[11] Extract Materials → world_bible/materials.xml
```

---

## 🛠️ Felsökning

| Problem | Lösning |
|---------|---------|
| `MINIMAX_API_KEY not found` | Kolla `.env`, kör `chmod 600 .env` |
| `Fal AI parse error: 404` | Kolla att endpoint heter `fal-ai/...` (med prefix) |
| `image_urls required` | Fal img2img vill ha `image_urls: [...]` (array), inte `image_url` |
| `Cannot read 'push' of undefined` | Section-namn i SPEC matchar inte - uppdatera `SECTION_MAP` i `03-image-prompt.js` |
| GitHub-deploy misslyckas | Fixa git remote URL (utan token) och/eller uppdatera `GITHUB_TOKEN` i `.env` |

---

## 🎯 Nästa steg

1. ✅ **Fixa git remote URL** — ta bort inbakad token
2. ✅ **Testa deploy** — kör steg 8 med nya token
3. 🔄 **Migrera gamla assets** — kopiera `~/.openclaw/workspace/ombra_output/` hit
4. 🧪 **Lägg till tester** — `tests/` med fixtures
5. 📦 **Backup-script** — uppdatera backup.sh att inkludera `.env` säkert

---

*Senast testad: 2026-07-07 med Skördarens_Öga*
*Författare: Oris Grimace 🌌*