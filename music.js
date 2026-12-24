/* Музыка и звуки экрана. Встроенный сет играет сразу, свои сеты берутся из папки на ноутбуке и никуда не отправляются. */
const BUILTIN={name:'Встроенный сет',tracks:[['Jingle Bells Calm','music/jingle-bells-calm.mp3'],['We Wish You','music/we-wish-you.mp3'],['Christmas Rap','music/christmas-rap.mp3']].map(([title,url])=>({title,url}))};
const clean=n=>n.replace(/\.[^.]+$/,'').replace(/^\d+\s+/,'');
export const M={sets:[BUILTIN],set:0,on:false,vol:.8,title:'',special:{},unlocked:false};
let ctx,master,musicBus,sfx,an,buf,deck=null,queue=[],listeners=new Set(),duckTo=1,tok=0;
export const onChange=f=>listeners.add(f);const emit=()=>listeners.forEach(f=>f());
export function unlock(){
  if(!ctx){ctx=new (window.AudioContext||window.webkitAudioContext)();master=ctx.createDynamicsCompressor();master.threshold.value=-8;master.ratio.value=6;master.connect(ctx.destination);
    musicBus=ctx.createGain();musicBus.gain.value=M.vol;an=ctx.createAnalyser();an.fftSize=512;an.smoothingTimeConstant=.6;buf=new Uint8Array(an.frequencyBinCount);musicBus.connect(an);musicBus.connect(master);sfx=ctx.createGain();sfx.gain.value=.9;sfx.connect(master)}
  M.unlocked=true;return ctx.resume()}
const ramp=(p,v,t)=>{const n=ctx.currentTime;p.cancelScheduledValues(n);p.setValueAtTime(p.value,n);p.linearRampToValueAtTime(v,n+t)};
const applyVol=(t=.4)=>ctx&&ramp(musicBus.gain,M.vol*duckTo,t);
export function setVol(v,quiet){M.vol=Math.max(0,Math.min(1,v));applyVol(.1);quiet||emit()}
export function duck(v,t=.5){duckTo=v;applyVol(t)}
function kill(d,t){if(!d)return;clearInterval(d.iv);ramp(d.g.gain,0,t);setTimeout(()=>{d.a.pause();d.a.removeAttribute('src');d.a.load();d.g.disconnect();if(d.obj)URL.revokeObjectURL(d.obj)},t*1000+100)}
function fire(tr,fade,done){
  const my=++tok,a=new Audio(),g=ctx.createGain(),d={a,g,obj:null};a.src=tr.file?(d.obj=URL.createObjectURL(tr.file)):tr.url;a.preload='auto';g.gain.value=0;ctx.createMediaElementSource(a).connect(g);g.connect(musicBus);
  let ended=false;const fin=()=>{if(ended||my!==tok)return;ended=true;done()};
  a.onended=fin;a.onerror=()=>setTimeout(fin,800);d.iv=setInterval(()=>{if(a.duration&&a.duration-a.currentTime<3)fin()},300);
  kill(deck,fade);deck=d;a.play().then(()=>deck===d&&ramp(g.gain,1,fade)).catch(()=>{});M.title=clean(tr.title);M.on=true;emit()}
export function next(fade=3){
  if(!ctx)return;const s=M.sets[M.set];if(!queue.length){queue=s.tracks.map((_,i)=>i);for(let i=queue.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[queue[i],queue[j]]=[queue[j],queue[i]]}
    if(queue.length>1&&clean(s.tracks[queue[0]].title)===M.title)queue.push(queue.shift())}
  fire(s.tracks[queue.shift()],fade,()=>next(3))}
export function choose(i){if(!M.sets[i])return;M.set=i;queue=[];M.on?next(1.5):emit()}
export function toggle(){if(!ctx)return;if(M.on){M.on=false;tok++;kill(deck,.8);deck=null;emit()}else next(.8)}
/* отдельный трек (победитель, финал); нет файла — продолжает играть сет */
export function special(k){const t=M.special[k];if(!ctx||!t)return false;fire(t,.15,()=>next(3));return true}
/* ---- своя папка: подпапки становятся сетами, выбор помнит браузер ---- */
const idb=()=>new Promise((r,j)=>{const q=indexedDB.open('candle-music',1);q.onupgradeneeded=()=>q.result.createObjectStore('f');q.onsuccess=()=>r(q.result);q.onerror=()=>j(q.error)});
const tx=(d,m,f)=>new Promise((r,j)=>{const t=d.transaction('f',m),q=f(t.objectStore('f'));t.oncomplete=()=>r(q?.result);t.onerror=()=>j(t.error);t.onabort=()=>j(t.error)});
function build(list){const by=new Map(),sp={};
  for(const {path,file} of list){const p=path.split('/'),name=p.pop();if(!/\.(mp3|m4a|aac|wav|ogg|flac)$/i.test(name)||name.startsWith('.'))continue;
    if(/^финал/i.test(name.normalize('NFC')))sp.finale={title:name.normalize('NFC').replace(/^финал\s*-\s*/i,''),file};else if(/^победитель/i.test(name.normalize('NFC')))sp.winner={title:name.normalize('NFC').replace(/^победитель\s*-\s*/i,''),file};
    else{const s=(p.length>1?p[1]:p[0]||'Моя музыка').normalize('NFC');by.has(s)||by.set(s,[]);by.get(s).push({title:name.normalize('NFC'),file})}}
  const sets=[...by].sort((a,b)=>a[0].localeCompare(b[0],'ru',{numeric:true})).map(([name,t])=>({name:name.replace(/^\d+\s+/,''),tracks:t.sort((a,b)=>a.title.localeCompare(b.title,'ru',{numeric:true}))}));
  if(!sets.length)return 0;M.sets=[...sets,BUILTIN];M.special=sp;M.set=0;queue=[];emit();return list.length}
