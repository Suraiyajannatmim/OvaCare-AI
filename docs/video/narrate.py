"""Generate the voiceover with Kokoro (open-weight TTS, Apache-2.0) and a timing file.

Usage: python3 narrate.py <work_dir> <kokoro-v1.0.onnx> <voices-v1.0.bin>
Writes <work>/voice/<scene>-<n>.wav, <work>/timing.json and the narration script/subtitles.
"""
import json, os, sys, re
import numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(__file__))
from storyboard import SCENES

VOICE, SPEED, SR = 'af_heart', 0.96, 24000
GAP, LEAD, TAIL = 0.32, 0.45, 0.65

def main(work, model, voices):
    from kokoro_onnx import Kokoro
    k = Kokoro(model, voices)
    os.makedirs(os.path.join(work, 'voice'), exist_ok=True)
    timing, t = [], 0.0
    for sc in SCENES:
        lead, tail = sc.get('lead', LEAD), sc.get('tail', TAIL)
        start = t
        sentences, cur = [], start + lead
        for i, (shown, spoken) in enumerate(sc['say']):
            path = os.path.join(work, 'voice', f"{sc['id']}-{i}.wav")
            audio, sr = k.create(spoken, voice=VOICE, speed=SPEED, lang='en-us')
            assert sr == SR
            # trim leading/trailing near-silence so gaps are controlled here
            idx = np.where(np.abs(audio) > 0.01)[0]
            audio = audio[max(0, idx[0] - int(0.03 * SR)): idx[-1] + int(0.08 * SR)]
            sf.write(path, audio, SR)
            dur = len(audio) / SR
            sentences.append(dict(text=shown, spoken=spoken, file=path, start=round(cur, 3), dur=round(dur, 3)))
            cur += dur + GAP
        end = cur - GAP + tail
        timing.append(dict(id=sc['id'], start=round(start, 3), end=round(end, 3), sentences=sentences))
        t = end
        print(f"{sc['id']:10s} {end - start:6.2f}s")
    print('total', round(t, 2), 's')
    json.dump(dict(total=t, scenes=timing), open(os.path.join(work, 'timing.json'), 'w'), indent=1)

if __name__ == '__main__':
    main(*sys.argv[1:4])
