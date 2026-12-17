"""Checks spoken clips with a separate speech recogniser, comparing sounds and tones rather than characters.
Usage: check-voice.py <paraformer folder> <lines.json> <folder of wavs> [more folders]"""
import sys, json, os, wave, re
import numpy as np, sherpa_onnx as so
from pypinyin import lazy_pinyin, Style
asr, spec, *dirs = sys.argv[1:]; lines = json.load(open(spec))
rec = so.OfflineRecognizer.from_paraformer(paraformer=f"{asr}/model.int8.onnx", tokens=f"{asr}/tokens.txt", num_threads=2)
clean = lambda t: re.sub(r"[^\u4e00-\u9fff]", "", t)
sound = lambda t: " ".join(lazy_pinyin(clean(t), style=Style.TONE3, neutral_tone_with_five=True))
for d in dirs:
    bad, n = [], 0
    for name, l in lines.items():
        f = f"{d}/{name}.wav"
        if not l.get("check", True) or not os.path.exists(f): continue
        with wave.open(f) as w: rate = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), "<i2").astype(np.float32) / 32768
        s = rec.create_stream(); s.accept_waveform(rate, np.concatenate([np.zeros(rate // 5, np.float32), x, np.zeros(rate // 5, np.float32)])); rec.decode_stream(s); n += 1
        if sound(s.result.text) != sound(l["zh"]): bad.append(f"{name}: {clean(l['zh'])} > {clean(s.result.text)}")
    print(f"{os.path.basename(d)}: {n-len(bad)}/{n} match.", "; ".join(bad))
