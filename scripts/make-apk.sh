#!/usr/bin/env bash
# Builds dist/SecondBrain-APK-project.zip: the Android project plus index.html with Claude-only features hidden.
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=dist/SecondBrain-APK; rm -rf dist; mkdir -p "$OUT" dist
cp -r apk/. "$OUT"/
mkdir -p "$OUT/app/src/main/assets"
python3 - <<'PY'
s = open('index.html').read()
assert s.count('</head>') == 1
inject = ('<style>.no-ai [data-act=mode][data-v=ask],.no-ai section.ai,.no-ai #trai{display:none!important}</style>\n'
          '<script>document.documentElement.classList.add("no-ai");</script>\n</head>')
open('dist/SecondBrain-APK/app/src/main/assets/index.html', 'w').write(s.replace('</head>', inject))
PY
(cd dist && zip -qr SecondBrain-APK-project.zip SecondBrain-APK)
echo "Created dist/SecondBrain-APK-project.zip. Upload it to a GitHub repo and run the Build APK workflow."