export async function loadFolder(files){const list=[...files].map(f=>({path:f.webkitRelativePath||f.name,file:f})),n=build(list);if(!n)return{n:0};
  try{await navigator.storage?.persist?.();const data=await Promise.all(list.filter(x=>/\.(mp3|m4a|aac|wav|ogg|flac)$/i.test(x.path)).map(async x=>({path:x.path,type:x.file.type||'audio/mpeg',b:await x.file.arrayBuffer()})));
    const d=await idb();await tx(d,'readwrite',s=>{s.clear();data.forEach((x,i)=>s.put(x,i))});return{n:data.length,saved:true}}catch(e){return{n,saved:false}}}
export async function restore(){try{const d=await idb(),a=await tx(d,'readonly',s=>s.getAll());if(a?.length)build(a.map(x=>({path:x.path,file:new Blob([x.b],{type:x.type})})))}catch(e){}}
/* ---- уровень баса для гирлянды: 0…1 ---- */
let avg=0;export function beat(){if(!an||!M.on)return 0;an.getByteFrequencyData(buf);let s=0;for(let i=1;i<6;i++)s+=buf[i];s/=1275;avg+=(s-avg)*.04;return Math.max(0,Math.min(1,(s-avg)*5+.15))}
/* ---- звуки, собраны из осцилляторов ---- */
function tone(f,at,len,vol,type='sine',slide){const t=ctx.currentTime+at,o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(slide,t+len);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(g);g.connect(sfx);o.start(t);o.stop(t+len+.05)}
let nb;function noise(at,len,vol,freq,q=.8,type='bandpass'){if(!nb){nb=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
  const t=ctx.currentTime+at,s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=nb;s.loop=true;f.type=type;f.frequency.value=freq;f.Q.value=q;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+len);s.connect(f);f.connect(g);g.connect(sfx);s.start(t,Math.random());s.stop(t+len+.05)}
const bell=(f,at,v=.16)=>[[1,1],[2.76,.45],[5.4,.2]].forEach(([m,k])=>tone(f*m,at,1.6/m+.3,v*k));
const S=f=>(...a)=>{if(ctx&&M.unlocked)f(...a)};
export const chime=S(()=>[1318.5,1568,2093,2637].forEach((f,i)=>bell(f,i*.11)));
export const tick=S(()=>{noise(0,.05,.5,2600,3);tone(1250,0,.05,.16,'square')});
export const roll=S(sec=>{const n=Math.floor(sec*19);for(let i=0;i<n;i++){const k=i/n;noise(i/19,.075,.05+.2*k*k,220+500*k,.7);if(!(i%2))noise(i/19,.05,.03+.1*k,3200,.6)}});
export const fanfare=S(()=>{const br=(f,at,len,v=.07)=>[-4,0,4].forEach(c=>tone(f*2**(c/1200),at,len,v,'sawtooth'));[[392,0,.16],[392,.17,.16],[392,.34,.16],[523.3,.51,.5],[415.3,1.02,.3],[466.2,1.34,.3]].forEach(([f,a,l])=>{br(f,a,l);br(f*1.26,a,l,.05)});[523.3,659.3,784,1046.5].forEach(f=>br(f,1.68,2.2,.06));noise(1.68,2.4,.35,6000,.4,'highpass');tone(110,1.68,.7,.6,'sine',40);[1046.5,1318.5,1568,2093,2637].forEach((f,i)=>bell(f,1.9+i*.09,.1))});
export const boom=S(()=>{tone(150,0,.8,.7,'sine',35);noise(0,.9,.28,500,.5,'lowpass');noise(.12,1.1,.07,5200,.5)});
export const count=S(last=>{bell(last?1046.5:523.3,0,.3);tone(80,0,.35,.6,'sine',45)});
