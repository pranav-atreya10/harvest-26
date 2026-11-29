#!/usr/bin/env bash
# Packs the game into ghost-run.zip for itch.io (index.html at the top of the zip).
set -e
cd "$(dirname "$0")"
rm -f ghost-run.zip
zip -qr ghost-run.zip index.html lib src -x '*.DS_Store'
echo "Created ghost-run.zip"
