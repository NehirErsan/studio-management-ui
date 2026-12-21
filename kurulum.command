#!/bin/zsh
# Studio Management UI paketlerini kurar (npm ci).
cd "$(dirname "$0")" || exit 1
echo "Klasör: $(pwd)"
echo "Node sürümü: $(node -v 2>/dev/null || echo 'BULUNAMADI')"
npm ci && echo "\n✅ Kurulum tamam. Şimdi bu klasörde: npm run dev" || echo "\n❌ Kurulum başarısız. Yukarıdaki hatayı Claude'a gönderin."
