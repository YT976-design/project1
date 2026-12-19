#!/usr/bin/env sh
# MedNexus one-click start (macOS / Linux). Requires Docker to be running.
set -e
cd "$(dirname "$0")"
command -v docker >/dev/null 2>&1 || { echo "Docker is not installed: https://www.docker.com/products/docker-desktop/"; exit 1; }
[ -f .env ] || { cp .env.example .env; echo "Created .env from .env.example"; }
echo "Building and starting MedNexus (the first run takes several minutes)..."
docker compose up --build -d
echo
echo "MedNexus is starting. Open http://localhost:8081 in 1-2 minutes."
echo "Demo logins: doctor@mednexus.test / staff@mednexus.test  (password: Password123)"
echo "Logs: docker compose logs -f     Stop: docker compose down"
