#!/usr/bin/env bash
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
mapfile -t files < <( { git diff --name-only; git ls-files --others --exclude-standard; } | sort -u)
msg="$(cat <<'EOF'
feat: add Capacitor client scaffold with notification PoC

Bootstrap the Vite React TypeScript client with Tailwind, daisyUI,
Zustand, Vitest, layered notification PoC, Android project and docs.

Refs #3
EOF
)"
bash .agents/skills/commit-changes/scripts/commit-changes.sh "$msg" "${files[@]}"