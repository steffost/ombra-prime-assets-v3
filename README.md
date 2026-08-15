# 🌌 Ombra Prime Asset Generator v3

**Version:** 3.0.0  
**Skapad:** 2026-08-14 (kopierad från v2 som mall)  
**Skapad av:** Mr. Splendid & Oris Grimace  

> **🔗 GitHub-repo:** https://github.com/steffost/ombra-prime-assets-v3
> **📦 Lokal katalog:** `~/moltron/projects/ombra-prime-assets-v3/`
> **🌐 Live URL:** https://steffost.github.io/ombra-prime-assets-v3/
> **🚀 Status:** Aktivt under utveckling (2026-08-14)

Detta är **version 3** av Ombra Prime Asset Generator — byggd från v2-mallen men med helt ny deploy-arkitektur (Alt C: HTML-only push, base64 thumbnails i library).

**V3-arkitektur (2026-08-15 → v3.0.1):**
v3 deployar **samma struktur som v2** — separata filer i `assets/`:

```
assets/
├── Mira_Solheim.html           ← self-contained presentation (med base64 inline)
├── Mira_Solheim_photo.png      ← library-thumbnail (visas i grid)
├── Mira_Solheim_wireframe.png  ← wireframe (visas i presentation)
├── Mira_Solheim_audio.mp3      ← TTS narration
├── Mira_Solheim_SPEC.txt       ← specifikation
├── Mira_Solheim_backstory.txt  ← komplett backstory
└── ...
```

Library `index.html` använder **samma sci-fi grid-design som v2** (JetBrains Mono + Orbitron, cyan/guld, hörnhörn, scanlines, asset-cards med hover-glow).

**Beslut 2026-08-15:** Den tidigare "HTML-only base64"-arkitekturen övergavs till förmån för v2-stilen — separata PNG-thumbnails är mindre HTML, bättre PageSpeed, och library-korten kan visa bilderna utan att rendera hela 11 MB self-contained HTML.

**Samma som v2:**
- Allt i en projektmapp (modulär, säker)
- Central `.env` med API-nycklar
- 12-stegs pipeline (auto-deploy + auto-index-uppdatering)
- TTS-längd 3500 tecken (~3 min, smart-cut)
- 72 material-bibliotek

**För att fortsätta jobba med projektet:** Se [docs/SETUP.md](docs/SETUP.md)
- 📓 Problem, lösningar, lärdomar: [DEVLOG.md](DEVLOG.md)
- 📋 Pre-launch plan: [plan.md](plan.md)

---

## 🚀 Snabbstart

### 🎯 Tre sätt att köra

```bash
cd ~/moltron/projects/ombra-prime-assets-v2
./run.sh
```

Du får en meny med 3 val:

1. **🌐 Webb-UI** (rekommenderat för nybörjare)
   - Öppnar `http://localhost:3456` i din browser
   - Skriv in hint, klicka "Generate"
   - Se progress för alla 12 steg live

2. **💻 Terminal-launcher**
   - Interaktiv CLI i terminalen
   - Skriv in hint, allt körs automatiskt

3. **🚀 Snabbkör**
   - Skriv hint som argument: `./run.sh hint "a quantum compass"`
   - Kör pipelinen och avsluta

### ⌨️ Direkt (icke-interaktivt)

```bash
node src/pipeline.js "en farkost som svävar över vatten"
```

### ⌨️ Direkt (icke-interaktivt)

```bash
cd ~/moltron/projects/ombra-prime-assets-v2
node src/pipeline.js "en farkost som svävar över vatten"
```

## 📋 Vad som händer (12 steg)

1. 📜 Backstory skapas via MiniMax AI
2. 📋 Teknisk SPEC.txt genereras (med material-variation)
3. 📝 Image prompt skapas
4. 🖼️  Wireframe-bild via Fal AI
5. 🎨 Photorealistic version (img2img)
6. 🎙️  TTS-narration via ElevenLabs med **MiniMax-fallback** (se `src/lib/tts.js`)
7. 📄 Komplett HTML-presentation (8 paneler)
8. 📤 Push till GitHub Pages
9. 📚 World Bible: asset-registrering
10. 👤 World Bible: karaktärer
11. ⚗️  World Bible: material
12. 🏛️  Asset library index.html (auto-uppdatering av hub-sidan)

