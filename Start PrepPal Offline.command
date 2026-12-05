#!/bin/bash
# PrepPal Hero — offline backup for the live demo (no Wi-Fi needed).
# Double-click this file on a Mac. It serves the site from this folder and
# opens it in your browser. Prep runs in its scripted offline mode.
# Close this window (or press Ctrl+C) to stop.
cd "$(dirname "$0")" || exit 1
PORT=8123
while lsof -i :"$PORT" >/dev/null 2>&1; do PORT=$((PORT + 1)); done
echo "PrepPal Hero offline demo → http://localhost:$PORT/index.html"
(sleep 1 && open "http://localhost:$PORT/index.html") &
exec python3 -m http.server "$PORT" --bind 127.0.0.1
