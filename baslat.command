#!/bin/zsh
# Studio Management UI geliştirme sunucusunu başlatır (npm run dev).
cd "$(dirname "$0")" || exit 1
[ -x node_modules/.bin/vite ] || npm ci
npm run dev
