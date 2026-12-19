# User manuals — reproducible build

`help/OvaCare-User-Manual-EN.pdf` and `help/OvaCare-User-Manual-BN.pdf` are generated from real screenshots of the application (guest demo, fictional data) taken in the matching interface language, so the Bangla manual shows the Bangla interface.

```bash
# from the repository root, with python3 -m http.server 8080 running
node docs/manual/capture-manual.mjs /tmp/ova/man-en en
node docs/manual/capture-manual.mjs /tmp/ova/man-bn bn
node docs/manual/export-help-content.mjs /tmp/ova/help-content.json   # feature steps, FAQ and troubleshooting come from live-help.js
python3 docs/manual/build_manual.py /tmp/ova/man-en /tmp/ova/man-bn /tmp/ova/help-content.json /tmp/ova/manual
cp /tmp/ova/manual/OvaCare-User-Manual-*.pdf help/
```

The feature instructions, FAQ and troubleshooting text are shared with the in-app Help Center (`live-help.js`), so editing them there updates both. Manual-only text (introduction, getting started, example journeys) is in `build_manual.py`.
