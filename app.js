{
const {words:W,lines:L,syllables:Y,days:D}=CONTENT, app=document.getElementById('app'), $=s=>app.querySelector(s);
const pick=a=>a[Math.random()*a.length|0], shuffle=a=>a.map(x=>[Math.random(),x]).sort((p,q)=>p[0]-q[0]).map(x=>x[1]);
const today=()=>Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5), num=x=>Number(x)||0;
const IN_CLAUDE=!!window.claude, cap=s=>s[0].toUpperCase()+s.slice(1);
let MIC=!IN_CLAUDE&&isSecureContext&&!!navigator.mediaDevices?.getUserMedia&&!!window.AudioWorkletNode;
const item=k=>{ if(k.startsWith('s-')){const l=L[k.slice(2)];return l&&{clip:k,en:l.en,zh:l.zh,show:`<p class="line" lang="zh-Latn">${l.py}</p>`,say:l.py,slow:()=>pl(k,'Slower',.72)}} const w=W[k]; return w&&{clip:'w-'+k,en:cap(w.en),zh:w.zh,show:pinyin(w),say:w.syl.join(' '),slow:()=>pl('w-'+k,'Slower',.7),one:w.syl.length===1&&w.tones[0]} };
const GAP=[0,1,3,7,14,30,60], TN=['','High and flat','Rising','Low dip','Falling'], TS=['','high and flat','rising','a low dip','falling'];

/* ---------- saved progress: this device first, then shared between devices ---------- */
const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}}, write=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch{}};
const blank=e=>({v:1,epoch:e||0,cards:{},done:{},tones:{},say:{},voice:{},said:0,run:null});
let S=Object.assign(blank(),read('mc-state')), ref=null, synced=false, timer=0, writing=false, again=false, link=IN_CLAUDE?'Progress is saved on this device. Connecting to your other devices…':'Progress is saved on this device.';
const stable=x=>x&&typeof x==='object'&&!Array.isArray(x)?'{'+Object.keys(x).sort().map(k=>k+':'+stable(x[k])).join()+'}':JSON.stringify(x);
function merge(a,b){ if(num(a.epoch)!==num(b.epoch)) return structuredClone(num(a.epoch)>num(b.epoch)?a:b);
  const m=blank(num(a.epoch)); for(const s of [a,b]){
    for(const k in s.cards||{}) if(item(k)&&(!m.cards[k]||num(s.cards[k].t)>num(m.cards[k].t))) m.cards[k]={...s.cards[k]};
    for(const k in s.done||{}) m.done[k]=Math.min(m.done[k]??Infinity,num(s.done[k]));
    for(const f of ['tones','say']) for(const k in s[f]||{}) if(!m[f][k]||num(s[f][k][1])>m[f][k][1]) m[f][k]=[num(s[f][k][0]),num(s[f][k][1])];
    if(Object.keys(s.voice||{}).length) m.voice={...m.voice,...s.voice}; m.said=Math.max(m.said,num(s.said));
    if(s.run&&(!m.run||num(s.run.t)>num(m.run.t))) m.run={...s.run}; } return m; }
function save(){ write('mc-state',S); if(synced){clearTimeout(timer);timer=setTimeout(push,900)} }
async function push(){ if(writing){again=true;return} writing=true; try{await ref.set(JSON.parse(JSON.stringify(S)));note('Progress is saved and shared between your phone and laptop.')}catch{note("Couldn't reach your other devices just now. Progress is safe on this one.")} writing=false; if(again){again=false;push()} }
function note(t){ link=t; const e=document.getElementById('link'); if(e) e.textContent=t; }
if(IN_CLAUDE) (async()=>{ const off="Progress is saved on this device only.", wait=setTimeout(()=>note(off),15000);
  try{ const db=await window.claude?.use?.('db'), user=await window.claude?.use?.('user'), id=await user?.id?.(); if(!db||!id){clearTimeout(wait);return note(off)}
    ref=db.doc('data/users/'+id+'/progress');
    ref.onSnapshot(s=>{ if(s.metadata.fromCache||s.metadata.hasPendingWrites) return; clearTimeout(wait); synced=true; const r=s.exists?s.data():null;
      if(r) S=merge(S,r); write('mc-state',S); note('Progress is saved and shared between your phone and laptop.');
      if(!P&&!confirming) home(true); if(stable(S)!==stable(r||blank())){clearTimeout(timer);timer=setTimeout(push,900)} },()=>{clearTimeout(wait);synced=false;note(off)});
  }catch{clearTimeout(wait);note(off)} })();

/* ---------- sound ---------- */
const A=new Audio(), clips=new Map(); A.preservesPitch=A.webkitPreservesPitch=true; let turn=0, last='', rate0=1, hit=null;
const load=id=>{ if(!clips.has(id)) clips.set(id,fetch('audio/'+id+'.mp3').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>{const u=URL.createObjectURL(new Blob([b],{type:'audio/mpeg'}));clips.set(id,u);return u}).catch(()=>{clips.delete(id);return 'audio/'+id+'.mp3'})); return clips.get(id); };
function play(id,rate=1,chain){ if(!chain) queue=[]; const me=++turn, u=load(id), go=u=>{ if(me!==turn) return; last=id; rate0=rate; A.src=u; A.defaultPlaybackRate=A.playbackRate=rate; A.play().catch(()=>{}) }; typeof u==='string'?go(u):u.then(go); }
function unlock(){ A.src='data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAIlYAAESsAAACABAAZGF0YQAAAAA='; A.play().catch(()=>{}); }
const hush=()=>{turn++;queue=[];A.pause()}, mark=on=>{ const bs=[...app.querySelectorAll('[data-a="play"]')], me=hit&&bs.includes(hit)&&hit.dataset.id===last?hit:bs.filter(b=>b.dataset.id===last&&(num(b.dataset.r)||1)===rate0).pop(); bs.forEach(b=>b.classList.toggle('on',on&&b===me)); $('.cafe')?.classList.toggle('talk',on&&last.startsWith('s-')&&!st.shown); };
A.onplaying=()=>mark(true); A.onpause=()=>mark(false); A.onended=()=>{ mark(false); const n=queue.shift(); if(n) play(n,1,true) };
let queue=[]; const playAll=(...ids)=>{ queue=ids.slice(1); play(ids[0],1,true) };

