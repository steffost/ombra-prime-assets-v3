# 📋 Plan — Imorgon (2026-08-14)

> Skapad efter dagens debugging-session (sent 2026-08-13 → tidig 2026-08-14).
> Avsedd som startpunkt för färskt bygge av asset-deploy-delen av kedjan.

## 🎯 Mål

**Bygga om Steg 8 (Deploy) + Steg 10 (Update-index) + Library-rendering från grunden.**

Dagens debugging visade att befintlig kod har hål som inte fångas av dokumentationen. Vi behöver:
- En deploy-policy som matchar dokumenterad design (med rimlig storlek)
- En library-renderingen som inte 404:ar på bilder
- En Pages-deploy som inte kraschar

## 🧱 Scope

### IN scope (förnya)
1. **Deploy-policy:** Pusha ENBART `presentation.html` + `photorealistic.png` (2 filer/asset, inte 6)
   - presentation.html = asset-sidan (self-contained, allt inbakad som base64)
   - photorealistic.png = library-thumbnail (~1 MB showcase-bild)
2. **Library-rendering:** `<img src="${asset.photo}">` ska peka på deployerad `photorealistic.png`
3. **Test med Mira Solheim** som första push (sparad lokalt)
4. **Pages-status:** Verifiera att builds går igenom (inte "Page build failed.")

### OUT of scope (rör INTE)
- ❌ Library med 33 befintliga assets (orörd)
- ❌ Källkods-ändringar förutom deploy-steppet (om inte nödvändigt)
- ❌ World Bible-extrahering (oförändrat)
- ❌ Spec/pipeline cleanup (BACKLOG-punkter skjuts upp)

## 🚀 Plan — steg för steg

### Dag 1: Setup

**Steg 1:** Skapa ny Pages-deploy-target (eller reset befintlig)
- **Alt A:** Skapa nytt GitHub-repo (t.ex. `steffost/ombra-assets-v2`)
- **Alt B:** Reset Pages på `steffost/assets` (Settings → Pages → Disable + Re-enable)

**Val att ta:** Alt B är enklare (~30 s, inget migrationsarbete).

**Steg 2:** Verifiera Pages-inställningar
- Custom domain: `ombraprime.com` ← fortfarande user-page-repot? behöver flyttas?
- `https_enforced`: ska vara true
- `cname`: null på assets-repot (vi vet, bara konfirmera)

### Dag 1: Pipeline-anpassning

**Steg 3:** Modifiera `src/steps/08-deploy.js`:
- Default: enbart presentation.html
- `--with-thumbnail` flagga: även photorealistic.png (till root istället för subfolder)
- Photorealistic ska pushas till `<name>_photo.png` vid repo-root (inte `assets/<name>_photo.png`) → URL:en blir intuitiv

**Steg 4:** Modifiera `src/steps/10-update-index.js`:
- Library-entry pekar på `photo: "<name>_photo.png"` (root, inte `assets/`)
- Ta bort wireframe-URL:er (vi pushar inte wireframes längre)

**Steg 5:** Library-rendering i index.html:
- Behöver uppdateras för att inte 404:a på photorealistic.png
- Mall: `<img class="asset-photo" src="${asset.photo}">`

### Dag 1: Test-deploy

**Steg 6:** Mira Solheim-test:
- Kör `node src/steps/08-deploy.js Mira_Solheim --with-thumbnail` (eller motsvarande flagga)
- Verifiera push:
  - `assets/Mira_Solheim.html` (8.5 MB) ✓
  - `Mira_Solheim_photo.png` (1.4 MB) ✓
- Inga andra 4-filer pushade

**Steg 7:** Verifiera Pages-bygget fungerar
- Pages cdn svarar 200 på photorealistic-URL:en
- Library-kortet visar bilden

**Steg 8:** Lägg till Mira i library:
- Kör steg 10 (eller redigera index.html manuellt)
- Mira dyker upp i library
- Klick → landar på rätt URL

### Dag 2: Förfining (om allt funkar)

**Steg 9:** Cleanup av gamla assets (om tid)
- BACKLOG-001: Radera 105 duplicerade binärer
- BACKLOG-006: Generera thumbnails för library
- Valfritt: BACKLOG-002 routing-fix

## 🔬 Test-kriterier (för att veta om vi är klara)

- [ ] Mira Solheim deployerad med 2 filer (HTML + photorealistic.png)
- [ ] Pages bygger OK (ingen "Page build failed.")
- [ ] `http://ombraprime.com/assets/Mira_Solheim_photo.png` → 200 OK
- [ ] `http://ombraprime.com/assets/assets/Mira_Solheim.html` → 200 OK
- [ ] Library har 34 entries (33 + Mira)
- [ ] Mira-kortet visar photorealistic-bilden

## ❓ Öppna frågor att diskutera imorgon

1. **Nytt repo eller reset Pages på befintligt?**
   - Alt B (reset) snabbare
   - Alt A (nytt repo) renare, men kräver custom-domain setup

2. **Photorealistic-path: root eller subfolder?**
   - Root (`<name>_photo.png`): URL blir intuitiv, men kräver routing-fix
   - Subfolder (`assets/<name>_photo.png`): routing funkar, men URL ful (`/assets/assets/X`)

3. **Varför errorade Pages-byggena ikväll?**
   - Rate-limit? Site-size? Lockout?
   - Behöver felsökas separat

4. **Library-entry pekar fortfarande på `assets/<name>_SPEC.txt`?**
   - Vid HTML-only deploy: filen finns inte
   - Ska vi ta bort SPEC.txt från library-entry också?

## 📁 Filer att röra imorgon

| Fil | Åtgärd |
|---|---|
| `src/steps/08-deploy.js` | Default till 2-filer; ev. flagga `--with-thumbnail` |
| `src/steps/10-update-index.js` | Uppdatera URL-pattern för photo |
| `assets/index.html` (på GitHub) | Verifiera renderAssets-implementation |
| **INGA andra filer** | Rör bara deploy-steget |

## ⚠️ Hård-regler (från dagens lärdomar)

- **Aldrig manuellt editering** av pipeline-output (presentation.html m.fl.) — använd stegen
- **Ett steg i taget** med Mr. S — bekräfta scope innan varje åtgärd
- **Innan deploy:** verifiera att GitHub-state är som Mr. S förväntar
- **Innan lokal ändring:** verifiera att Mr. S OK:ar det
- **Pages-byggen errorar ibland** — vänta eller kolla loggar, debugga inte med deploys

## 🎯 Success criteria för dagen

- ✓ Mira Solheim syns på library med photorealistic-bild
- ✓ Mira-kortet → klick → asset-sida funkar (HTML med inbakade bilder)
- ✓ Pages-byggen slutför (ingen konstant error)
- ✓ Övriga 33 assets orörda i library

Om vi uppnår det → dagen är lyckad.

---

*Skapad: 2026-08-14 00:18 av Oris, på Mr. S:s inrådan*
*Nästa steg: kör Steg 1 (Pages reset) och verifiera att builds funkar*
