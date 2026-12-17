/* Finds the tune (pitch) of a short recording and compares it with an example.
   Works in the page and in node, so tools/test-tune.mjs can measure how often it is right. */
const TUNE = (() => {
  const HOP = 0.01, WIN = 0.032, RULE = {dip: .8, rise: 1.6, clear: 2.5, fall: 2, low: -3, high: 2.2};
  const med = a => a.length ? [...a].sort((p, q) => p - q)[a.length >> 1] : NaN;

  // Returns one value per 10 ms: pitch in semitones, or null where there is no voice.
  function pitch(x, rate) {
    const k = Math.max(1, Math.round(rate / 11025)), R = rate / k, n = Math.floor(x.length / k), a = new Float32Array(n);
    for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < k; j++) s += x[i * k + j]; a[i] = s / k; }
    const W = Math.round(R * WIN), lo = Math.floor(R / 480), hi = Math.ceil(R / 65), step = R * HOP, E = [];
    for (let p = 0; p + W + hi < n; p += step) { let e = 0; const o = p | 0; for (let i = 0; i < W; i++) e += a[o + i] ** 2; E.push(e / W); }
    const floor = Math.max(...E, 0) * 0.012, out = [];
    E.forEach((e, f) => {
      if (e < floor || e < 1e-7) return out.push(null);
      const o = (f * step) | 0, r = new Float32Array(hi + 2); let best = 0;
      for (let L = lo; L <= hi; L++) {
        let s = 0, p = 0, q = 0; for (let i = 0; i < W; i++) { const u = a[o + i], v = a[o + i + L]; s += u * v; p += u * u; q += v * v; }
        r[L] = s / Math.sqrt(p * q + 1e-12); if (r[L] > best) best = r[L];
      }
      if (best < 0.55) return out.push(null);
      let L = lo + 1; while (L < hi && !(r[L] >= best * 0.9 && r[L] >= r[L - 1] && r[L] >= r[L + 1])) L++;
      const d = (r[L - 1] - r[L + 1]) / (2 * (r[L - 1] - 2 * r[L] + r[L + 1]) || 1);
      out.push(12 * Math.log2(R / (L + Math.max(-.5, Math.min(.5, d || 0))) / 100));
    });
    return clean(out);
  }
  // Fix octave slips, drop stray frames, smooth lightly.
  function clean(f) {
    const m = med(f.filter(v => v != null)); if (Number.isNaN(m)) return f;
    let g = f.map(v => v == null ? null : v - m > 9.5 ? v - 12 : m - v > 14 ? v + 12 : v);
    for (let i = 0; i < g.length;) { // remove islands shorter than 40 ms, split where pitch jumps
      if (g[i] == null) { i++; continue; } let j = i + 1; while (j < g.length && g[j] != null && Math.abs(g[j] - g[j - 1]) < 4) j++;
      if (j - i < 4) for (let q = i; q < j; q++) g[q] = null; i = j;
    }
    return g.map((v, i) => v == null ? null : med(g.slice(Math.max(0, i - 2), i + 3).filter(u => u != null)));
  }
  const middle = f => med(f.filter(u => u != null));
  // The voiced part squeezed to n points and centred on the speaker's own middle pitch.
  function shape(f, n = 48) {
    const v = f.filter(u => u != null); if (v.length < 8) return null;
    const p = Array.from({length: n}, (_, i) => { const t = i / (n - 1) * (v.length - 1), k = t | 0; return v[k] + (t - k) * ((v[k + 1] ?? v[k]) - v[k]); });
    const m = p.reduce((s, u) => s + u, 0) / n; return p.map(u => u - m);
  }
  // Which tone does one syllable sound like? ref = the speaker's normal pitch in semitones (optional).
  // Returns {tone, level, move} or null when there wasn't enough voice to judge.
  function tone(f, ref) {
    const v = f.filter(u => u != null); if (v.length < 9) return null;
    const n = 48, p = Array.from({length: n}, (_, i) => { const t = (i + 1) / (n + 1) * (v.length - 1), k = t | 0; return v[k] + (t - k) * ((v[k + 1] ?? v[k]) - v[k]); });
    const avg = (i, j) => p.slice(i, j).reduce((q, u) => q + u, 0) / (j - i), s = avg(0, 6), e = avg(n - 6, n), mean = avg(0, n);
    let lo = Infinity, at = 0; for (let i = 0; i + 4 <= n; i++) { const m = avg(i, i + 4); if (m < lo) { lo = m; at = (i + 2) / n; } }
    const level = ref == null ? 0 : mean - ref, move = e - s;
    const dip = s - lo, back = e - lo, drop = Math.max(...Array.from({length: n - 3}, (_, i) => avg(i, i + 4))) - e, low = level < RULE.low;
    let t;
    // A real rising tone often sags a little first, so a small sag before a big rise still counts as rising.
    if (dip >= RULE.dip && back >= RULE.dip && at > .25 && at < .9 && move > -4 && !(move >= RULE.clear && dip < RULE.clear && level > -4.5)) t = 3;
    else if (move >= RULE.rise) t = level > RULE.high && move < 4.6 ? 1 : level < -4.5 ? 3 : 2;
    else if (drop >= RULE.fall) t = low && move > -6 ? 3 : 4;
    else t = low ? 3 : 1;
    return {tone: t, level, move};
  }
  return {pitch, shape, tone, RULE, middle, HOP};
})();
if (typeof module !== "undefined") module.exports = TUNE;
