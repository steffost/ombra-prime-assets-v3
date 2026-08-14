# 🚀 Kom-igång-guide för Ombra Prime Asset Generator v2

> **Detta projekt är versionshanterat med Git och backas upp på GitHub.**
> **Repo:** https://github.com/steffost/ombra-prime-assets-v2

## 📦 Om projektet

**Ombra Prime Asset Generator v2** är en komplett pipeline som skapar föremål/artefakter till Ombra Prime-universumet - från en kreativ hint till en färdig HTML-sida på GitHub Pages.

**12 steg i pipelinen:** Backstory → SPEC → Image prompt → Wireframe → Photorealistic → TTS → HTML → Deploy → World Bible → Characters → Materials → Asset library index.

## 🆕 Klona repot (för nya utvecklare / om datorn kraschar)

```bash
# Klona repot
git clone https://github.com/steffost/ombra-prime-assets-v2.git
cd ombra-prime-assets-v2

# Installera git credential helper (säker GitHub-auth)
chmod +x scripts/git-credential-helper.sh
git config credential.helper '!./scripts/git-credential-helper.sh'
```

## 🔑 Sätt upp API-nycklar

```bash
# Kopiera mallen
cp .env.example .env

# Redigera och fyll i dina nycklar
nano .env
```

**Du behöver 4 nycklar:**
- `MINIMAX_API_KEY` (från MiniMax)
- `FAL_KEY` (från fal.ai)
- `ELEVENLABS_API_KEY` (från elevenlabs.io)
- `GITHUB_TOKEN` (från github.com/settings/tokens)

**Och en sökväg:**
- `WORLD_BIBLE_DIR` (sökväg till dina World Bible XML-filer)

## 🌐 Sätt upp World Bible

World Bible är en samling XML-filer som AI:n läser för att förstå Ombra Prime-universumet. Två alternativ:

**A) Använd befintlig World Bible (om du har en):**
```bash
# Sätt i .env:
WORLD_BIBLE_DIR=/sökväg/till/din/world_bible
```

**B) Skapa en symlink:**
```bash
ln -s /sökväg/till/world_bible world_bible
```

**C) Klona vår World Bible:**
```bash
# Om du har tillgång till Mr. Splendid's World Bible repo
git clone https://github.com/steffost/ombra-world-bible.git world_bible
```

## ▶️ Kör projektet

```bash
# Starta launchern (interaktiv meny)
./run.sh

# Eller direkt via webb-UI
node src/ui-server.js
# Öppna http://localhost:3456

# Eller direkt via pipeline
node src/pipeline.js "a bioluminescent compass for deep zones"
```

## 🔄 Dagligt workflow med Git

```bash
# Se vad som ändrats
git status

# Se exakt vad som ändrades
git diff

# Spara ändringar
git add .
git commit -m "Beskriv vad du ändrade"

# Skicka till GitHub
git push
```

## 🛡️ Säkerhet

**Aldrig committa:**
- `.env` (API-nycklar) - skyddas av `.gitignore`
- `output/` (genererade assets) - skyddas av `.gitignore`
- `node_modules/` (beroenden) - skyddas av `.gitignore`

**Verifiera att .env INTE är committad:**
```bash
git log --all --full-history -- .env
# Ska ge: inget resultat
```

## 📂 Projektstruktur

```
ombra-prime-assets-v2/
├── .env                       # 🔐 Dina API-nycklar (chmod 600)
├── .env.example               # Mall utan riktiga nycklar
├── .gitignore                 # Skyddar .env, output/, node_modules/
├── README.md                  # Översikt
├── package.json
├── run.sh                     # Starta (meny: webb/terminal/snabbkör)
├── launcher.js                # Interaktiv terminal-launcher
├── world_bible/ → ...         # Symlink till World Bible
│
├── src/
│   ├── pipeline.js            # 12-stegs orchestrator
│   ├── ui-server.js           # Webb-UI (port 3456)
│   ├── lib/                   # API-wrappers (Minimax, Fal, ElevenLabs, GitHub)
│   ├── steps/                 # 12 steg (01-backstory, 02-spec, ..., 10-update-index)
│   └── extract/               # World Bible extractors
│
├── scripts/
│   └── git-credential-helper.sh  # Läser GitHub-token från .env
│
├── docs/                      # Dokumentation
│   ├── SETUP.md               # Den här filen
│   ├── GIT_CHEATSHEET.md      # Git snabbreferens
│   ├── ARCHITECTURE.md
│   ├── PIPELINE_FLOW.md
│   ├── PROJECT_STATUS.md
│   └── TOKEN_REGISTRY.md
│
├── output/                    # Genererade assets (gitignored)
├── staging/                   # Testdata
└── tests/                     # Tester
```

## 🐛 Felsökning

### "Port 3456 is already in use"
```bash
lsof -i :3456          # Hitta vad som använder porten
# Döda processen eller ändra PORT i src/ui-server.js
```

### "GITHUB_TOKEN ogiltig"
1. Gå till https://github.com/settings/tokens
2. Generera ny token (med `repo`-rättigheter)
3. Uppdatera `GITHUB_TOKEN` i `.env`

### "World Bible hittades inte"
Kontrollera att `WORLD_BIBLE_DIR` i `.env` pekar på en mapp med XML-filer.

## 📚 Mer dokumentation

- [GIT_CHEATSHEET.md](GIT_CHEATSHEET.md) - Git snabbreferens
- [ARCHITECTURE.md](ARCHITECTURE.md) - System-arkitektur
- [PIPELINE_FLOW.md](PIPELINE_FLOW.md) - Vad varje steg gör
- [PROJECT_STATUS.md](PROJECT_STATUS.md) - Projekt-status
- [TOKEN_REGISTRY.md](TOKEN_REGISTRY.md) - Vilka tokens som används var

## 🔗 Länkar

- **GitHub-repo:** https://github.com/steffost/ombra-prime-assets-v2
- **World Bible (delad):** `~/.openclaw/workspace/ombra_world/world_bible/`
- **GitHub Pages (deploy-mål):** http://ombraprime.com/assets/

---

*Senast uppdaterad: 2026-07-07 av Oris Grimace*