**Flaggor:**
- `--no-tts` - hoppa över TTS (snabbare)
- `--no-deploy` - hoppa över deploy
- `--name="My Asset"` - explicit asset-namn
- `--only=01,02,03` - kör specifika steg

## 🌐 Webb-UI (port 3456)

Starta webb-UI separat:
```bash
node src/ui-server.js
```

Öppna `http://localhost:3456` - du får:
- Textarea för hint
- Klickbar "Generate"-knapp
- Progress-indikator för alla 12 steg
- Direktlänk till färdig HTML på GitHub
- Öppna output-mappen lokalt

---

## 📁 Projektstruktur

```
ombra-prime-assets-v2/
├── .env                       # 🔐 ALLA API-nycklar (chmod 600)
├── .env.example               # Mall utan riktiga nycklar
├── package.json
│
├── src/
│   ├── pipeline.js            # 🎬 Orchestrator
│   ├── steps/                 # 8 steg i ordning
│   │   ├── 01-backstory.js
│   │   ├── 02-spec.js
│   │   ├── 03-image-prompt.js
│   │   ├── 04-wireframe.js
│   │   ├── 05-photorealistic.js
│   │   ├── 06-tts.js
│   │   ├── 07-html.js
│   │   └── 08-deploy.js
│   ├── lib/                   # Återanvändbara API-wrappers
│   │   ├── secrets.js         # ENDA plats som läser .env
│   │   ├── minimax.js         # MiniMax API
│   │   ├── fal.js             # Fal AI (text-to-image + img2img)
│   │   ├── elevenlabs.js      # ElevenLabs TTS
│   │   └── github.js          # GitHub API (deploy)
│   └── extract/               # World Bible-registrering
│       ├── extract-asset.js
│       ├── extract-character.js
│       └── extract-material.js
│
├── output/                    # Genererade assets
│   └── <AssetName>/
│       ├── SPEC.txt
│       ├── backstory.txt
│       ├── image_prompt.txt
│       ├── asset_image.png
│       ├── photorealistic.png
│       ├── backstory.mp3
│       └── presentation.html
│
├── staging/                   # Mellanlagring
├── world_bible/               # Symlink till global World Bible
├── docs/
│   ├── ARCHITECTURE.md
│   ├── TOKEN_REGISTRY.md
│   └── PROJECT_STATUS.md
└── tests/
```

---

## ⚙️ Användning

### Kör hela kedjan

```bash
node src/pipeline.js "<hint>"
```

### Kör med specifika flaggor

```bash
# Utan TTS (snabbare)
node src/pipeline.js "<hint>" --no-tts

# Utan deploy (bara generera lokalt)
node src/pipeline.js "<hint>" --no-deploy

# Kör specifika steg
node src/pipeline.js "<hint>" --only=01,02,03

# Ange asset-namn manuellt
node src/pipeline.js "<hint>" --name="My Vessel"
```

### Kör enskilt steg

Varje steg kan också köras fristående:

```bash
node src/steps/01-backstory.js "<hint>"
node src/steps/02-spec.js "<AssetName>"
node src/steps/04-wireframe.js "<AssetName>"
# etc.
```

---

## 🔐 Hemligheter & konfiguration

**ALLA API-nycklar finns i `.env` (chmod 600).**

Se [TOKEN_REGISTRY.md](docs/TOKEN_REGISTRY.md) för:
- Vilka tjänster som används
- Hur nycklar förnyas
- Var de används i koden

---

## 🆕 Vad är nytt i v2?

| Aspekt | v1 (gammal) | v2 (denna) |
|--------|-------------|------------|
| **Plats** | Utspritt i `~/.openclaw/workspace/skills/` | Allt samlat i en projekt-mapp |
| **API-nycklar** | 6 filer med hårdkodade nycklar | En `.env`, läses av `secrets.js` |
| **GitHub-token** | Inbakad i git remote URL | Läses från `.env` |
| **Struktur** | Platt - alla scripts i samma mapp | Modulär - `steps/`, `lib/`, `extract/` |
| **Output** | Spridd i workspace | Samlad i `output/` |
| **Testbarhet** | Svårt | Modulärt - varje steg är en egen fil |
| **CLI-flaggor** | Inga | `--no-tts`, `--only=...`, `--name=...` |
| **Dokumentation** | Ingen samlad | README, ARCHITECTURE, TOKEN_REGISTRY |

