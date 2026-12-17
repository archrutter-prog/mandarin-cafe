"""Makes the sentence clips, and only keeps a clip once a separate speech recogniser hears the right sounds and tones.
Usage: make-voice.py <matcha-icefall-zh-baker folder> <vocos onnx> <paraformer folder> <clips.json> <output folder>
Voice: Matcha-TTS trained on Databaker's CSMSC recordings (non-commercial use). clips.json: name -> {"zh": text, "speed": number}"""
import sys, json, os, re, wave
import numpy as np, sherpa_onnx as so
from pypinyin import lazy_pinyin, Style
tts_dir, vocoder, asr, spec, out = sys.argv[1:6]; os.makedirs(out, exist_ok=True)
tts = so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(num_threads=4, matcha=so.OfflineTtsMatchaModelConfig(
    acoustic_model=f"{tts_dir}/model-steps-3.onnx", vocoder=vocoder, lexicon=f"{tts_dir}/lexicon.txt", tokens=f"{tts_dir}/tokens.txt", dict_dir=f"{tts_dir}/dict"))))
rec = so.OfflineRecognizer.from_paraformer(paraformer=f"{asr}/model.int8.onnx", tokens=f"{asr}/tokens.txt", num_threads=2)
clean = lambda t: re.sub(r"[^\u4e00-\u9fff]", "", t)
sound = lambda t: " ".join(lazy_pinyin(clean(t), style=Style.TONE3, neutral_tone_with_five=True))
def heard(x, rate):
    pad = np.zeros(rate // 4, np.float32); s = rec.create_stream(); s.accept_waveform(rate, np.concatenate([pad, x, pad])); rec.decode_stream(s); return s.result.text
failed = []
for name, c in json.load(open(spec)).items():
    tries = []
    for step in (0, -.04, .04, -.08, .08, -.12, .12, .16):
        a = tts.generate(c["zh"], sid=0, speed=c["speed"] + step); x = np.array(a.samples, np.float32); t = heard(x, a.sample_rate); tries.append((clean(t), x, a.sample_rate, step))
        if sound(t) == sound(c["zh"]): break
    else: failed.append(f"{name} {clean(c['zh'])}: heard " + ", ".join(t[0] or "nothing" for t in tries)); tries = tries[:1]
    _, x, rate, step = tries[-1]
    with wave.open(f"{out}/{name}.wav", "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate); w.writeframes((np.clip(x, -1, 1) * 32767).astype("<i2").tobytes())
    if step: print(f"{name}: passed at speed {c['speed'] + step:.2f}")
print("NOT PASSED:", failed or "none")
