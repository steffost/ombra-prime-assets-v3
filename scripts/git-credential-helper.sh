#!/bin/bash
# git-credential-helper.sh - Läser GitHub-token från .env i projektmappen
#
# Git anropar detta script med "get" när den behöver credentials.
# Scriptet hittar .env genom att söka uppåt från current working directory.
#
# Användning:
#   git config credential.helper "$(pwd)/scripts/git-credential-helper.sh"
#
# Säkrare än att ha token i remote URL.

ACTION="$1"

if [ "$ACTION" = "get" ]; then
    # Hitta .env genom att söka uppåt
    DIR="$(pwd)"
    while [ "$DIR" != "/" ]; do
        if [ -f "$DIR/.env" ]; then
            TOKEN=$(grep "^GITHUB_TOKEN=" "$DIR/.env" | cut -d= -f2)
            if [ -n "$TOKEN" ]; then
                echo "username=x-access-token"
                echo "password=$TOKEN"
                exit 0
            fi
        fi
        DIR="$(dirname "$DIR")"
    done
    exit 1
fi

# För "store", "erase" - gör ingenting
exit 0