/* ---------- listening to you (recordings never leave the device) ---------- */
let stopRec=null; const tunes=new Map(), dc=window.OfflineAudioContext&&new OfflineAudioContext(1,1,22050);
const tuneOf=id=>{ if(!tunes.has(id)) tunes.set(id,(async()=>{ const b=await (await fetch(await load(id))).arrayBuffer(), a=await new Promise((y,n)=>{const p=dc.decodeAudioData(b,y,n);p?.then?.(y,n)}); return TUNE.pitch(a.getChannelData(0),a.sampleRate) })().catch(()=>{tunes.delete(id);return null})); return tunes.get(id); };
const wavUrl=(x,rate)=>{ const b=new DataView(new ArrayBuffer(44+x.length*2)), w=(o,s)=>[...s].forEach((c,i)=>b.setUint8(o+i,c.charCodeAt(0))); w(0,'RIFF');b.setUint32(4,36+x.length*2,true);w(8,'WAVEfmt ');b.setUint32(16,16,true);b.setUint16(20,1,true);b.setUint16(22,1,true);b.setUint32(24,rate,true);b.setUint32(28,rate*2,true);b.setUint16(32,2,true);b.setUint16(34,16,true);w(36,'data');b.setUint32(40,x.length*2,true); x.forEach((v,i)=>b.setInt16(44+i*2,Math.max(-1,Math.min(1,v))*32767,true)); return URL.createObjectURL(new Blob([b.buffer],{type:'audio/wav'})); };
// Starts on a tap, stops by itself once you go quiet. Resolves with the speech, or null if there was none.
async function listen(max,quiet,ready){ hush(); const C=new AudioContext(), se=navigator.audioSession; let stream;
  try{ if(se) se.type='play-and-record'; [stream]=await Promise.all([navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:true}}),C.audioWorklet.addModule('mic.js')]); await C.resume();
    const R=C.sampleRate, src=C.createMediaStreamSource(stream), node=new AudioWorkletNode(C,'mic'), all=[]; let floor=Infinity, first=-1, lastLoud=-1, loud=0, t=0;
    await new Promise(done=>{ stopRec=done; const guard=setTimeout(done,(max+2)*1000); node.port.onmessage=({data})=>{ if(!all.length) ready(); all.push(data); let e=0; for(const v of data) e+=v*v; e=Math.sqrt(e/data.length); t+=data.length/R; if(t>.05) floor=Math.min(floor,Math.max(e,.0008));
        const on=t>.05&&e>Math.max(.006,floor*3.5); if(on){ loud+=data.length/R; if(first<0) first=t; lastLoud=t } $('.live')?.style.setProperty('--lv',Math.min(1,e*6));
        if(loud>.12&&t-lastLoud>quiet||t>max||first<0&&t>6){clearTimeout(guard);done()} }; src.connect(node); node.connect(C.destination); });
    stopRec=null; if(loud<.12) return null; const x=new Float32Array(all.reduce((n,d)=>n+d.length,0)); let o=0; for(const d of all){x.set(d,o);o+=d.length}
    const y=x.slice(Math.max(0,(first-.15)*R|0),Math.min(x.length,(lastLoud+.2)*R|0)); let pk=0; for(const v of y) pk=Math.max(pk,Math.abs(v)); const g=Math.min(12,.85/(pk||1)); for(let i=0;i<y.length;i++) y[i]*=g; return {x:y,rate:R};
  } finally { stopRec=null; stream?.getTracks().forEach(k=>k.stop()); C.close().catch(()=>{}); if(se) try{se.type='playback'}catch{} } }
const normal=()=>{ const v=[1,2,3,4].map(n=>S.voice[n]).filter(x=>typeof x==='number'); return v.length===4?v.reduce((a,b)=>a+b,0)/4:undefined };
function graph(me,ex){ const line=(f,c)=>{ if(!f) return ''; let a=f.findIndex(v=>v!=null), b=f.length-1; while(b>a&&f[b]==null) b--; if(a<0||b-a<4) return ''; const m=TUNE.middle(f); let d='', up=true; for(let i=a;i<=b;i++){ if(f[i]==null){up=true;continue} d+=(up?'M':'L')+(14+292*(i-a)/(b-a)).toFixed(1)+' '+(65-Math.max(-9,Math.min(9,f[i]-m))*6).toFixed(1); up=false } return `<path class="${c}" d="${d}"/>` };
  return `<svg class="graph" viewBox="0 0 320 130" role="img" aria-label="The tune of your voice drawn over the example">${line(ex,'ex')}${line(me,'me')}</svg><p class="key"><span>You</span><span class="r">Example</span></p>`; }

