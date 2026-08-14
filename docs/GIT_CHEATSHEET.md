# Git Cheatsheet - Snabbreferens

## 🔄 Dagligt arbetsflöde (5 kommandon)

```bash
# 1. Se vad som ändrats
git status

# 2. Se exakt vad som ändrats (innan commit)
git diff

# 3. Lägg till filer för commit
git add <fil>           # Specifik fil
git add .                # Alla ändrade filer

# 4. Committa (spara en snapshot)
git commit -m "Beskriv vad du ändrade"

# 5. Se historik
git log --oneline
```

## 🩺 Diagnostik

| Kommando | Vad det gör |
|----------|-------------|
| `git status` | Vilka filer ändrats? |
| `git diff` | Exakt vilka rader ändrats? |
| `git log` | Alla commits (historik) |
| `git log --oneline` | Samma men kompakt |
| `git log --graph` | Visuell gren-struktur |
| `git show <hash>` | Specifik commit i detalj |
| `git blame <fil>` | Vem ändrade vilken rad? |

## ⏪ Ångra misstag

```bash
# Ångra EN OSPARD ändring (för commit)
git checkout -- <fil>

# Ta bort fil från staging (men behåll ändringen)
git restore --staged <fil>

# Ångra senaste commit (BEHÅLL filerna som de var)
git reset --soft HEAD~1

# Ångra senaste commit (RADERA ändringar - FARLIGT!)
git reset --hard HEAD~1
```

## 🌿 Brancher (jobba med flera versioner)

```bash
git branch                    # Lista alla brancher
git branch <namn>             # Skapa ny branch
git checkout <namn>           # Byt till branch
git checkout -b <namn>        # Skapa + byt
git merge <annan-branch>      # Slå ihop
```

## 🌐 Remote (GitHub)

```bash
git remote -v                          # Lista remote-URL:er
git remote add origin <url>            # Lägg till remote
git push -u origin main                # Pusha till GitHub (första gången)
git push                               # Pusha ändringar
git pull                               # Hämta ändringar från GitHub
git clone <url>                        # Ladda ner repo
```

## 🎯 Vanliga scenarion

### "Jag ändrade en fil av misstag och vill ha tillbaka originalet"
```bash
git checkout -- <fil>
```

### "Jag glömde en fil i senaste commit"
```bash
git add <glömd-fil>
git commit --amend --no-edit
```

### "Jag vill se vad som fanns i en gammal version av en fil"
```bash
git show <hash>:<fil>
```

### "Jag vill byta namn på en fil och behålla historiken"
```bash
git mv <gammalt-namn> <nytt-namn>
git commit -m "rename file"
```

## 📋 Commit-meddelanden (best practice)

**Bra:**
- `feat: add TTS length limit`
- `fix: HTML layout broken on mobile`
- `docs: update README with web-UI info`
- `refactor: extract material parsing logic`

**Dåligt:**
- `stuff`
- `asdf`
- `fix`
- `wip`

Prefix som ofta används:
- `feat:` - ny funktion
- `fix:` - buggfix
- `docs:` - dokumentation
- `refactor:` - kod-omstrukturering
- `test:` - tester
- `chore:` - underhåll

## 🛡️ Säkerhet - ALDRIG committa

Lägg till i `.gitignore`:
```
.env              # API-nycklar
node_modules/     # dependencies
output/           # genererade filer
*.log             # loggar
```

**Verifiera INNAN commit:**
```bash
git status        # Kolla att .env INTE listas
git diff --staged # Kolla att inga nycklar syns
```

## 🔗 Snabblänkar

- **Pro Git book** (gratis): https://git-scm.com/book/en/v2
- **Visual Git**: https://learngitbranching.js.org/
- **GitHub Docs**: https://docs.github.com/en
