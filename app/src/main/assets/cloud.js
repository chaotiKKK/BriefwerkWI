'use strict';
const firebaseConfig={apiKey:"AIzaSyADrYtNnmS2aD7mn1JSVBCjyO7kiSNlpbQ",authDomain:"chaoskkkreature.firebaseapp.com",projectId:"chaoskkkreature",storageBucket:"chaoskkkreature.firebasestorage.app",messagingSenderId:"1071861828990",appId:"1:1071861828990:web:2bd04235f8b6199432772f",measurementId:"G-HPGFYN8RJX"};
const cloudState=()=>state.cloud||(state.cloud={uid:'',idToken:'',refreshToken:'',expiry:0,lastSync:0,pending:false});
let cloudTimer=0,cloudBusy=false;
function isBrowser(){return typeof location!=='undefined' && (location.protocol==='https:'||location.protocol==='http:')}
function cloudReady(){return (isBrowser()||typeof Device!=='undefined') && firebaseConfig.apiKey && firebaseConfig.projectId}
async function cloudFetch(url,opts){
 opts=opts||{};
 if(typeof Device!=='undefined' && typeof Device.http==='function'){
   const r=JSON.parse(Device.http(opts.method||'GET',url,JSON.stringify(opts.headers||{}),opts.body||''));
   return {ok:r.status>=200&&r.status<300,status:r.status,json:async()=>JSON.parse(r.body||'{}'),text:async()=>r.body||''};
 }
 return fetch(url,opts);
}
function cloudStatusText(){const c=cloudState();if(!cloudReady())return 'Nicht verfügbar';if(!c.uid)return 'Nicht angemeldet';return 'Anonym angemeldet · '+c.uid.slice(0,8)+'… · Letzter Abgleich '+(c.lastSync?date(c.lastSync):'nie')}
function cloudErr(j){
 const code=j&&j.error&&j.error.message?String(j.error.message):'';
 if(/OPERATION_NOT_ALLOWED/i.test(code))return 'Anonyme Anmeldung ist in der Firebase-Konsole deaktiviert.';
 if(/INVALID_API_KEY|API_KEY_INVALID/i.test(code))return 'Ungültiger API-Schlüssel.';
 if(/EMAIL_EXISTS|INVALID_EMAIL/i.test(code))return 'Anmeldefehler.';
 if(/TOO_MANY_ATTEMPTS/i.test(code))return 'Zu viele Versuche. Bitte später erneut.';
 if(/NETWORK|FETCH/i.test(code))return 'Netzwerkfehler.';
 return code?code:'Unbekannter Fehler.'
}
async function cloudSignIn(){
 if(!cloudReady())return false;
 const c=cloudState();
 if(c.disabled)return false;
 if(c.uid && c.idToken && Date.now() < c.expiry-60000) return true;
 if(c.refreshToken){
   try{
     const r=await cloudFetch('https://securetoken.googleapis.com/v1/token?key='+firebaseConfig.apiKey,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=refresh_token&refresh_token='+encodeURIComponent(c.refreshToken)});
     const j=await r.json();
     if(j.id_token){c.idToken=j.id_token;c.refreshToken=j.refresh_token||c.refreshToken;c.expiry=Date.now()+Number(j.expires_in||3600)*1000;c.uid=j.user_id||c.uid;persist();return true}
     notice('Token-Erneuerung fehlgeschlagen: '+cloudErr(j));
   }catch(e){notice('Netzwerkfehler bei der Token-Erneuerung.')}
 }
 try{
   const r=await cloudFetch('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key='+firebaseConfig.apiKey,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({returnSecureToken:true})});
   const j=await r.json();
   if(j.idToken){c.uid=j.localId;c.idToken=j.idToken;c.refreshToken=j.refreshToken;c.expiry=Date.now()+Number(j.expiresIn||3600)*1000;persist();return true}
   notice('Anmeldung fehlgeschlagen: '+cloudErr(j));
 }catch(e){notice('Netzwerkfehler bei der Anmeldung.')}
 return false
}
function cloudPayload(){return {drafts:state.drafts,profiles:state.profiles,baRecords:state.baRecords||[],theme:state.theme,large:state.large,speak:state.speak,auto:state.auto,ts:Date.now()}}
async function deriveKey(passphrase,salt){
 const enc=new TextEncoder();
 const base=await crypto.subtle.importKey('raw',enc.encode(passphrase||'briefwerk-wi'),{name:'PBKDF2'},false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',salt:enc.encode(salt||'briefwerk-wi-v1'),iterations:100000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
async function encryptPayload(obj){
 if(!crypto||!crypto.subtle)return btoa(JSON.stringify(obj));
 const c=cloudState();
 const pass=c.passphrase||c.uid||'briefwerk-wi';
 const salt=c.passphrase?'briefwerk-wi-v1':(c.uid||'salt');
 const key=await deriveKey(pass,salt);
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(JSON.stringify(obj)));
 const buf=new Uint8Array(iv.byteLength+ct.byteLength);buf.set(iv,0);buf.set(new Uint8Array(ct),iv.byteLength);
 return btoa(String.fromCharCode(...buf))
}
async function decryptPayload(b64){
 if(!b64)return null;
 try{
   if(!crypto||!crypto.subtle)return JSON.parse(atob(b64));
   const c=cloudState();
   const pass=c.passphrase||c.uid||'briefwerk-wi';
   const salt=c.passphrase?'briefwerk-wi-v1':(c.uid||'salt');
   const key=await deriveKey(pass,salt);
   const buf=Uint8Array.from(atob(b64),ch=>ch.charCodeAt(0));
   const iv=buf.slice(0,12);const ct=buf.slice(12);
   const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv},key,ct);
   return JSON.parse(new TextDecoder().decode(pt));
 }catch(e){return null}
}
function toFirestoreValue(v){
 if(v===null||v===undefined)return {nullValue:null};
 if(typeof v==='string')return {stringValue:v};
 if(typeof v==='boolean')return {booleanValue:v};
 if(typeof v==='number')return Number.isInteger(v)?{integerValue:String(v)}:{doubleValue:v};
 if(Array.isArray(v))return {arrayValue:{values:v.map(toFirestoreValue)}};
 if(typeof v==='object')return {mapValue:{fields:Object.fromEntries(Object.entries(v).map(([k,val])=>[k,toFirestoreValue(val)]))}};
 return {stringValue:String(v)}
}
function fromFirestoreValue(v){
 if(!v)return null;
 if('stringValue' in v)return v.stringValue;
 if('booleanValue' in v)return v.booleanValue;
 if('integerValue' in v)return Number(v.integerValue);
 if('doubleValue' in v)return v.doubleValue;
 if('nullValue' in v)return null;
 if('arrayValue' in v)return (v.arrayValue.values||[]).map(fromFirestoreValue);
 if('mapValue' in v){const o={};for(const k in (v.mapValue.fields||{}))o[k]=fromFirestoreValue(v.mapValue.fields[k]);return o}
 return null
}
async function cloudPull(){
 const c=cloudState();if(!c.uid||!c.idToken)return false;
 const url='https://firestore.googleapis.com/v1/projects/'+firebaseConfig.projectId+'/databases/(default)/documents/users/'+c.uid+'/app/state?key='+firebaseConfig.apiKey;
 try{
   const r=await cloudFetch(url,{headers:{'Authorization':'Bearer '+c.idToken}});
   if(r.status===404)return true;
   if(!r.ok)throw new Error('HTTP '+r.status);
   const j=await r.json();
   let raw=null;
   if(j.fields&&j.fields.enc&&j.fields.enc.stringValue)raw=await decryptPayload(j.fields.enc.stringValue);
   else if(j.fields&&j.fields.json)raw=fromFirestoreValue(j.fields.json);
   if(raw&&raw.ts && raw.ts>(state.lastCloudTs||0)){
     const mergeArr=(local,remote)=>{
       const map=new Map(local.map(x=>[x.id,x]));
       for(const x of remote){const l=map.get(x.id);if(!l|| (x.time||0)>=(l.time||0))map.set(x.id,x)}
       return [...map.values()];
     };
     if(Array.isArray(remote.drafts))state.drafts=mergeArr(state.drafts||[],remote.drafts);
     if(Array.isArray(remote.profiles))state.profiles=mergeArr(state.profiles||[],remote.profiles);
     if(Array.isArray(remote.baRecords))state.baRecords=mergeArr(state.baRecords||[],remote.baRecords);
     if(remote.theme)state.theme=remote.theme;
     if(typeof remote.large==='boolean')state.large=remote.large;
     if(typeof remote.speak==='boolean')state.speak=remote.speak;
     if(typeof remote.auto==='boolean')state.auto=remote.auto;
     state.lastCloudTs=raw.ts;
     persist();
   }
   return true;
 }catch(e){return false}
}
async function cloudPush(){
 const c=cloudState();if(!c.uid||!c.idToken)return false;
 const url='https://firestore.googleapis.com/v1/projects/'+firebaseConfig.projectId+'/databases/(default)/documents/users/'+c.uid+'/app/state?key='+firebaseConfig.apiKey;
 const enc=await encryptPayload(cloudPayload());
 const body={fields:{enc:{stringValue:enc},ts:{integerValue:String(Date.now())}}};
 try{
   const r=await cloudFetch(url+'?updateMask.fieldPaths=enc&updateMask.fieldPaths=ts',{method:'PATCH',headers:{'Authorization':'Bearer '+c.idToken,'Content-Type':'application/json'},body:JSON.stringify(body)});
   if(!r.ok)throw new Error('HTTP '+r.status);
   c.lastSync=Date.now();persist();return true;
 }catch(e){c.pending=true;persist();return false}
}
async function cloudSync(force=false){
 if(!cloudReady()||cloudBusy)return false;
 cloudBusy=true;
 try{
   const ok=await cloudSignIn();
   if(!ok){cloudBusy=false;return false}
   const pulled=await cloudPull();
   const pushed=await cloudPush();
   const c=cloudState();c.pending=!(pulled&&pushed);c.lastSync=pulled&&pushed?Date.now():c.lastSync;persist();
   if(force)notice(pushed?'Abgleich abgeschlossen.':'Abgleich fehlgeschlagen. Daten bleiben lokal.');
   render();
   return pushed;
 }finally{cloudBusy=false}
}
function scheduleCloud(){if(!cloudReady())return;clearTimeout(cloudTimer);cloudTimer=setTimeout(()=>cloudSync(false),1200)}
const _persist=persist;
persist=function(){const r=_persist();scheduleCloud();return r};
function cloudView(){
 const c=cloudState();
 return title('Konto und Abgleich')+hint('Anonyme Anmeldung. Kein Passwort, kein Konto bei der Stadt. Daten werden verschlüsselt übertragen und deinem Gerät zugeordnet.')+
 panel('<h3>Status</h3><p>'+esc(cloudStatusText())+'</p>'+(c.uid?'<small>UID: '+esc(c.uid)+'</small>':'')+(c.pending?'<small class="warn">Ausstehende Änderungen werden bei Verbindung gesendet.</small>':''))+
 panel('<h3>Verschlüsselung</h3>'+field('cloud.passphrase','Passphrase (optional)',c.passphrase||'','password','Für geräteübergreifenden Zugriff')+'<small>Ohne Passphrase wird ein gerätegebundener Schlüssel verwendet. Änderungen werden vor dem Upload verschlüsselt (AES-GCM).</small>')+
 '<div class="stack">'+btn('syncNow','Jetzt abgleichen','send')+link('cloudOff','Cloud-Abgleich deaktivieren','close')+'</div>'+
 fine('Dokumente bleiben auf diesem Gerät. Entwürfe, Profile und Einstellungen werden abgeglichen. Cloud-Speicherung kann persönliche Daten enthalten. Für echten Datenschutz Firestore-Sicherheitsregeln prüfen.')
}
Object.assign(views,{cloud:cloudView});
if(cloudReady()&&typeof navigator!=='undefined'){cloudSignIn().then(()=>cloudSync(false)).catch(()=>{})}