/* ---------- drawing ---------- */
const curve=n=>`<svg viewBox="0 0 54 34" aria-hidden="true">${['<circle class="dot" cx="27" cy="20" r="4.5"/>','<path class="tone" d="M7 7H47"/>','<path class="tone" d="M9 27Q30 23 45 6"/>','<path class="tone" d="M7 17Q16 31 27 30T47 14"/>','<path class="tone" d="M9 5Q26 10 45 29"/>'][n]}</svg>`;
const pinyin=w=>`<p class="py" lang="zh-Latn">${w.syl.map((s,i)=>`<span>${curve(w.tones[i])}${s}</span>`).join('')}</p>`;
const mug=(x,y,k=1)=>`<g transform="translate(${x} ${y}) scale(${k})"><path d="M22 6q12 0 11 9t-12 8" fill="none" stroke="#12267a" stroke-width="3.5"/><path d="M0 0H24L22 27Q21 30 18 30H6Q3 30 2 27Z" fill="var(--enamel)"/><path d="M15 2H24L22 27Q21 30 18 30H14Z" fill="#c6d2f8"/><rect x="-1.5" y="-2" width="27" height="5" rx="2.5" fill="#12267a"/></g>`;
function cafe(n){ const has=d=>n>=d; return `<svg class="cafe" viewBox="0 0 400 240" preserveAspectRatio="xMidYMax meet" role="img" aria-label="A small café with a barista behind the counter">
<path d="M-2000 -400H2400V176H-2000Z" fill="var(--wall)"/><path d="M-2000 118H2400V176H-2000Z" fill="#12267a" opacity=".35"/>
${has(1)?'<path d="M200 30L60 176H340Z" fill="#fff" opacity=".13"/>':''}<path d="M-2000 -400H2400V-6H-2000Z" fill="#12267a"/><path d="M200 -8V14" stroke="#12267a" stroke-width="3"/><path d="M172 34Q174 12 200 12T228 34Z" fill="var(--red)"/><path d="M200 12Q226 12 228 34H206Z" fill="#9d1529"/>${has(1)?'<ellipse cx="200" cy="35" rx="15" ry="5" fill="#fff"/>':''}
<path d="M18 92H150V99H18Z" fill="var(--enamel)"/><path d="M18 99H150V102H18ZM30 102H36V112H30ZM132 102H138V112H132Z" fill="#12267a"/>
${has(3)?mug(26,64,.92)+mug(60,64,.92)+mug(94,64,.92):''}
${has(4)?'<path d="M127 46H143V92H127Z" fill="var(--red)"/><path d="M137 46H143V92H137Z" fill="#9d1529"/><path d="M129 36H141V46H129Z" fill="var(--enamel)"/><path d="M127 78H143V83H127Z" fill="var(--enamel)"/>':''}
${has(6)?'<rect x="272" y="28" width="104" height="80" rx="4" fill="#0e1a52" stroke="var(--enamel)" stroke-width="4"/><g font-size="17" fill="#fff" lang="zh-CN" font-family="PingFang SC,Noto Sans SC,sans-serif"><text x="286" y="53">茶</text><text x="286" y="75">咖啡</text><text x="286" y="97">水</text><text x="340" y="53">10</text><text x="340" y="75">15</text><text x="346" y="97">5</text></g><path d="M282 69H364" stroke="var(--red)" stroke-width="3.5" stroke-linecap="round"/>':''}
<g><path d="M144 182Q146 138 180 131H220Q254 138 256 182Z" fill="var(--enamel)"/><path d="M220 131Q254 138 256 182H226Z" fill="#c6d2f8"/><path d="M190 116H210V134Q200 143 190 134Z" fill="#d99a76"/><path d="M176 182V146Q200 156 224 146V182Z" fill="var(--red)"/><path d="M180 131L178 148M220 131L222 148" stroke="var(--red)" stroke-width="6"/>
<circle cx="200" cy="66" r="12" fill="#171a2e"/><path d="M172 98Q170 70 200 70T228 98Q228 112 222 112H178Q172 112 172 98Z" fill="#171a2e"/><path d="M177 94Q177 122 200 124Q223 122 223 94Q210 92 202 83Q192 92 177 94Z" fill="#f0b592"/><path d="M212 89Q217 92 223 94Q223 122 200 124Q214 114 212 89Z" fill="#e3a27d"/>
<circle cx="190" cy="101" r="2.6" fill="#171a2e"/><circle cx="210" cy="101" r="2.6" fill="#171a2e"/><path d="M185 95Q190 92 194 95M206 95Q210 92 215 95" stroke="#171a2e" stroke-width="1.8" fill="none" stroke-linecap="round"/><ellipse class="mouth" cx="200" cy="112.5" rx="5.5" ry="2.8" fill="#a3293a"/></g>
<path d="M-2000 176H2400V260H-2000Z" fill="var(--enamel)"/><path d="M-2000 173H2400V183H-2000Z" fill="#12267a"/><path d="M-2000 226H2400V260H-2000Z" fill="#c6d2f8"/>
${has(2)?'<path d="M70 150Q52 146 50 132L56 130Q60 142 74 142Z" fill="#b51c32"/><path d="M112 138q16-2 13 12t-16 12" fill="none" stroke="#b51c32" stroke-width="5"/><path d="M66 173Q58 138 91 136T116 173Z" fill="var(--red)"/><path d="M95 136Q122 138 116 173H98Q106 150 95 136Z" fill="#9d1529"/><circle cx="91" cy="132" r="5" fill="#12267a"/>':''}
${has(5)?'<path d="M288 173V148L298 134H336L344 148V173Z" fill="var(--enamel)"/><path d="M330 134H336L344 148V173H330Z" fill="#c6d2f8"/><path d="M299 122H331V136H299Z" fill="#0e1a52"/><path d="M298 152h5v5h-5zM308 152h5v5h-5zM318 152h5v5h-5zM298 161h5v5h-5zM308 161h5v5h-5zM318 161h5v5h-5z" fill="#2a4fd6"/><text x="304" y="133.500" font-size="11" fill="#fff" font-family="Andika,sans-serif">¥15</text>':''}
${has(7)?'<path d="M10 173Q6 150 20 144L18 128L26 134H34L42 128L41 146Q50 156 47 173Z" fill="#171a2e"/><path d="M46 170Q62 172 58 156" stroke="#171a2e" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="26" cy="140" r="1.700" fill="#fff"/><circle cx="35" cy="140" r="1.700" fill="#fff"/><path d="M23 173V160Q29 154 36 160V173Z" fill="#fff"/>':''}
${mug(188,146,.9)}</svg>`; }

/* ---------- building a session ---------- */
const count=()=>D.filter((_,i)=>S.done[i+1]).length, next=()=>D.findIndex((_,i)=>!S.done[i+1])+1;
const due=()=>Object.keys(S.cards).filter(k=>item(k)&&num(S.cards[k].due)<=today());
function tones(d){ const x=D[d-1], err=n=>{const t=S.tones[n];return t&&num(t[1])?1+3*(1-num(t[0])/num(t[1])):2}, out=[]; let prev='';
  for(let i=0;i<8;i++){ let n,s; do{ let r=Math.random()*x.tones.reduce((a,t)=>a+err(t),0); n=x.tones.find(t=>(r-=err(t))<0)||x.tones[0]; s=pick(x.syl) }while(s+n===prev); prev=s+n; out.push({t:'tone',s,n,o:x.tones}) } return out; }
