#!/bin/bash

# Debug script para testar list_stash_tabs
# Use: ./debug-stash-tabs.sh "seu_nick" "sua_liga"

NICK="${1:-}"
LEAGUE="${2:-}"

if [ -z "$NICK" ] || [ -z "$LEAGUE" ]; then
  echo "Usage: ./debug-stash-tabs.sh <NICK> <LEAGUE>"
  echo "Example: ./debug-stash-tabs.sh MyCharacter Standard"
  exit 1
fi

. "$HOME/.cargo/env"

cd "$(dirname "$0")/src-tauri"

RUST_LOG=debug cargo run --bin app --no-default-features --color always 2>&1 | grep -E "Fetching stash tabs|X-Rate-Limit|status|error"
