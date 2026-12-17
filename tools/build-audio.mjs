// Builds app/audio from app/content.js. macOS only (uses `afconvert`).
// Usage: node build-audio.mjs <cache folder> <path to @breezystack/lamejs entry file> <folder of clips from make-voice.py>
import {execFileSync as run} from "node:child_process";
import {existsSync, readFileSync, writeFileSync, mkdirSync} from "node:fs";
import {createRequire} from "node:module";
import {pathToFileURL, fileURLToPath} from "node:url";
import path from "node:path";
const here = path.dirname(fileURLToPath(import.meta.url)), out = path.join(here, "../app/audio");
const C = createRequire(import.meta.url)("../app/content.js");
const [cache, lamePath, voice] = process.argv.slice(2);
const lame = await import(pathToFileURL(lamePath)); const Mp3 = lame.Mp3Encoder || lame.default.Mp3Encoder;
mkdirSync(cache, {recursive:true});
const RATE = 22050, BASE = "https://raw.githubusercontent.com/hugolpz/audio-cmn/master/64k/";

function readWav(f){ const b = readFileSync(f); let o = 12;
  while (b.toString("ascii", o, o+4) !== "data") o += 8 + b.readUInt32LE(o+4);
  const n = Math.min(b.readUInt32LE(o+4), b.length-o-8) >> 1, a = new Float32Array(n);
  for (let i=0;i<n;i++) a[i] = b.readInt16LE(o+8+i*2)/32768; return a; }
function tidy(a){ // trim silence, even out loudness
  let peak = 0; for (const x of a) peak = Math.max(peak, Math.abs(x));
  const th = peak*.025; let s = 0, e = a.length-1; while (s<e && Math.abs(a[s])<th) s++; while (e>s && Math.abs(a[e])<th) e--;
  a = a.slice(Math.max(0, s-RATE*.06|0), Math.min(a.length, e+RATE*.12|0));
  let sum = 0, n = 0; for (const x of a) if (Math.abs(x)>th) { sum += x*x; n++; }
  const g = Math.min(.14/Math.sqrt(sum/n), .95/peak); return a.map(x => x*g); }
function save(id, a){ const enc = new Mp3(1, RATE, 64), pcm = Int16Array.from(a, x => Math.max(-32768, Math.min(32767, x*32767|0))), parts = [];
  for (let i=0;i<pcm.length;i+=1152) parts.push(Buffer.from(enc.encodeBuffer(pcm.subarray(i,i+1152)))); parts.push(Buffer.from(enc.flush()));
  writeFileSync(path.join(out, id+".mp3"), Buffer.concat(parts)); }
async function native(rel){ const key = path.join(cache, encodeURIComponent(rel).replace(/%/g,"_")), mp3 = key+".mp3", wav = key+".wav";
  if (!existsSync(mp3)) { const r = await fetch(BASE+encodeURI(rel)); if (!r.ok) throw new Error(rel+" "+r.status); writeFileSync(mp3, Buffer.from(await r.arrayBuffer())); }
  run("afconvert", ["-f","WAVE","-d",`LEI16@${RATE}`,"-c","1",mp3,wav]); return tidy(readWav(wav)); }
const synth = id => tidy(readWav(path.join(voice, id+".wav"))); // sentence clips come from make-voice.py, already checked
function pitch(a){ // normalised autocorrelation, 30 ms frames, returns semitones over voiced frames
  const W = RATE*.03|0, f = []; for (let p=0;p+2*W+320<a.length;p+=RATE*.01|0) { let e=0; for(let i=0;i<W;i++) e+=a[p+i]**2; if (e/W<.0012) continue;
    const r = []; let best = 0; for (let L=RATE/450|0;L<=RATE/75;L++){ let s=0,e2=0; for(let i=0;i<W;i++){ s+=a[p+i]*a[p+i+L]; e2+=a[p+i+L]**2; } r[L]=s/Math.sqrt(e*e2+1e-9); best=Math.max(best,r[L]); }
    if (best<.6) continue; const L = r.findIndex((v,i)=>v>=best*.93 && v>=(r[i+1]??-1) && v>=(r[i-1]??-1)); if (L>0) f.push(12*Math.log2(RATE/L/100)); }
  return f; }
const med = x => [...x].sort((p,q)=>p-q)[x.length>>1];

const report = [], add = (id,a) => { save(id,a); report.push([id,(a.length/RATE).toFixed(2)]); };
for (const [id,w] of Object.entries(C.words)) add("w-"+id, w.src==="native" ? await native(`hsk/cmn-${w.zh}.mp3`) : synth("w-"+id));
for (const [id,l] of Object.entries(C.lines)) add("s-"+id, synth("s-"+id));
console.log("syllable: start / middle / end pitch in semitones");
for (const s of Object.keys(C.syllables)) for (const t of [1,2,3,4]) { const a = await native(`syllabs/cmn-${s}${t}.mp3`); add(`t-${s}${t}`, a);
  const f = pitch(a), k = Math.max(1, f.length/5|0), m = [f.slice(0,k), f.slice(f.length*.4|0, (f.length*.4|0)+k), f.slice(-k)].map(med), mean = med(f);
  console.log((s+t).padEnd(7), m.map(x=>x?.toFixed(1).padStart(6)).join(" "), " median", mean?.toFixed(1), " frames", f.length); }
console.log(report.filter(r=>!r[0].startsWith("t-")).map(r=>r.join(" ")).join(" | ")); console.log(report.length, "files");