function scene(d){ const drink=d===1?null:d===2?'cha':d===4?pick(['cha','kafei']):d===6?pick(['cha','kafei']):pick(['cha','kafei','shui']), out=drink&&drink!=='shui'&&(d===6||d===7&&Math.random()<.6), got=out?(drink==='cha'?'kafei':'cha'):drink, hot=Math.random()<.5, price=pick([5,10,15,50]);
  const name={cha:'a tea',kafei:'a coffee',shui:'a water'}, s=[], line=(them,you,cue,ev)=>s.push({t:'line',them,you,cue,ev});
  if(d===1){ line('hi','hi','Say hello back.'); line(null,'thanks','Say thank you.','They hand you a free cup of tea.'); line('bye','bye','Say goodbye.'); }
  else { line('hi','hi','Say hello back.'); line('want',d===2?'wantcha':'cup'+drink,'Ask for '+name[drink]+(d===2?'.':', using “a cup of”.'));
    if(out) line('no'+drink,'ok'+got,"They've run out. Say OK and ask for "+name[got]+' instead.');
    if(d>=4&&got!=='shui') line('hot',hot?'hotyes':'hotno',hot?'You want it hot.':"You don't want it hot.");
    if(d>=5){ line(null,'howmuch','Ask how much it is.','Your drink is ready. You need to know the price.'); s.push({t:'pay',them:'p'+price,amt:price}); }
    line('thanksbye','thanksbye','Say thank you and goodbye.'); }
  const want=d===1?['Say hello','Thank them for the free tea','Say goodbye']:[name[drink][0].toUpperCase()+name[drink].slice(1)+(d>=4&&drink!=='shui'?(hot?', hot':', not hot'):''),...(d>=5?['Ask the price, then pay it']:[])];
  return [{t:'ticket',want,tip:d>=6?'If something goes wrong, deal with it.':''},...s]; }
const card=(id,dir)=>({t:'card',id,dir:dir||(id.startsWith('s-')?(HEAR.includes(id)?'hear':'say'):num(S.cards[id]?.n)%2?'hear':'say')}), HEAR=D.flatMap(x=>x.hear.map(k=>'s-'+k));
function voices(d){ const x=D[d-1], weak=n=>{const t=S.say[n];return t&&num(t[1])?1+3*(1-num(t[0])/num(t[1])):2}, out=[]; let prev=''; for(let i=0;i<6;i++){ let s,n; do{ let r=Math.random()*[1,2,3,4].reduce((a,t)=>a+weak(t),0); n=[1,2,3,4].find(t=>(r-=weak(t))<0)||4; s=pick(x.syl) }while(s+n===prev); prev=s+n; out.push({t:'voice',s,n}) } return out; }
function plan(kind,d){ const x=D[d-1], s=[], add=(sec,a)=>a.forEach(y=>s.push({...y,sec})), day=kind==='day', fresh=day?x.words:[], say=day?x.say.map(k=>'s-'+k):[], hear=day?x.hear.map(k=>'s-'+k):[];
  if(kind==='reps'){ const all=Object.keys(S.cards).filter(item), weak=shuffle(all).sort((a,b)=>num(S.cards[a].b)-num(S.cards[b].b)).slice(0,12); add('Quick repeat',shuffle(weak).map(id=>card(id,HEAR.includes(id)?'hear':Math.random()<.7?'say':'hear'))); return {kind,d,i:0,s,ok:0,of:0,miss:[]}; }
  if(kind!=='cafe'){ add('Warm-up',shuffle(due().filter(k=>!fresh.includes(k)&&!say.includes(k)&&!hear.includes(k))).slice(0,18).map(id=>card(id)));
    if(d===1&&day) add('Ear training',[{t:'intro'}]); add('Ear training',tones(d));
    if(MIC){ if(normal()===undefined) add('Your voice',[1,2,3,4].map(n=>({t:'voice',s:'ma',n,cal:1}))); add('Say the tones',voices(d)); }
    for(let i=0;i<fresh.length;i+=2){ const two=fresh.slice(i,i+2); add('New words',two.map(id=>({t:'teach',id}))); add('New words',two.map(id=>card(id,'say'))); }
    add('From memory',shuffle(fresh).map(id=>card(id,'say')));
    add('Full sentences',say.map(id=>({t:'echo',id}))); add('Full sentences',shuffle([...say,...hear]).map(id=>card(id))); }
  add('At the café',scene(d)); if(day){ add('Café again',scene(d)); add('Last lap',shuffle([...fresh,...say]).map(id=>card(id,'say'))); }
  return {kind,d,i:0,s,ok:0,of:0,miss:[]}; }
const sounds=p=>[...new Set(p.s.flatMap(x=>x.t==='intro'?[1,2,3,4].map(n=>'t-ma'+n):x.t==='tone'?x.o.map(n=>'t-'+x.s+n):x.t==='voice'?['t-'+x.s+x.n]:x.id?[item(x.id).clip]:x.t==='line'||x.t==='pay'?[x.them,x.you].filter(Boolean).map(k=>'s-'+k):[]))];
const mins=p=>Math.max(3,Math.round(p.s.length*11/60));

