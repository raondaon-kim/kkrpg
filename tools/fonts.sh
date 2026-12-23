#!/bin/sh
# 화면에 쓰는 글자만 골라 글꼴을 줄인다. 대사를 고친 뒤 한 번 실행한다.
# 필요: npm, pip install fonttools brotli. 글꼴은 고운바탕(Gowun Batang)과 송명(Song Myung), 둘 다 SIL OFL 1.1
set -e
cd "$(dirname "$0")/.."
T=$(mktemp -d)
(cd "$T" && npm init -y >/dev/null && npm i @fontsource/gowun-batang @fontsource/song-myung --silent >/dev/null)
cat index.html ./*.js > "$T/chars.txt"
printf ' !"#$%%&()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[]abcdefghijklmnopqrstuvwxyz→·…“”‘’〈〉「」『』—−×★' >> "$T/chars.txt"
for p in "gowun-batang 400 gb4" "gowun-batang 700 gb7" "song-myung 400 sm"; do set -- $p
  for s in korean latin; do pyftsubset "$T/node_modules/@fontsource/$1/files/$1-$s-$2-normal.woff2" --text-file="$T/chars.txt" --flavor=woff2 --output-file="assets/font/$3-$s.woff2"; done
done
cp "$T/node_modules/@fontsource/gowun-batang/LICENSE" assets/font/GowunBatang-LICENSE.txt; cp "$T/node_modules/@fontsource/song-myung/LICENSE" assets/font/SongMyung-LICENSE.txt
rm -rf "$T"
