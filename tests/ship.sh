#!/bin/bash
# Stamps versions so phones never mix old and new files, looks for things that must not be public, and pushes. usage: tests/ship.sh /path/to/clone "message"
set -e; cd "$(dirname "$0")/.."; for f in js/*.js; do node --check "$f"; done
python3 -I - "$(date +%m%d%H%M%S)" <<'P'
import sys,re,os,json
v=sys.argv[1];s=open('index.html').read();m={f'./js/{f}':f'./js/{f}?v={v}' for f in sorted(os.listdir('js')) if f!='main.js'}
s=re.sub(r'<script type="importmap">.*?</script>\n','',s,flags=re.S);s=re.sub(r'href="style.css[^"]*"',f'href="style.css?v={v}"',s)
s=re.sub(r'<script type="module" src="js/main.js[^"]*">','<script type="importmap">'+json.dumps({'imports':m})+'</script>\n<script type="module" src="js/main.js?v='+v+'">',s);open('index.html','w').write(s)
P
W="${PRIVATE_WORDS:?set PRIVATE_WORDS to a pattern of names and places that must not be in here}"; if grep -rniE "$W" --include='*' . | grep -v '^./.git/'; then echo "PRIVATE WORD FOUND, stopping"; exit 1; fi
C="$1"; git -C "$C" pull -q --rebase 2>/dev/null || true; for f in index.html four.html lines.html style.css manifest.webmanifest package.json README.md database.rules.county.json js tests icons .nojekyll; do rm -rf "${C:?}/${f:?}"; cp -r "$f" "$C/"; done
cd "$C"; git add -A; git commit -qm "$2

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"; git push -q origin HEAD:main; git log -1 --format='%h %an <%ae> %s'
