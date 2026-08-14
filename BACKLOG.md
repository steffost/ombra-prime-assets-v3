# BACKLOG — Saker vi vill lägga till

> **Syfte:** Framåtblickande lista över förbättringar, ideér och TODOs
> som inte akut behöver fixas men som vi vill komma ihåg.
>
> **Skild från DEVLOG.md:** DEVLOG är historisk (vad som HÄNDE),
> BACKLOG är framåtblickande (vad vi VILL GÖRA).
>
> **Underhåll:** Lägg till nya punkter i slutet, prioritera om vid behov.

---

## 🔥 Hög prioritet (påverkar vardagen direkt)

### [BACKLOG-001] Cleanup av duplicates i `assets/`
- **Status:** Ej påbörjat
- **Beskrivning:** 105 duplicerade binärfiler
  (`*_photo.png`, `*_wireframe.png`, `*_audio.mp3`) i repot är
  onödiga — `presentation.html` är self-contained med base64.
- **Besparing:** ~176.5 MB → mycket snabbare Pages-byggen
  (visat idag: 364s → 94s med bara SmokeTest som test)
- **Verktyg som behöver återskapas:** `scripts/cleanup-duplicates.js`
  (fanns tillfälligt 2026-08-13, raderades vid rollback)
- **Kräver:** Mr. S:s explicita OK innan radering

### [BACKLOG-002] Fixa URL-mönster `/assets/assets/` → `/assets/`
- **Status:** Ej påbörjat
- **Problem:** Deploy-scriptet pushar till subfolder `assets/<name>.html`,
  repot heter redan `assets`, så publika URL:en blir `…/assets/assets/X.html`
  istället för `…/assets/X.html`.
- **Alternativ:**
  - **A)** Ta bort `assets/`-prefixet i `src/steps/08-deploy.js` (rad 35-39)
    - Rent slutläge, men bryter alla gamla bookmarks
  - **B)** Lägg till en `_redirects`-fil i repot
    - Gamla URL:er fortsätter funka, ny logik är frivillig
- **Rekommendation:** B (mjuk övergång)

### [BACKLOG-003] Custom domain-arkitektur
- **Status:** Ej påbörjat
- **Problem:** `cname=ombraprime.com` ligger på user-page-repot
  (`steffost/steffost.github.io`), INTE på assets-repot
  (`steffost/assets`). Det gör routningen tvetydig.
- **Alternativ:**
  - **A)** Flytta cname från user-page till assets-repot
    - `/assets/X.html` funkar direkt
    - Men user-page-repot måste hittar ny hemvist (eller peka om)
  - **B)** Subdomän `assets.ombraprime.com` → assets-repot
    - Båda kan leva, kräver DNS-CNAME + GitHub Pages-inställning
  - **C)** Git submodule i user-page
    - Elegant men komplext
- **Rekommendation:** B (subdomän, minst disruption)

---

## 🟡 Mellan prioritet (förbättringar)

### [BACKLOG-004] Permanent `html-only-deploy.js`
- **Status:** Ej påbörjat
- **Beskrivning:** Återintroducera scriptet från 2026-08-13 som
  pushar BARA `presentation.html` (skippar png/mp3-duplicates).
  Skulle ge direkt 4× snabbare builds för framtida deploys.
- **Trade-off mot BACKLOG-001:** Om vi väljer att lösa 001 (rensa
  gamla duplicates) blir 004 mindre kritisk — men bra att ha ändå.

### [BACKLOG-005] ElevenLabs credits-nivå / fallback-prioritet
- **Status:** Måste diskuteras med Mr. S
- **Beskrivning:** ElevenLabs-kontot har slut på credits
  (kontot ger 400-felmeddelande). MiniMax TTS-fallback fungerar
  utmärkt. Frågor:
  - Vill vi fylla på ElevenLabs igen (bättre röstkvalitet)?
  - Eller permanent köra MiniMax (gratis)?
  - Ska vi bara dölja felmeddelandet från ElevenLabs-försöket?

---

## 🟢 Låg prioritet / Idéer

### [BACKLOG-006] Asset-thumbnail i library
- **Status:** Idé
- **Beskrivning:** Library-sidan laddar 33+ wireframes à ~1 MB direkt.
  Generera thumbnails (~50-100 KB) för att snabba på första
  paint. Original-wireframes laddar bara on-demand vid hover/click.

### [BACKLOG-007] Pages incremental builds
- **Status:** Idé / undersök
- **Beskrivning:** Pages verkar bygga om hela sajten vid varje deploy,
  även för en-bokstavs-ändringar. Undersök om GitHub Actions kan
  köra inkrementell build med cache för att minska build-tid.

### [BACKLOG-008] Auto-commit av nya assets tillbaka till DEVLOG
- **Status:** Idé
- **Beskrivning:** När en asset deployas, lägg automatiskt till en
  kort entry i DEVLOG.md så historiken underhålls automatiskt.
  Idag är DEVLOG manuellt skrivet.

### [BACKLOG-009] "Continue asset" UI i launcher.js
- **Status:** Delvis klar (finns i `launcher.js::continueAsset`)
- **Beskrivning:** Testa att "fortsätt saknade steg"-flödet i
  terminal-launchern funkar robust. Idag låg det en bra grund
  men jag har inte stresstestat det.

---

## ✅ Avslutade (flyttas hit för historik)

_(Inga än — avsnittet startar när första ärendet stängs)_

---

## 📝 Mall för nya punkter

```markdown
### [BACKLOG-NNN] Kort rubrik
- **Status:** Ej påbörjat / Pågår / Blocked / Klart
- **Beskrivning:** En mening om vad
- **Varför:** Vad löser det / vilket värde
- **Kräver:** Beroenden eller förutsättningar
- **Trade-offs:** Eventuella nackdelar eller alternativ
- **Notering:** Fria rader — länkar, diskussioner, inspiration
```

---

*Skapad: 2026-08-13 efter dagen med Pages-byggfels-debug, routing-upptäckt, och lärorik scare-incident.*
*Senast uppdaterad: 2026-08-13*
