# 🏗️ ARCHITECTURE — Ombra Prime Asset Pipeline v2

## Designprinciper

1. **Modulärt** — Varje steg är en egen fil, kan köras fristående
2. **Centralt** — Alla hemligheter i `.env`, läses av `lib/secrets.js`
3. **Explicit** — Inga magiska konstanter, allt synligt i kod
4. **Fail-loud** — Saknade nycklar/filer ger tydliga fel
5. **Repeterbart** — Kör om hela kedjan från en hint, deterministiskt

---

## 🔄 Dataflöde

```
┌────────────────────────────────────────────────────────────────┐
│                  INPUT: hint (sträng)                          │
│              "en farkost som svävar över vatten"                │
└────────────────────────────┬───────────────────────────────────┘
                             ↓
┌────────────────────────────────────────────────────────────────┐
│  STEP 01: BACKSTORY                                           │
│  - src/steps/01-backstory.js                                  │
│  - Input: hint + World Bible XML                              │
│  - AI: MiniMax (claude-3-5-sonnet)                            │
│  - Output: output/<Name>/backstory.txt + hint.txt             │
└────────────────────────────┬───────────────────────────────────┘
                             ↓
┌────────────────────────────────────────────────────────────────┐
│  STEP 02: SPEC                                                │
│  - src/steps/02-spec.js                                       │
│  - Input: backstory.txt                                       │
│  - AI: MiniMax                                                │
│  - Output: output/<Name>/SPEC.txt (NAME, SPECS, VISUELL...)   │
└────────────────────────────┬───────────────────────────────────┘
                             ↓
┌────────────────────────────────────────────────────────────────┐
│  STEP 03: IMAGE PROMPT                                        │
│  - src/steps/03-image-prompt.js                               │
│  - Input: SPEC.txt                                            │
│  - Parsar SPEC → faktas                                       │
│  - AI: MiniMax skapar wireframe-prompt                        │
│  - Output: output/<Name>/image_prompt.txt                     │
└────────────────────────────┬───────────────────────────────────┘
                             ↓
┌────────────────────────────────────────────────────────────────┐
│  STEP 04: WIREFRAME-IMAGE                                     │
│  - src/steps/04-wireframe.js                                  │
│  - Input: image_prompt.txt                                    │
│  - AI: Fal AI (nano-banana-2, text-to-image)                  │
│  - Output: output/<Name>/asset_image.png (1024x1024)          │
└────────────────────────────┬───────────────────────────────────┘
                             ↓
┌────────────────────────────────────────────────────────────────┐
│  STEP 05: PHOTOREALISTIC                                      │
│  - src/steps/05-photorealistic.js                             │
│  - Input: wireframe + SPEC + backstory                        │
│  - AI: MiniMax skapar context-prompt                          │
│  - AI: Fal AI (nano-banana-2/edit, img2img, strength=0.35)    │
│  - Output: output/<Name>/photorealistic.png                   │
└────────────────────────────┬───────────────────────────────────┘
                             ↓
┌────────────────────────────────────────────────────────────────┐
│  STEP 06: TTS NARRATION                                       │
│  - src/steps/06-tts.js                                        │
│  - Input: backstory.txt (rensad från metadata)                 │
│  - AI: ElevenLabs (eleven_turbo_v2, custom voice)             │
│  - Output: output/<Name>/backstory.mp3                        │
└────────────────────────────┬───────────────────────────────────┘
                             ↓
┌────────────────────────────────────────────────────────────────┐
│  STEP 07: HTML-PRESENTATION                                  │
│  - src/steps/07-html.js                                       │
│  - Input: SPEC + wireframe + photo + audio + backstory        │
│  - Bygger komplett HTML med inbäddade base64-resurser        │
│  - Output: output/<Name>/presentation.html                    │
└────────────────────────────┬───────────────────────────────────┘
                             ↓
┌────────────────────────────────────────────────────────────────┐
│  STEP 08: DEPLOY                                             │
│  - src/steps/08-deploy.js                                     │
│  - Input: alla filer i output/<Name>/                         │
│  - Pushar via GitHub API till steffost/assets                 │
│  - Output: Uppdaterad GitHub Pages site                       │
│           https://steffost.github.io/assets/                  │
└────────────────────────────┬───────────────────────────────────┘
                             ↓
┌────────────────────────────────────────────────────────────────┐
│  STEPS 09-11: WORLD BIBLE EXTRAKTION                         │
│  - src/extract/extract-asset.js       → generated_assets.xml │
│  - src/extract/extract-character.js   → characters/{...}.xml │
│  - src/extract/extract-material.js    → materials.xml        │
│  - AI: MiniMax (analys + JSON-extraktion)                     │
│  - Output: Uppdaterad World Bible (delad med Room Pipeline)   │
└────────────────────────────────────────────────────────────────┘
```

---

## 🔌 API-integration

| Tjänst | Modell/Endpoint | Wrapper | Används av |
|--------|-----------------|---------|------------|
| MiniMax | claude-3-5-sonnet (anthropic/v1/messages) | `lib/minimax.js` | Steg 01, 02, 03, 05, 09, 10, 11 |
| Fal AI | nano-banana-2 (text-to-image) | `lib/fal.js` | Steg 04 |
| Fal AI | nano-banana-2/edit (image-to-image) | `lib/fal.js` | Steg 05 |
| ElevenLabs | eleven_turbo_v2 (text-to-speech) | `lib/elevenlabs.js` | Steg 06 |
| GitHub | REST API v3 | `lib/github.js` | Steg 08 |

---

## 🔐 Hemlighetsflöde

```
.env (chmod 600)
    ↓
src/lib/secrets.js
    ├─ get(key)         → returnerar undefined om saknas
    ├─ require(key)     → kastar fel om saknas
    └─ keysStatus()     → diagnostik (vilka är satta?)
         ↓
   alla andra moduler importerar { get, require } från secrets.js
```

**Ingen annan fil läser `.env` direkt.** Detta är en designprincip.

---

## 📦 Beroenden

Endast en extern npm-dependency:
- `@fal-ai/serverless-client` (för Fal AI-integration, om vi vill byta från rå HTTP)

Allt annat använder Node.js inbyggda moduler:
- `fs`, `path`, `https`, `child_process`, `url`

**Varför så få beroenden?**
- Mindre attack surface
- Inga versionskonflikter
- Lättare att underhålla

---

## 🧪 Testbarhet

Varje steg kan köras fristående, givet att föregående steg har producerat sina filer:

```bash
# Bara steg 1
node src/steps/01-backstory.js "en farkost"

# Steg 4 mot en befintlig prompt
node src/steps/04-wireframe.js MyAsset
```

För full testning, se `tests/` (kommer i framtida version).

---

## 🔄 Framtida förbättringar (v2.1+)

- [ ] `--batch` — kör flera hints i rad
- [ ] `--dry-run` — visa vad som WOULD göras utan API-anrop
- [ ] `--status` — visa senaste pipeline-körning
- [ ] Caching — hoppa över steg om input inte ändrats
- [ ] Rollback — ångra senaste deploy
- [ ] `tests/` — automatiska tester mot fixtures
- [ ] Web UI — interaktiv kontrollpanel

---

*Senast uppdaterad: 2026-07-07*