/* ---------- screens ---------- */
let P=null, st={}, confirming=false, installer=null;
const TONE=['','a high, flat tone','a rising tone','a low tone','a falling tone'], FIX=['','Start high and hold it there, like one long sung note.','Start in the middle and push up at the end, like “huh?”','Drop to the bottom of your voice and stay down there.','Start high and drop fast, like a firm “No!”'];
const btn=(a,label,c='',x='')=>`<button class="${c}" data-a="${a}" ${x}>${label}</button>`, pl=(id,label='Play',r=1)=>btn('play',label,'',`data-id="${id}" data-r="${r}"`);
const tick=y=>`<svg viewBox="0 0 26 26" aria-hidden="true"><circle cx="13" cy="13" r="11" fill="${y?'var(--rim)':'none'}" stroke="var(--rim)" stroke-width="2"/>${y?'<path d="M7.500 13.500L11.500 17.500L18.500 9.500" fill="none" stroke="var(--bg)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>':''}</svg>`;
function home(keep){ const n=count(), nx=next(), old=read('mc-session'), dn=today(), doneToday=Object.values(S.done).some(x=>num(x)===dn), back=Object.values(S.cards).filter(c=>num(c.due)===dn+1).length, w=due().length, y=scrollY; let hero;
  const about=d=>{const k=D[d-1].words.length;return (k?k+' new words':'No new words')+', about '+mins(plan('day',d))+' minutes. You answer out loud, so find somewhere you can talk.'};
  if(old&&old.s) hero=`<h2>Pick up where you left off</h2><p>${old.kind==='day'?'Day '+num(old.d):'Practice'}, ${Math.round(100*num(old.i)/old.s.length)}% done.</p>${btn('resume','Carry on','go')}${btn('drop','Start over instead','quiet')}`;
  else if(!nx) hero=`<h2>Week 1 is done</h2><p>${w?w+(w===1?' thing is':' things are')+' ready to come back.':'Nothing is due today, but the café is always open.'}</p>${btn('mix',"Start today's practice",'go')}<div class="row">${btn('reps','Quick repeat')}${btn('cafe','Just the café')}</div>`;
  else if(doneToday) hero=`<h2>That's today done</h2><p>${back?back+(back===1?' thing comes':' things come')+' back tomorrow. ':''}A quick repeat later today makes it stick better than one long session.</p>${btn('reps','Quick repeat, about 2 minutes','go')}${btn('cafe','Visit the café again')}${btn('day','Start day '+nx+' early','quiet')}`;
  else hero=`<h2>Day ${nx}: ${D[nx-1].can.toLowerCase()}</h2><p>${about(nx)}${w?' Starts with '+Math.min(w,18)+(w===1?' thing':' things')+' from before.':''}</p>${btn('day','Start day '+nx,'go')}${n?`<div class="row">${btn('reps','Quick repeat')}${btn('cafe','Just the café')}</div>`:''}`;
  const seen=D.slice(0,7).flatMap(d=>d.words).filter(k=>S.cards[k]), lines=Object.keys(S.cards).filter(k=>k.startsWith('s-')&&item(k)), state=b=>b>=4?'Solid':b>=2?'Growing':'New';
  const row=k=>{const x=item(k);return `<li>${pl(x.clip,'<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M4 2L16 9L4 16Z" fill="currentColor"/></svg>').replace('<button','<button aria-label="Play '+x.say+'"')}<span><b lang="zh-Latn">${x.say}</b><small>${x.en}</small></span><i>${state(num(S.cards[k].b))}</i></li>`};
  const bars=(f,h)=>{const tn=[1,2,3,4].filter(t=>S[f][t]);return tn.length?`<section><h3>${h}</h3>${tn.map(t=>{const [a,b]=S[f][t].map(num),p=b?Math.round(100*a/b):0;return `<div class="bar">${TN[t]}<span><i style="width:${p}%"></i></span>${p}%</div>`}).join('')}</section>`:''};
  const app1=!IN_CLAUDE&&!matchMedia('(display-mode: standalone)').matches&&!navigator.standalone, ios=/iPhone|iPad/.test(navigator.userAgent), phone=ios||/Android/.test(navigator.userAgent);
  app.innerHTML=`<div class="band"><h1>Mandarin café</h1>${cafe(n)}</div><main class="home"><div class="stack">${app1&&phone?`<div class="add"><b>Put this on your phone first</b>${installer?btn('install','Install the app','go'):ios?'<span>In Safari, tap Share (it may be behind the ··· button), then “Add to Home Screen”. Open it from the new icon before you start, because the app keeps its own progress.</span>':'<span>Open your browser menu and choose “Install app” or “Add to Home screen”.</span>'}</div>`:''}${hero}
  ${S.said?`<p class="small">You've spoken out loud ${num(S.said)} times.${S.run?` Last café visit: ${num(S.run.ok)} of ${num(S.run.of)} answers with no help.`:''}</p>`:''}</div>
  <section><h3>What you can do</h3><ul class="can">${D.map((d,i)=>{const y=!!S.done[i+1];return `<li class="${y?'y':''}">${tick(y)}<span>${d.can}</span></li>`}).join('')}</ul><p class="small" style="margin-top:10px">The café fills up as you finish each day.</p></section>
  ${seen.length?`<section><h3>Your words</h3><ul class="words">${seen.map(row).join('')}</ul></section>`:''}${lines.length?`<section><h3>Your sentences</h3><ul class="words">${lines.map(row).join('')}</ul></section>`:''}
  ${bars('tones','How well you hear each tone')}${bars('say','How well you say each tone')}
  <footer><p id="link"></p>${MIC?'<p>Your recordings stay on this device and are thrown away when you move on.</p>':''}<p>Single words and tones are mostly recorded by people: <a href="https://github.com/hugolpz/audio-cmn/">Audio-CMN</a> (CC BY-SA 4.0, 2015), Chen Wang, Yue Tan, Nicolas Vion, Hugo Pierre Lopez, trimmed and evened in volume. Full sentences and a few phrases use a computer voice built from Databaker's CSMSC recordings, for non-commercial use only.</p>
  <details><summary>Move progress to another device</summary><p>Copy the code here, then paste it into the box on the other device.</p>${btn('copy','Copy my progress code')}<textarea id="code" aria-label="Progress code" placeholder="Paste a code here"></textarea>${btn('paste','Add this progress')}<p id="moved" role="status"></p></details>
  <p id="reset">${btn('ask','Clear my progress','quiet','style="padding:0"')}</p></footer></main>`;
  note(link); scrollTo(0,keep?y:0); }
function begin(kind,d){ unlock(); P=plan(kind,d); sounds(P).forEach(load); write('mc-session',P); show(true); }
function show(fresh){ if(!P) return; if(P.i>=P.s.length) return finish(); if(fresh){ st={}; write('mc-session',P); }
  const x=P.s[P.i], w=W[x.id], it=x.id&&item(x.id); let h='', cf='';
  const rec=(label,c='go')=>btn('rec',st.rec===2?'Listening… tap to stop':st.rec?'Wait a second…':label,st.rec===2?'go live':st.rec?'go wait':c), msg=st.msg?`<p role="status"><b>${st.msg}</b></p>`:'', mine=ex=>st.me?graph(st.me,st.ex)+`<div class="row">${pl('me','Hear me')}${pl(ex,'Hear the example')}</div>`:'';
  const grade=`<div class="three">${btn('grade','Missed it','','data-g="0"')}${btn('grade','Nearly','','data-g="1"')}${btn('grade','Got it','','data-g="2"')}</div>`;
  const said=(who,k,id)=>`<div class="said"><div class="head">${who}${pl(id||'s-'+k)}</div><b lang="zh-Latn">${L[k].py}</b><span>${L[k].en}</span><span class="small" lang="zh-CN">${L[k].zh}</span></div>`;
  if(x.t==='intro') h=`<h2>Mandarin has four tones</h2><p>The same sound means different things depending on its tune. Tap each one and copy it out loud, a bit exaggerated.</p><div class="two">${[1,2,3,4].map(n=>btn('play',curve(n)+`<b lang="zh-Latn">${Y.ma[n-1]}</b>`+TN[n],'',`data-id="t-ma${n}"`)).join('')}</div><p class="small">These mean mum, hemp, horse and scold. There's also a light tone with no tune of its own, shown as a dot.</p>${btn('next',"I've copied all four",'go')}`;
  if(x.t==='tone') h=`<h2>Which tone is it?</h2><div class="row">${pl('t-'+x.s+x.n,'Play again')}${pl('t-'+x.s+x.n,'Slower',.65)}</div><div class="two">${x.o.map(n=>btn('tone',curve(n)+TN[n],st.p?(n===x.n?'right':n===st.p?'wrong':''):'',`data-n="${n}"`+(st.p?' disabled style="opacity:1"':''))).join('')}</div><div aria-live="polite">${st.p?`<p><b>${st.p===x.n?'Yes':'Not quite'}.</b> That was <b lang="zh-Latn">${Y[x.s][x.n-1]}</b>, ${TS[x.n]}.</p>`:''}</div>${st.p&&st.p!==x.n?`<div class="row">${pl('t-'+x.s+x.n,'Hear '+Y[x.s][x.n-1])}${pl('t-'+x.s+st.p,'Hear '+Y[x.s][st.p-1])}</div>`:''}${st.p?btn('next','Next','go'):''}`;
  if(x.t==='teach') h=`<p class="big">${w.en[0].toUpperCase()+w.en.slice(1)}</p>${pinyin(w)}<p class="zh" lang="zh-CN">${w.zh}</p><p>${w.note}</p><div class="row">${pl('w-'+x.id)}${pl('w-'+x.id,'Slower',.7)}</div><p>Say it out loud three times, copying the tune.</p>${btn('next','Next','go')}`;
  if(x.t==='voice') h=`<h2>${x.cal?'Say it like the example':'Say this tone'}</h2>${pinyin({syl:[Y[x.s][x.n-1]],tones:[x.n]})}${x.cal&&x.n===1&&!st.me?'<p>These four teach the app how high and low your voice goes. Use your normal voice.</p>':''}${st.me?`<div aria-live="polite"><p><b>${x.cal?'Got it.':!st.r?'That was too short to judge.':st.r.tone===x.n?'Yes, that was '+TS[x.n]+'.':'That sounded like '+TONE[st.r.tone]+'.'}</b> ${x.cal?'Compare the two lines, then carry on or try again.':!st.r?'Hold it a little longer.':st.r.tone===x.n?'':FIX[x.n]}</p></div>${mine('t-'+x.s+x.n)}${x.cal||st.r?.tone===x.n?btn('next','Next','go')+rec('Say it again',''):rec('Try again')+btn('next','Move on','quiet')}`
    :`<div class="row">${pl('t-'+x.s+x.n,'Play the example')}${pl('t-'+x.s+x.n,'Slower',.65)}</div>${msg}${rec('Record')}${btn('next','Skip','quiet')}`}`;
  if(x.t==='echo') h=`<h2>Listen and repeat</h2>${it.show}<p class="big" style="font-size:22px">${it.en}</p><p class="zh" lang="zh-CN">${it.zh}</p><div class="row">${pl(it.clip)}${it.slow()}</div>${mine(it.clip)}${msg}<p>${num(st.n)<3?`Say the whole thing three times: slowly, then at full speed. ${num(st.n)} of 3 done.`:'Three done. Carry on, or keep going until it feels easy.'}</p>${num(st.n)>=3?btn('next','Next','go')+(MIC?rec('Once more',''):btn('echoed','Once more')):MIC?rec('Record'):btn('echoed',"I've said it",'go')}`;
  if(x.t==='card'){ const hear=x.dir==='hear', big=`<p class="big">${it.en}</p>`; h=`<h2>${hear?'What does this mean?':'How do you say this?'}</h2>${hear?(st.shown?'':`<div class="row">${pl(it.clip,'Play again')}${it.slow()}</div>`):big}`
    +(st.shown?`${hear?big:''}${it.show}<p class="zh" lang="zh-CN">${it.zh}</p>${st.me?mine(it.clip):`<div class="row">${pl(it.clip)}${it.slow()}</div>`}${st.r&&it.one?`<p>${st.r.tone===it.one?'Your tune was right: '+TS[it.one]+'.':`Your tune sounded like ${TONE[st.r.tone]}, but it should be ${TONE[it.one]}.`}</p>`:''}<p>How did you do?${hear?'':' Count the tune as well as the sounds.'}</p>${grade}`
    :hear?`<p>Say the meaning out loud before you check.</p>${btn('check','Check','go')}`:`${msg}${MIC?rec('Record your answer')+btn('check',"I don't know it, show me",'quiet'):`<p>Say it out loud before you check.</p>${btn('check','Check','go')}`}`); }
  if(x.t==='ticket'){ cf=cafe(count()); h=`<h2>${P.d===1?'You walk into the café':'Your order today'}</h2><div class="slip">${x.want.map(t=>`<b>${t}</b>`).join('')}${x.tip?`<span>${x.tip}</span>`:''}</div><p>The barista speaks and you answer out loud. There's no text unless you ask for it.</p>${btn('next','Walk in','go')}`; }
  if(x.t==='line'){ cf=st.me?'':cafe(count()); const k=x.them;
    h=st.shown?`${k?said('They said',k):''}${said('You could say',x.you)}${mine('s-'+x.you)}<p>How was your answer?</p>${grade}`
      :`<h2>${k?'Listen, then answer':x.ev}</h2>${k?`<div class="row">${pl('s-'+k,'Play again')}${btn('help','Slower','','data-h="slow"')}</div>${st.py?`<div class="said"><b lang="zh-Latn">${L[k].py}</b>${st.en?`<span>${L[k].en}</span>`:''}</div>`:''}`:''}${st.cue?`<p><b>${x.cue}</b></p>`:''}${msg}${MIC?rec('Answer'):btn('check',"I've answered",'go')}<div class="row">${k&&!st.py?btn('help','Show pinyin','','data-h="py"'):''}${k&&st.py&&!st.en?btn('help','Show English','','data-h="en"'):''}${!st.cue?btn('help','What should I say?','','data-h="cue"'):''}</div>`; }
  if(x.t==='pay'){ cf=cafe(count()); h=st.shown?`<h2>That's right</h2>${said('They said',x.them)}${btn('next','Next','go')}`:`<h2>${st.bad?"That's not the price. Listen again":'Pay what they ask for'}</h2><div class="row">${pl('s-'+x.them,'Play again')}${btn('help','Slower','','data-h="slow"')}</div><div class="two money">${[5,10,15,50].map(a=>btn('pay','¥'+a,'',`data-n="${a}"`+(st.bad?.includes(a)?' disabled':''))).join('')}</div>`; }
  app.innerHTML=`<div class="top">${btn('leave','Leave')}<div role="progressbar" aria-label="Session progress" aria-valuenow="${Math.round(100*P.i/P.s.length)}"><i style="width:${100*P.i/P.s.length}%"></i></div><span>${x.sec}</span></div>${cf?`<div class="band${st.shown&&x.t==='line'?' short':''}">${cf}</div>`:''}<main class="step">${h}</main>`;
  if(fresh){ scrollTo(0,0); if(x.t==='tone'||x.t==='voice') play('t-'+x.s+x.n); else if(x.t==='echo') play(x.id,.72); else if(x.t==='teach'||x.t==='card'&&x.dir==='hear') play(it.clip); else if(x.them) play('s-'+x.them); else hush(); } }
