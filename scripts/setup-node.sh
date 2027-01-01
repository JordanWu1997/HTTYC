#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
NODE_DIR="$ROOT/.tools/node"

if [ -x "$NODE_DIR/bin/node" ] && "$NODE_DIR/bin/node" -v >/dev/null 2>&1; then
  echo "Local Node already installed: $("$NODE_DIR/bin/node" -v) (npm $(PATH="$NODE_DIR/bin:$PATH" "$NODE_DIR/bin/npm" -v))"
  exit 0
fi

RAW_ARCH="$(uname -m)"
case "$RAW_ARCH" in
  aarch64|arm64) ARCH="arm64" ;;
  x86_64|amd64) ARCH="x64" ;;
  *)
    echo "Unsupported architecture: $RAW_ARCH" >&2
    exit 1
    ;;
esac

BASE_URL="https://nodejs.org/dist/latest-v22.x"
TMP_DIR="$(mktemp -d /tmp/httyc-node-setup-XXXXXX)"
trap 'rm -rf "$TMP_DIR"' EXIT

echo "Fetching Node.js v22 LTS checksums for linux-${ARCH}..."
curl -fsSL "${BASE_URL}/SHASUMS256.txt" -o "$TMP_DIR/SHASUMS256.txt"

LINE="$(grep -E "  node-v22\.[0-9]+\.[0-9]+-linux-${ARCH}\.tar\.xz$" "$TMP_DIR/SHASUMS256.txt" | head -n 1)"
if [ -z "$LINE" ]; then
  echo "Could not find linux-${ARCH} tar.xz entry in SHASUMS256.txt" >&2
  exit 1
fi

EXPECTED_SHA="$(echo "$LINE" | awk '{print $1}')"
TARBALL="$(echo "$LINE" | awk '{print $2}')"

echo "Downloading ${TARBALL}..."
curl -fsSL "${BASE_URL}/${TARBALL}" -o "$TMP_DIR/${TARBALL}"

echo "Verifying SHA256 checksum..."
ACTUAL_SHA="$(sha256sum "$TMP_DIR/${TARBALL}" | awk '{print $1}')"
if [ "$EXPECTED_SHA" != "$ACTUAL_SHA" ]; then
  echo "Checksum mismatch! expected=$EXPECTED_SHA actual=$ACTUAL_SHA" >&2
  exit 1
fi

echo "Extracting into .tools/node/..."
rm -rf "$NODE_DIR"
mkdir -p "$NODE_DIR"
tar -xJf "$TMP_DIR/${TARBALL}" -C "$NODE_DIR" --strip-components=1

echo "Installed local Node: $("$NODE_DIR/bin/node" -v) (npm $(PATH="$NODE_DIR/bin:$PATH" "$NODE_DIR/bin/npm" -v))"
