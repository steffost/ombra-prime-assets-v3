#!/bin/bash
# run.sh - Starta Ombra Prime Asset Generator v2
# Usage:
#   ./run.sh           # Interaktiv meny: terminal eller webb-UI
#   ./run.sh cli       # Direkt: terminal-launcher
#   ./run.sh web       # Direkt: webb-UI server
#   ./run.sh hint "..." # Kör pipeline direkt med hint

cd "$(dirname "$0")"

case "${1:-menu}" in
    menu)
        echo ""
        echo "╔═══════════════════════════════════════════════════════╗"
        echo "║   OMBRA PRIME ASSET GENERATOR v2                      ║"
        echo "╠═══════════════════════════════════════════════════════╣"
        echo "║                                                       ║"
        echo "║   1) 🌐 Webb-UI  (http://localhost:3456)               ║"
        echo "║   2) 💻 Terminal  (interaktiv)                        ║"
        echo "║   3) 🚀 Snabbkör   (skriv hint som argument)          ║"
        echo "║                                                       ║"
        echo "╚═══════════════════════════════════════════════════════╝"
        echo ""
        read -p "Val [1-3]: " choice
        case $choice in
            1|web) exec node src/ui-server.js ;;
            2|cli|terminal) exec node launcher.js ;;
            3|hint) read -p "💭 Hint: " hint && node src/pipeline.js "$hint" ;;
            *) echo "Ogiltigt val" ;;
        esac
        ;;
    web|ui)
        node src/ui-server.js
        ;;
    cli|terminal)
        node launcher.js
        ;;
    hint)
        shift
        node src/pipeline.js "$@"
        ;;
    *)
        echo "Usage: $0 [menu|web|cli|hint '...']"
        exit 1
        ;;
esac