function finish(){ const p=P, t=Date.now(), first=p.kind==='day'&&!S.done[p.d]; if(first) S.done[p.d]=today(); if(p.of) S.run={ok:p.ok,of:p.of,t}; save(); write('mc-session',null); P=null; hush();
  const miss=[...new Set(p.miss)].filter(item);
  app.innerHTML=`<div class="band">${cafe(count())}</div><main class="step"><h2>${p.kind==='day'?'You can now '+D[p.d-1].can[0].toLowerCase()+D[p.d-1].can.slice(1):p.kind==='reps'?p.s.length+' more repeats done':'Café visit finished'}</h2>${first?`<p>New in the café: ${D[p.d-1].gift.toLowerCase()}.</p>`:''}${p.of?`<p><b>${p.ok} of ${p.of}</b> café answers were right with no help.${p.ok===p.of?' That is real listening and speaking.':''}</p>`:''}<p>You've now spoken out loud ${num(S.said)} times.</p>${miss.length?`<div class="said"><span>Coming back tomorrow</span>${miss.map(k=>`<span><b lang="zh-Latn">${item(k).say}</b> ${item(k).en}</span>`).join('')}</div>`:''}${btn('home','Finish','go')}${p.kind==='reps'?btn('reps','Another round'):btn('cafe','Visit the café again')}</main>`; scrollTo(0,0); }

