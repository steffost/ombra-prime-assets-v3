# 📊 PROJECT STATUS — Ombra Prime Assets v2

**Senast uppdaterad:** 2026-07-07

---

## ✅ Vad som fungerar (klart)

- [x] **Projektstruktur** — Allt samlat i `~/moltron/projects/ombra-prime-assets-v2/`
- [x] **Central `.env`** — Alla 4 API-nycklar på ett ställe
- [x] **`secrets.js` wrapper** — Lazy-loaded, fail-loud
- [x] **API-wrappers** — `minimax.js`, `fal.js`, `elevenlabs.js`, `github.js`
- [x] **8 steg-filer** — `01-backstory` → `08-deploy`
- [x] **3 extract-filer** — asset, character, material
- [x] **`pipeline.js` orchestrator** — Kör hela kedjan
- [x] **CLI-flaggor** — `--no-tts`, `--no-deploy`, `--only=...`, `--name=...`
- [x] **World Bible symlink** — Delad med Room Pipeline
- [x] **Dokumentation** — README, ARCHITECTURE, TOKEN_REGISTRY

---

## 🧪 Att testa (nästa steg)

- [ ] **Kör pipeline mot en hint** — Verifiera att alla 11 steg fungerar
- [ ] **Verifiera GitHub-deploy** — Särskilt viktigt eftersom gamla token är inbakad
- [ ] **Jämför output med v1** — The_Lustral_Bowl ska kunna återskapas
- [ ] **Migrera en befintlig asset** — Kopiera från `~/.openclaw/workspace/ombra_output/`
- [ ] **Test World Bible-extraktion** — Verifiera att XML uppdateras korrekt

---

## 📋 Kända problem

### 🔴 GitHub-token i gammal git remote URL

**Problem:** Den gamla deploy-metoden har GitHub-token inbakad i URL:
```
origin https://ghp_oV…xr5F@github.com/steffost/assets.git
```

**Lösning:** Kör en gång:
```bash
cd ~/assets
git remote set-url origin https://github.com/steffost/assets.git
```

Sen används token från `.env` istället.

### 🟡 Fal AI polyfill — behöver testas

`fal.js` använder native `https`-modulen. Den fungerar med båda endpointsen (text-to-image OCH image-to-image), men är inte testad än med riktig körning.

**Test:** Kör steg 04 mot en befintlig image_prompt.txt

### 🟡 ElevenLabs fallback

`elevenlabs.js` läser `ELEVENLABS_API_KEY` från `.env`. Om den saknas → fail-loud. Inga hårdkodade fallbacks (det var problemet i v1!).

---

## 🔮 Roadmap

### v2.1 (närmaste framtiden)
- [ ] `--batch <hints.txt>` — kör flera hints i rad
- [ ] `--status` — visa senaste körning
- [ ] `--dry-run` — visa vad som WOULD göras

### v2.2
- [ ] `tests/` med fixtures
- [ ] Caching (hoppa över steg om input inte ändrats)
- [ ] Rollback-funktion för deploy

### v3.0 (längre fram)
- [ ] Web UI för kontrollpanel
- [ ] Multi-language support (svenska prompts)
- [ ] Auto-discovery av nya World Bible-sektioner

---

## 📁 Mappstruktur (verifierad 2026-07-07)

```
~/moltron/projects/ombra-prime-assets-v2/
├── .env (chmod 600) ✅
├── .env.example ✅
├── README.md ✅
├── package.json ✅
├── docs/
│   ├── ARCHITECTURE.md ✅
│   ├── PROJECT_STATUS.md (denna) ✅
│   └── TOKEN_REGISTRY.md ✅
├── output/ (tom, väntar på första körning)
├── staging/
├── world_bible → /home/oris/.openclaw/workspace/ombra_world/world_bible
├── src/
│   ├── pipeline.js ✅
│   ├── lib/
│   │   ├── secrets.js ✅
│   │   ├── minimax.js ✅
│   │   ├── fal.js ✅
│   │   ├── elevenlabs.js ✅
│   │   └── github.js ✅
│   ├── steps/
│   │   ├── 01-backstory.js ✅
│   │   ├── 02-spec.js ✅
│   │   ├── 03-image-prompt.js ✅
│   │   ├── 04-wireframe.js ✅
│   │   ├── 05-photorealistic.js ✅
│   │   ├── 06-tts.js ✅
│   │   ├── 07-html.js ✅
│   │   └── 08-deploy.js ✅
│   └── extract/
│       ├── extract-asset.js ✅
│       ├── extract-character.js ✅
│       └── extract-material.js ✅
└── tests/ (tom - kommer i v2.2)
```

**Status: 🟢 Redo för testkörning**

---

## 🎯 Föreslagen nästa åtgärd

```bash
cd ~/moltron/projects/ombra-prime-assets-v2
node src/pipeline.js "en mystisk artefakt från the_pearl-zonen"
```

Förväntad tid: ~5-10 minuter (beroende på Fal AI och ElevenLabs svarstider).

---

*Senast uppdaterad: 2026-07-07 av Oris Grimace*