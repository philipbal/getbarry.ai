#!/bin/bash
# Builds Barry.app and installs it to /Applications (or ~/Applications as a fallback).
#   ./build.sh            build + install
#   ./build.sh --no-install
set -euo pipefail
cd "$(dirname "$0")"
BUILD=build; APP="$BUILD/Barry.app"
rm -rf "$APP"; mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"

echo "› Compiling"
swiftc -O -swift-version 5 -target arm64-apple-macos13.0 \
  -framework Cocoa -framework WebKit -framework PDFKit -framework Security -framework UserNotifications -framework EventKit -framework CoreAudio \
  Sources/*.swift -o "$APP/Contents/MacOS/Barry"

echo "› Bundling"
# Shared design tokens (design/DESIGN.md): always bundle the current copy.
if [ -f ../../design/tokens.css ]; then cp ../../design/tokens.css web/tokens.css; fi
cp Info.plist "$APP/Contents/Info.plist"
cp -R web "$APP/Contents/Resources/web"
# Barry's own Google and Microsoft sign-in apps (not in git; see Config/README.md).
for p in google microsoft; do
  if [ -f "Config/$p-oauth.json" ]; then cp "Config/$p-oauth.json" "$APP/Contents/Resources/$p-oauth.json"; echo "  · $p sign-in app included"; fi
done
# Barry's ConnectWise developer Client ID (not in git; see Config/README.md).
if [ -f Config/connectwise.json ]; then cp Config/connectwise.json "$APP/Contents/Resources/connectwise.json"; echo "  · ConnectWise client ID included"; fi
if [ ! -f "$BUILD/AppIcon.icns" ]; then
  ICONSET="$BUILD/AppIcon.iconset"; mkdir -p "$ICONSET"
  swift scripts/make-icon.swift "$BUILD/icon-1024.png"
  for s in 16 32 128 256 512; do
    sips -z $s $s "$BUILD/icon-1024.png" --out "$ICONSET/icon_${s}x${s}.png" >/dev/null
    sips -z $((s*2)) $((s*2)) "$BUILD/icon-1024.png" --out "$ICONSET/icon_${s}x${s}@2x.png" >/dev/null
  done
  iconutil -c icns "$ICONSET" -o "$BUILD/AppIcon.icns"
fi
cp "$BUILD/AppIcon.icns" "$APP/Contents/Resources/AppIcon.icns"

echo "› Signing"
IDENTITY=$(security find-identity -v -p codesigning | awk -F'"' '/Apple Development|Developer ID/{print $2; exit}')
codesign --force --deep --sign "${IDENTITY:--}" "$APP"

if [ "${1:-}" != "--no-install" ]; then
  DEST=/Applications; [ -w "$DEST" ] || DEST="$HOME/Applications"; mkdir -p "$DEST"
  # Never close Barry in the middle of a meeting recording: its file is written every 100 ms.
  MEET_DIR="$HOME/Library/Application Support/Barry/Meetings"
  if pgrep -x Barry >/dev/null && [ -d "$MEET_DIR" ] && [ -n "$(find "$MEET_DIR" -name '*.wav' -mtime -15s 2>/dev/null | head -1)" ]; then
    echo "✗ Barry is recording a meeting. Built $APP but didn't install it; run ./build.sh again after the meeting." >&2
    exit 3
  fi
  pkill -x Barry 2>/dev/null || true
  rm -rf "$DEST/Barry.app"; cp -R "$APP" "$DEST/Barry.app"
  echo "✓ Installed $DEST/Barry.app"
fi