/* ---------- actions ---------- */
function score(id,g){ const c={b:0,due:0,n:0,d:0,...S.cards[id]}, t=today(); if(g===2){ if(num(c.d)!==t&&num(c.due)<=t){c.b=Math.min(num(c.b)+1,6);c.due=t+GAP[c.b]} } else { c.b=g?Math.max(num(c.b),1):1; c.due=t+1; } c.n=num(c.n)+1; c.d=t; c.t=Date.now(); S.cards[id]=c; }
const step=()=>{stopRec?.();P.i++;show(true)}, spoke=()=>{S.said=num(S.said)+1};
async function record(){ if(stopRec) return stopRec(); if(st.rec) return; const p=P, i=P.i, x=P.s[i], s=st, ex=x.t==='voice'?'t-'+x.s+x.n:x.t==='line'?'s-'+x.you:item(x.id).clip, long=x.t==='line'||x.t==='echo'||(x.id||'').startsWith('s-');
  s.rec=1; s.msg=''; show(); let got; try{ got=await listen(long?9:4,long?1.1:.7,()=>{if(P===p&&st===s){s.rec=2;show()}}) }catch(e){ if(P!==p||st!==s) return; s.rec=false; if(e?.name==='NotAllowedError'||e?.name==='NotFoundError'){ MIC=false; if(x.t==='voice'){P.s=P.s.filter((y,j)=>j<i||y.t!=='voice');show(true)} } s.msg=MIC?"The recording didn't work. Try once more.":"The microphone is off, so mark yourself by ear for now."; if(st===s||!MIC){st.msg=s.msg;show()} return }
  if(P!==p||st!==s) return; s.rec=false; if(!got){ s.msg="I couldn't hear you. Try again, a bit closer."; return show() }
  const f=TUNE.pitch(got.x,got.rate), exf=await tuneOf(ex); if(P!==p||st!==s) return; const old=clips.get('me'); if(typeof old==='string') URL.revokeObjectURL(old); clips.set('me',wavUrl(got.x,got.rate)); s.me=f; s.ex=exf; spoke();
  if(x.t==='voice'){ const m=TUNE.middle(f), v=S.voice[x.n]; s.r=TUNE.tone(f,normal()); if(x.cal) { if(!Number.isNaN(m)) S.voice[x.n]=m }
      else if(s.r){ const good=s.r.tone===x.n; if(good&&typeof v==='number') S.voice[x.n]=v*.8+m*.2; if(!s.tried){ s.tried=true; if(!x.re){ const r=S.say[x.n]||[0,0]; S.say[x.n]=[num(r[0])+good,num(r[1])+1]; if(!good){ let j=i+1; while(j<P.s.length&&P.s[j].t==='voice'&&j<i+3) j++; P.s.splice(j,0,{...x,re:1}) } } } } }
  else if(x.t==='echo') s.n=num(s.n)+1;
  else { s.shown=true; if(item(x.id||'')?.one) s.r=TUNE.tone(f,normal()) }
  save(); show(); playAll('me',ex); }
