#!/usr/bin/env bash
# usage: ./start.sh

set -euo pipefail

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo ">>> checking docker engine..."
if ! docker info >/dev/null 2>&1; then
  echo "!! docker is not running."
  echo "   open docker desktop, wait until it finishes starting, then rerun ./start.sh"
  exit 1
fi

echo ">>> starting docker compose services (db, etc)..."
cd "$PROJECT_ROOT"
docker compose up -d

echo
echo ">>> docker compose services:"
docker compose ps

echo
echo ">>> starting next.js dev server (pnpm dev)..."
echo "    (ctrl+c here will stop the dev server but leave postgres running in docker)"
echo

pnpm dev
