# Walkthrough video — reproducible pipeline

The 3½-minute product walkthrough in `help/ovacare-walkthrough.mp4` is generated from the real application, not edited by hand. Every screen is the guest demo (or the mocked sign-up form from `tests/live-smoke.mjs`) filled with fictional data.

| Step | Script | Output |
|---|---|---|
| 1. Capture app states (desktop 1440×810 and phone 390×844, 2× pixel density) | `capture.mjs` | PNG + JSON element boxes per state |
| 2. Narration (Kokoro v1.0 open-weight TTS, voice `af_heart`) | `narrate.py` | one WAV per sentence + `timing.json` |
| 3. Original score and mix (synthesised, ducked ~9 dB under the voice) | `audio.py` | `mix.wav` |
| 4. Compose 1920×1080 frames (camera moves, cursor, highlights, labels, captions) and encode H.264/AAC with a soft English subtitle track | `render.py` | MP4, SRT, VTT, poster, thumbnail, narration script |

The storyboard — narration text, shot order, camera and cursor targets — lives in `storyboard.py`. Edit it and re-run steps 2–4 to change the film.

```bash
# from the repository root
python3 -m http.server 8080 &
npm install --no-save playwright && npx playwright install chromium
node docs/video/capture.mjs /tmp/ova/cap
pip install kokoro-onnx soundfile numpy scipy opencv-python-headless pillow cairocffi cairosvg qrcode
# model files: https://github.com/thewh1teagle/kokoro-onnx/releases (kokoro-v1.0.onnx, voices-v1.0.bin)
python3 docs/video/narrate.py /tmp/ova/work kokoro-v1.0.onnx voices-v1.0.bin
python3 docs/video/audio.py /tmp/ova/work
python3 docs/video/render.py /tmp/ova/cap /tmp/ova/work /tmp/ova/out          # full render (~2.5 min on 2 cores)
python3 docs/video/render.py /tmp/ova/cap /tmp/ova/work /tmp/ova/out --preview 30,60,90   # stills only
cp /tmp/ova/out/ovacare-walkthrough.{mp4,en.vtt} /tmp/ova/out/ovacare-walkthrough-poster.jpg help/
```

Fonts: Inter and Noto Sans Bengali (`@fontsource/noto-sans-bengali`) must be installed for fontconfig.

Checked on 19 December 2026: 1920×1080, 30 fps, 212.8 s, H.264 High + AAC 48 kHz stereo, integrated loudness −16 LUFS, true peak −1.4 dBFS, 43 caption cues; plays in Google Chrome from the Help Center with captions.

`ovacare-walkthrough-narration.md` is the narration script, and `ovacare-walkthrough.en.srt` holds the subtitles. In the script, acronyms and numbers are written out for the voice (for example “P.C.O.S.”, “nine nine nine”), while the subtitles keep the normal spelling.
