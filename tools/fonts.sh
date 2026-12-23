#!/bin/sh
# 화면에 쓰는 글자만 골라 도트 글꼴을 줄인다. 대사를 고친 뒤 한 번 실행한다.
# 필요: npm, pip install fonttools brotli
set -e
cd "$(dirname "$0")/.."
T=$(mktemp -d)
(cd "$T" && npm pack galmuri@2.40.3 --silent >/dev/null && tar xzf galmuri-*.tgz)
cat index.html ui.js data.js > "$T/chars.txt"
printf ' !"#$%%&()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[]abcdefghijklmnopqrstuvwxyz→·…“”‘’〈〉「」『』—−×★' >> "$T/chars.txt"
pyftsubset "$T/package/dist/Galmuri14.ttf" --text-file="$T/chars.txt" --flavor=woff2 --output-file=assets/g14.woff2 --layout-features=''
pyftsubset "$T/package/dist/Galmuri11-Bold.ttf" --text-file="$T/chars.txt" --flavor=woff2 --output-file=assets/g11b.woff2 --layout-features=''
cp "$T"/package/LICENSE* assets/GALMURI-LICENSE.txt 2>/dev/null || cp "$T"/package/ofl.md assets/GALMURI-LICENSE.txt 2>/dev/null || true
rm -rf "$T"
