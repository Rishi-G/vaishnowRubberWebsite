#!/usr/bin/env bash
# Prepares a GitHub Codespace (or any dev container) to run the site and the CMS. Safe to run again.
#   bash .devcontainer/setup.sh          install, .env, restore uploads   (postCreateCommand)
#   bash .devcontainer/setup.sh --share  make port 3000 public            (postStartCommand)
set -euo pipefail
cd "$(dirname "$0")/.."

if [ "${1:-}" = "--share" ]; then
  # A public port lets anyone with the link open the site and /admin (the admin still needs a login).
  # Best effort: if the codespace's token may not change port visibility, set it by hand in the Ports tab.
  if [ -n "${CODESPACE_NAME:-}" ] && command -v gh >/dev/null; then
    gh codespace ports visibility 3000:public -c "$CODESPACE_NAME" >/dev/null 2>&1 \
      && echo "Port 3000 is public: https://${CODESPACE_NAME}-3000.${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:-app.github.dev}" \
      || echo "Could not make port 3000 public automatically. Ports tab → right-click 3000 → Port Visibility → Public."
  fi
  exit 0
fi

npm ci

# .env is git-ignored: write one with a fresh secret for this codespace.
if [ ! -f .env ]; then
  cp .env.example .env
  sed -i "s|^PAYLOAD_SECRET=.*|PAYLOAD_SECRET=$(openssl rand -hex 32)|" .env
  if [ -n "${CODESPACE_NAME:-}" ]; then
    sed -i "s|^NEXT_PUBLIC_SERVER_URL=.*|NEXT_PUBLIC_SERVER_URL=https://${CODESPACE_NAME}-3000.${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:-app.github.dev}|" .env
  fi
  echo "Wrote .env with a new PAYLOAD_SECRET."
fi

# The CMS serves uploads from media/, which is git-ignored. Every upload in vaishno.db is also in git under
# public/assets (the snapshot copies live in public/assets/uploads), so the folder is rebuilt from there.
mkdir -p media
cp -n public/assets/uploads/* media/ 2>/dev/null || true
find public/assets -type f \( -iname '*.jpg' -o -iname '*.jpeg' -o -iname '*.png' -o -iname '*.webp' \) \
  ! -path 'public/assets/uploads/*' ! -name 'hero-banner.webp' -exec cp -n {} media/ \;
# Two uploads share a file name; the CMS stored the second one as hero-banner-1.webp.
cp -n public/assets/company/hero-banner.webp media/hero-banner.webp
cp -n public/assets/industries/hero-banner.webp media/hero-banner-1.webp
echo "Restored $(ls media | wc -l | tr -d ' ') files into media/."
