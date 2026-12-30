/* The hand data on this site is encrypted. The passcode makes the key (PBKDF2, then AES-GCM); it never leaves the device. */
(()=>{
const SALT="uOMvq0/q0ANKNHtLcGiiwA==",ITER=600000,KEY="hand-trainer-key",enc=new TextEncoder(),root=document.documentElement;
const un64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),to64=b=>btoa(String.fromCharCode(...new Uint8Array(b)));
const kept={get(){try{return localStorage.getItem(KEY)}catch{return null}},set(v){try{localStorage.setItem(KEY,v)}catch{}}};
let key=null,open;const ready=new Promise(r=>open=r);
root.classList.add("locked");
const path=u=>"d/"+u.replace(/\//g,"-").replace(".json",".bin");
async function bytes(u,tell){const r=await fetch(path(u));if(!r.ok)throw Error(u+" "+r.status);if(!tell||!r.body)return new Uint8Array(await r.arrayBuffer());
 const rd=r.body.getReader(),parts=[];let n=0;for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);n+=value.length;tell(n)}
 return new Uint8Array(await new Blob(parts).arrayBuffer())}
const plain=(k,u,b)=>crypto.subtle.decrypt({name:"AES-GCM",iv:b.slice(0,12),additionalData:enc.encode(u)},k,b.slice(12));
async function unpack(u,tell){const p=await plain(key,u,await bytes(u,tell));return JSON.parse(await new Response(new Blob([p]).stream().pipeThrough(new DecompressionStream("gzip"))).text())}
window.trainerData=async(u,tell)=>{await ready;return unpack(u,tell)};
const load=raw=>crypto.subtle.importKey("raw",raw,"AES-GCM",false,["decrypt"]);
async function raw(pass){const base=await crypto.subtle.importKey("raw",enc.encode(pass.toLowerCase().replace(/[^a-z0-9]/g,"")),"PBKDF2",false,["deriveBits"]);return crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:un64(SALT),iterations:ITER},base,256)}
/* true if this key opens the data, false if not; throws if the site could not be reached */
async function opens(k){const b=await bytes("check.json");try{await plain(k,"check.json",b);return true}catch{return false}}
/* "Add as app": the browser's own install prompt where there is one, otherwise the steps for this device */
let dp=null;addEventListener("beforeinstallprompt",e=>{e.preventDefault();dp=e});addEventListener("appinstalled",()=>document.getElementById("inst")?.remove());
function inst(){if(matchMedia("(display-mode: standalone)").matches||navigator.standalone||document.getElementById("inst"))return;
 const d=document.createElement("div");d.id="inst";d.innerHTML='<button type="button">Add as app</button><p role="status" hidden></p>';document.body.append(d);
 const b=d.firstChild,m=d.lastChild;b.onclick=async()=>{if(dp){dp.prompt();await dp.userChoice;dp=null;return}
  const ua=navigator.userAgent,ios=/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1);
  m.hidden=false;m.textContent=ios?"In Safari, tap the Share button, then Add to Home Screen.":/Android/.test(ua)?"Open the browser menu, then tap Add to Home screen or Install app.":"In Chrome or Edge, open the browser menu, then Cast, save and share, then Install page as app."}}
function unlock(k){key=k;root.classList.remove("locked");document.getElementById("lock")?.remove();open();inst()}
function ask(){const f=document.createElement("form");f.id="lock";f.innerHTML='<h1>Hand trainer</h1><label for="pass">Passcode</label><input id="pass" type="password" autocomplete="current-password" autocapitalize="none" autocorrect="off" spellcheck="false" required><button type="submit">Unlock</button><p id="lockmsg" role="status">You only need to do this once on each device.</p>';
 document.body.prepend(f);const p=f.querySelector("input"),b=f.querySelector("button"),m=f.querySelector("#lockmsg"),note=m.textContent;
 f.onsubmit=async e=>{e.preventDefault();b.disabled=true;b.textContent="Unlocking";m.className="";m.textContent=note;
  try{const r=await raw(p.value),k=await load(r);if(await opens(k)){kept.set(to64(r));return unlock(k)}m.className="bad";m.textContent="That passcode isn't right. Check it and try again.";p.select()}
  catch{m.className="bad";m.textContent="The site couldn't be reached. Check your connection and try again."}
  b.disabled=false;b.textContent="Unlock"};p.focus()}
(async()=>{const s=kept.get();if(s)try{const k=await load(un64(s));if(await opens(k))return unlock(k)}catch{}ask()})();
})();
