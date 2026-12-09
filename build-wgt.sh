#!/bin/sh
# Packages the installed Home app (tizen/ + assets/) into a signed build/TvHome.wgt.
# Signing: author cert from `tizenjs create-tizen-cert` kept outside the repo, plus Tizen's public
# SDK distributor cert (what TizenBrew uses for pre-2022 TVs). Keep the same author cert for updates.
set -e
cd "$(dirname "$0")"
CERT=${TIZEN_CERT_DIR:-D:/claudiu/tools/tizen-cert}
rm -rf build/wgt && mkdir -p build/wgt
cp tizen/config.xml tizen/icon.png build/wgt/
cp -r tizen/service assets build/wgt/
OUT="$(pwd)/build/TvHome.wgt"
node tizen/sign.js build/wgt "$OUT" "$CERT/author.p12" "$(cat "$CERT/author.pwd")"