const act={ rec(){record()}, reps(){begin('reps',Math.max(1,count()))}, echoed(){const x=P.s[P.i];st.n=num(st.n)+1;spoke();save();show();if(st.n<3) play(x.id)},
  async install(){ const e=installer; installer=null; await e?.prompt(); home(true) },
  copy(){ const c=btoa(unescape(encodeURIComponent(JSON.stringify(S)))), m=document.getElementById('moved'), t=document.getElementById('code'); navigator.clipboard.writeText(c).then(()=>{m.textContent='Copied. Now paste it on the other device.'},()=>{t.value=c;t.select();m.textContent="Couldn't copy by itself, so select the code in the box and copy it."}) },
  paste(){ const m=document.getElementById('moved'); try{ const o=JSON.parse(decodeURIComponent(escape(atob(document.getElementById('code').value.trim())))); if(o.v!==1||typeof o.cards!=='object') throw 0; o.epoch=S.epoch; S=merge(S,o); save(); home(true); document.getElementById('moved').textContent=''; link='Progress added.'; note(link) }catch{ m.textContent="That doesn't look like a progress code. Copy it again and paste the whole thing." } },
  day(){begin('day',next())}, cafe(){begin('cafe',Math.max(1,count()))}, mix(){begin('mix',7)}, home(){P=null;home()}, next:step,
  resume(){ unlock(); P=read('mc-session'); if(!P?.s) return home(); sounds(P).forEach(load); show(true) }, drop(){write('mc-session',null);home()}, leave(){stopRec?.();P=null;hush();home()},
  play(b){hit=b;play(b.dataset.id,num(b.dataset.r)||1)},
  tone(b){ const x=P.s[P.i], n=num(b.dataset.n), r=S.tones[x.n]||[0,0]; st.p=n; S.tones[x.n]=[num(r[0])+(n===x.n),num(r[1])+1]; save(); show(); play('t-'+x.s+x.n) },
  check(){ const x=P.s[P.i]; st.shown=true; if(!MIC) spoke(); show(); play(x.t==='line'?'s-'+x.you:item(x.id).clip) },
  help(b){ const x=P.s[P.i], h=b.dataset.h; st.help=true; if(h==='slow') return play('s-'+x.them,.72); st[h]=true; show() },
  pay(b){ const x=P.s[P.i], a=num(b.dataset.n); if(a===x.amt){ P.of++; if(!st.help) P.ok++; st.shown=true; hush(); show() } else { st.help=true; (st.bad??=[]).push(a); if(st.bad.length===1) for(const k of L[x.them].w) if(S.cards[k]){score(k,0);P.miss.push(k)} save(); show(); play('s-'+x.them) } },
  grade(b){ const x=P.s[P.i], g=num(b.dataset.g); if(x.t==='line'&&x.them&&st.en&&S.cards['s-'+x.them]) score('s-'+x.them,0); if(x.t==='line'&&!g&&S.cards['s-'+x.you]) score('s-'+x.you,0);
    if(x.t==='card'){ if(!x.re||g<2) score(x.id,g); if(g<2) P.miss.push(x.id); if(!g){ let j=P.i+1; while(j<P.s.length&&P.s[j].t==='card'&&j<P.i+4) j++; P.s.splice(j,0,{...x,re:1}) } }
    else { P.of++; if(g===2&&!st.help) P.ok++; for(const k of new Set([...(g?[]:L[x.you].w),...(st.en?L[x.them].w:[])])) if(S.cards[k]){score(k,0);P.miss.push(k)} }
    save(); step() },
  ask(){ confirming=true; document.getElementById('reset').innerHTML='Clear every word and day, on all your devices? '+btn('wipe','Yes, clear it')+' '+btn('keep','Keep it') }, keep(){confirming=false;home(true)}, wipe(){confirming=false;S=blank(Date.now());write('mc-session',null);save();home()} };
app.addEventListener('click',e=>{ const b=e.target.closest('[data-a]'); if(b&&!b.disabled) act[b.dataset.a](b) });
addEventListener('keydown',e=>{ if(e.target.closest?.('button,a')||e.metaKey||e.ctrlKey||!P) return; if(e.key==='Enter') $('.go')?.click(); if(e.key===' '){e.preventDefault();$('.step [data-a="play"]')?.click()} if('123'.includes(e.key)) app.querySelectorAll('[data-a="grade"]')[e.key-1]?.click() });
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installer=e;if(!P) home(true)});
if(!IN_CLAUDE){ navigator.storage?.persist?.().catch(()=>{}); if('serviceWorker' in navigator&&isSecureContext) navigator.serviceWorker.register('sw.js').catch(()=>{}); }
home();
}
