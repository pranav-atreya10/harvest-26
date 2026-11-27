#!/usr/bin/env bash
# Packs the game into rubber-comeback.zip for uploading to itch.io (index.html at the zip root).
set -e
cd "$(dirname "$0")"
rm -f rubber-comeback.zip
zip -r rubber-comeback.zip index.html lib src -x '*.DS_Store'
echo "Created rubber-comeback.zip"
