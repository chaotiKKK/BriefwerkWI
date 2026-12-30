'use strict';
// Finite capture session. Raw video never enters the document store.
let stream=null, sampleTimer=0, stopTimer=0, session=0, worker=null, liveRotation=0;
let observations={},conflicts={},liveReads=0,busyFrame=false,lastFrame=null,lastSample=null,steady=0,lastAt=0;
const fieldsForCapture=['first','last','street','num','zip','city'];
function mergeReading(seen,disputes,next){
 const keys=fieldsForCapture.filter(k=>next[k]?.trim());
 let wrongPerson=['first','last'].some(k=>next[k]&&seen[k]&&norm(next[k])!==norm(seen[k]));
 for(let k of keys){
  const v=next[k].trim();
  if(seen[k]&&norm(v)!==norm(seen[k])){
    disputes[k]=[...new Set([...(disputes[k]||[seen[k]]),v])].slice(0,5)
  }else if(!wrongPerson&&!seen[k])seen[k]=v
 }
 return {wrongPerson,complete:fieldsForCapture.every(k=>!!seen[k]),count:keys.length}
}
function endCapture(){
 session++;clearInterval(sampleTimer);clearTimeout(stopTimer);
 if(stream)stream.getTracks().forEach(t=>t.stop());
 stream=null;
 if(worker){worker.terminate();worker=null}
 const v=$('#livevideo');if(v){v.pause();v.srcObject=null}
 lastSample=lastFrame=null;busyFrame=false;steady=0;
}
function statusLive(t,read=false){
 const s=$('#livemsg');if(s&&s.textContent!==t){s.textContent=t;if(read&&state.speak)speak(t,false)}
}
function progressLive(){
 const box=$('#progressLive');if(!box)return;
 const missing=fieldsForCapture.filter(k=>!observations[k]);
 box.innerHTML='<b>'+ (6-missing.length)+' von 6 Angaben erkannt</b><div class="progress"><i style="width:'+((6-missing.length)/6*100)+'%"></i></div><small>'+esc(missing.length?'Noch gesucht · '+missing.map(k=>profileLabels[k]).join(', '):'Alle Angaben gefunden. Bitte kontrollieren.')+'</small>';
}
function finishCapture(reason){
 if(scr!=='live'){endCapture();return}
 endCapture();
 for(const k of fieldsForCapture)if(observations[k]&&norm(profile[k])!==norm(observations[k])){proposed[k]=observations[k];checked[k]=false}
 if(scr==='live'){go('idscan',true);notice(reason);if(state.speak)speak(reason,false)}
}
function difference(a,b){if(!a||!b)return 255;let sum=0;for(let i=0;i<a.length;i++)sum+=Math.abs(a[i]-b[i]);return sum/a.length}
function analyseThumbnail(rgba){
 const gray=new Uint8Array(rgba.length/4);let light=0,edge=0;
 for(let i=0;i<gray.length;i++){
  const p=i*4;gray[i]=(rgba[p]*3+rgba[p+1]*6+rgba[p+2])/10;light+=gray[i];
  if(i%128&&Math.abs(gray[i]-gray[i-1])>20)edge++
 }
 return {gray,light:light/gray.length,edge:edge/gray.length}
}
async function liveFrame(force=false){
 const v=$('#livevideo');if(scr!=='live'||!v||!stream||!v.videoWidth||busyFrame||document.hidden)return;
 const guard=session;
 let small=canvas(128,96),g=small.getContext('2d',{willReadFrequently:true});g.drawImage(v,0,0,128,96);
 const {gray,light,edge}=analyseThumbnail(g.getImageData(0,0,128,96).data);
 let delta=difference(gray,lastSample);lastSample=gray;
 steady=delta<5?steady+1:0;
 if(!force){
  if(light<45||light>248){statusLive('Bitte das Licht anpassen.');return}
  if(edge<.008){statusLive('Dokument größer und gut lesbar ins Bild halten.');return}
  if(lastFrame&&difference(gray,lastFrame)<10&&Date.now()-lastAt<15000){statusLive('Bitte wenden oder das nächste Blatt zeigen.');return}
  if(steady<4){statusLive('Kurz ruhig halten …');return}
 }
 busyFrame=true;lastFrame=gray;steady=0;liveReads++;
 statusLive('Aufnahme '+liveReads+' wird auf diesem Gerät gelesen …');
 try{
  const scale=Math.min(1,2300/Math.max(v.videoWidth,v.videoHeight));
  const w=Math.round(scale*v.videoWidth),h=Math.round(scale*v.videoHeight);
  const c=canvas(liveRotation%2?h:w,liveRotation%2?w:h),ctx=c.getContext('2d');
  ctx.translate(c.width/2,c.height/2);ctx.rotate(liveRotation*Math.PI/2);ctx.drawImage(v,-w/2,-h/2,w,h);
  const jpg=await new Promise(resolve=>c.toBlob(resolve,'image/jpeg',.95));c.width=c.height=1;
  if(guard!==session||document.hidden)return;
  const r=await recognisePage('',0,true,await jpg.arrayBuffer(),guard);
  if(guard!==session||document.hidden||scr!=='live')return;
  const data=addressFromText(r.text);
  const values=mergeReading(observations,conflicts,data);
  if(r.confidence<55)notice('Unsichere Erkennung. Werte einzeln prüfen.');
  progressLive();
  if(Object.keys(conflicts).length)return finishCapture('Unterschiedliche Angaben gefunden. Bitte vergleichen.');
  if(values.complete)return finishCapture('Alle sechs Felder erkannt. Bitte Werte bestätigen.');
  if(liveReads>=18)return finishCapture('Lesepause nach 18 Aufnahmen. Du kannst später fortsetzen.');
  statusLive(values.count?'Erfasst. Jetzt umdrehen oder das nächste Dokument zeigen.':'Noch keine eindeutigen Daten. Bitte näher heran oder drehen.',true);
 }catch(e){if(guard===session)statusLive('Lesen fehlgeschlagen. Licht prüfen oder Fotomodus verwenden.',true)}
 finally{if(guard===session){lastAt=Date.now();busyFrame=false;lastSample=null}}
}
async function openCapture(){
 endCapture();const guard=session;
 liveReads=0;liveRotation=0;lastAt=0;observations={...proposed};conflicts={};progressLive();
 try{
  if(!navigator.mediaDevices?.getUserMedia)throw Error('Kamera');
  let s=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:2304},height:{ideal:1728}},audio:false});
  if(guard!==session||scr!=='live'||document.hidden){s.getTracks().forEach(t=>t.stop());return}
  stream=s;const v=$('#livevideo');v.srcObject=s;await v.play();
  if(guard!==session)return;
  statusLive('Nur Dokumente einer Person zeigen. Bitte kurz ruhig halten.',true);
  sampleTimer=setInterval(()=>liveFrame(),300);
  stopTimer=setTimeout(()=>finishCapture('Kamera nach drei Minuten gestoppt.'),180000);
  s.getVideoTracks()[0].onended=()=>{if(guard===session)finishCapture('Kamera wurde getrennt.')};
 }catch(e){if(guard===session){endCapture();statusLive('Kamera nicht verfügbar. Freigabe prüfen oder einzelne Fotos auswählen.');}}
}
function installLive(){
 views.live=()=>title('Dokumente vorzeigen','Kameramodus')+
 '<video muted playsinline autoplay id="livevideo" style="width:100%;max-height:40vh;border-radius:20px;background:#132e30;object-fit:contain"></video>'+
 '<div class="hint" role="status" id="livemsg">Kamera wird geöffnet …</div><div id="progressLive"></div>'+
 btn('liveStop','Kamera stoppen und prüfen','check')+grid(link('liveForce','Jetzt lesen','scan'),link('liveRotate','Lesen um 90° drehen','undo'))+
 fine('Nur eine Person pro Durchgang. Die App wertet ruhige Bilder lokal aus und stoppt bei vollständigen Angaben, Widersprüchen oder nach drei Minuten. Beim Verlassen der Seite endet die Aufnahme.');
 const result=views.idscan;
 views.idscan=()=>item('live','Dokumente nacheinander vorzeigen','Automatisch lesen, bis Name und Anschrift vorliegen','camera')+Object.keys(conflicts).map(k=>panel('<h3>'+esc(profileLabels[k])+' prüfen</h3>'+conflicts[k].map((s,i)=>item('resolve:'+k+'-'+i,s,'Diesen Wert auswählen','check')).join(''))).join('')+result();
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&scr==='live')finishCapture('Kamera pausiert. Werte prüfen.')});
 window.addEventListener('pagehide',endCapture)
}
if(typeof module!=='undefined')module.exports={mergeReading,difference,analyseThumbnail};