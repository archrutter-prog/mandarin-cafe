// Measures how often app/tune.js names the right tone.
// Usage: node test-tune.mjs <folder of Voice_t-syllableN.wav> <folder of speaker_number_N.wav human recordings>
import {readFileSync, readdirSync} from "node:fs"; import {createRequire} from "node:module"; import path from "node:path";
const T = createRequire(import.meta.url)("../app/tune.js"), [synth, human] = process.argv.slice(2);
function wav(f){ const b=readFileSync(f); let o=12; while(b.toString("ascii",o,o+4)!=="data") o+=8+b.readUInt32LE(o+4); const n=Math.min(b.readUInt32LE(o+4),b.length-o-8)>>1,a=new Float32Array(n); for(let i=0;i<n;i++)a[i]=b.readInt16LE(o+8+i*2)/32768; return a; }
const all=[]; for (const f of readdirSync(synth)) { const m=f.match(/^([A-Z]\w+)_t-([a-z]+)([1-4])\.wav$/); if(m) all.push({v:m[1],t:+m[3],name:m[2]+m[3],file:path.join(synth,f)}); }
for (const f of readdirSync(human)) { const m=f.match(/^(\w+?)_(\d+)_([1-4])\.wav$/); if(m) all.push({v:m[1],t:+m[3],name:m[2]+"_"+m[3],file:path.join(human,f)}); }
for (const x of all) { x.f=T.pitch(wav(x.file),22050); x.m=T.middle(x.f); }
// the speaker's normal pitch: the average of one recording of each tone, as in the app's first step
const ref={}; for (const v of new Set(all.map(x=>x.v))) { const p=[1,2,3,4].map(t=>all.find(x=>x.v===v&&x.t===t&&!Number.isNaN(x.m))); p.forEach(x=>x.cal=true); ref[v]=p.reduce((s,x)=>s+x.m,0)/4; }
const groups={"tuning voices":["Eddy","Flo","Grandma","Grandpa"],"unseen synthetic":["Reed","Rocko","Sandy","Shelley"],"human (Chen)":["chen"],"human (Yue)":["yue"]};
for (const drift of [0,2,-2]) for (const [g,vs] of Object.entries(groups)) { let ok=0,n=0,skip=0; const c=[0,1,2,3].map(()=>[0,0,0,0]), miss=[]; for (const x of all.filter(x=>vs.includes(x.v)&&!x.cal)) { const r=T.tone(x.f,ref[x.v]+drift); if(!r){skip++;continue} n++; ok+=r.tone===x.t; c[x.t-1][r.tone-1]++; if(r.tone!==x.t) miss.push(`${x.v}:${x.name}>${r.tone}(${r.level.toFixed(1)},${r.move.toFixed(1)})`); }
 console.log(`drift ${drift}`.padEnd(9),g.padEnd(20),`${ok}/${n} ${(100*ok/n).toFixed(0)}% skipped ${skip}`.padEnd(26),c.map((r,i)=>(i+1)+":["+r.join(" ")+"]").join(" ")); if(process.env.MISS&&!drift) console.log("   ",miss.slice(0,25).join(" ")); }