---

## 🛠️ Migration från v1

v1 finns kvar orörd. För att flytta över en asset från v1 till v2:

```bash
# Kopiera asset-mappar från gammalt till nytt
cp -r ~/.openclaw/workspace/ombra_output/<AssetName> \
      ~/moltron/projects/ombra-prime-assets-v2/output/

# Kör om World Bible-extraktion
node src/extract/extract-asset.js <AssetName>
node src/extract/extract-character.js <AssetName>
node src/extract/extract-material.js <AssetName>

# Deploya om (med ny GitHub-token från .env)
node src/steps/08-deploy.js <AssetName>
```

---

## 📚 Mer dokumentation

- [ARCHITECTURE.md](docs/ARCHITECTURE.md) — Design, kedja, datamodell
- [TOKEN_REGISTRY.md](docs/TOKEN_REGISTRY.md) — Alla API-nycklar och tjänster
- [PROJECT_STATUS.md](docs/PROJECT_STATUS.md) — Levande status, kända problem

---

**Författare:** Mr. Splendid & Oris Grimace 🌌
<!-- Senast uppdaterad: 2026-07-07 av Oris -->


<!-- 🧪 Testar branches! Detta ändrades i experiment/playground -->

---

## 🎙️ TTS-skill (nytt 2026-08-12)

Från och med 2026-08-12 har TTS extraherats till en **delad modul** med automatisk fallback.
Innan: varje pipeline (v1, v2) hade sin egen fallback-kod inline.
Nu: **en wrapper** som alla anropar.

### Arkitektur

```
src/lib/elevenlabs.js    ← Low-level ElevenLabs-wrapper (oförändrad)
src/lib/minimax-tts.js   ← Low-level MiniMax TTS-wrapper (NY)
src/lib/tts.js           ← High-level med ElevenLabs → MiniMax fallback (NY)
src/skills/generate-asset-tts.js  ← CLI-entry point (NY)
src/steps/06-tts.js      ← Steg 6 (använder nu src/lib/tts.js)
```

### Fallback-strategi

`src/lib/tts.js::generateTTS(text, outputPath)`:

1. **ElevenLabs** (primär) — bästa kvalitet, "The Storyteller"
2. **MiniMax TTS** (fallback) — triggas vid:
   - 400/401/402/403 (auth, payment, credits)
   - 429 (rate limit)
   - 5xx (serverfel)
   - Nätverksfel (DNS, timeout, connection refused)
   - Strängar som `invalid_api_key`, `quota_exceeded`, `out of credits`
3. Kastar fel om **båda** misslyckas

### Användning fristående

```bash
# Från projekt-roten:
node src/skills/generate-asset-tts.js output/MyAsset/backstory.txt output/MyAsset/backstory.mp3

# Tvinga MiniMax (skippa ElevenLabs):
node src/skills/generate-asset-tts.js input.txt output.mp3 --prefer=minimax
```

### Användning från andra scripts

```javascript
import { generateTTS } from './lib/tts.js';
const result = await generateTTS(text, '/tmp/out.mp3');
console.log(result.provider);  // 'elevenlabs' eller 'minimax'
```

### Vem anropar den?

| Anropar | Hur |
|---------|-----|
| `src/steps/06-tts.js` (projektets 12-stegs pipeline) | Direkt `import` |
| `generate-ombra-asset` (v1, i `~/.openclaw/workspace/skills/`) | `node src/skills/generate-asset-tts.js ...` |
| `generate-ombra-asset-presentation` (v2, i `~/.openclaw/workspace/skills/`) | `node src/skills/generate-asset-tts.js ...` |

### Test

```bash
echo "Hello from Ombra Prime" > /tmp/test.txt
cd ~/moltron/projects/ombra-prime-assets-v2
node src/skills/generate-asset-tts.js /tmp/test.txt /tmp/test.mp3
# → ElevenLabs misslyckas (eller lyckas) → MiniMax fallback → MP3 skapas
```

