#!/bin/bash
# Deploys dist/ to Cloudflare Pages (project "corpus"). Not connected to git: run after every change.
set -euo pipefail
cd "$(dirname "$0")/.."
./scripts/build.sh
npx -y wrangler@3 pages deploy dist --project-name corpus --branch main --commit-dirty=true
