#!/bin/bash
# Menjalankan Trash Shorting di http://localhost:8000 (macOS / Linux)
cd "$(dirname "$0")"
echo "Trash Shorting -> http://localhost:8000   (Ctrl+C untuk berhenti)"
( sleep 1.5; (command -v open >/dev/null && open http://localhost:8000) || (command -v xdg-open >/dev/null && xdg-open http://localhost:8000) ) &
if command -v python3 >/dev/null; then python3 -m http.server 8000
elif command -v python >/dev/null; then python -m http.server 8000
elif command -v npx >/dev/null; then npx --yes http-server -p 8000
else echo "Python / Node.js tidak ditemukan. Buka index.html langsung di browser."; fi
