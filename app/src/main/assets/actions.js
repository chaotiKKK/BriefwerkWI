let afterLetter='',attachMode=false,approved=false,modalReturn='',letterSignature='',letterDoc=null;
function refresh(){let y=window.scrollY;persist();render();window.scrollTo(0,y)}
function draftTouch(){if(d){d.time=Date.now();approved=false}}
function change(e){
 const el=e.target,k=el.dataset.key;
 if(!k)return;
 if(k.startsWith('usevalue.')){checked[k.split('.')[1]]=el.checked;return}
 if(k.startsWith('proposed.')){proposed[k.split('.')[1]]=el.value;return}
 if(['large','speak','voiceOK','flow','auto'].includes(k)){
   state[k]=el.checked;
   if(k==='flow'&&el.checked){state.voiceOK=true;state.speak=true}
   if(!state.voiceOK||!state.speak)state.flow=false;
   req('silence');mic=false;voiceStatus('');refresh();if(k==='auto')scheduleUpdate();return;
 }
 const value=el.type==='checkbox'?el.checked:el.value;
 const [part,id]=k.split('.');
 if(k==='approved'){approved=value;return}
 if(k==='mode'){mode=value||'Farbe';return}
 if(k==='text'){get(docId).text=value}
 else if(k==='rename')return;
 else if(part==='p')profile[id]=value;
 else if(part==='cloud'){const cc=state.cloud||(state.cloud={});cc[id]=value;persist();return}
 else if(part==='ba'){if(!baDraft)baDraft={};baDraft[id]=value;return}
 else{
  if(!d)return;
  draftTouch();
  if(part==='a')d.answers[id]=value;
  else if(part==='proof'){
   let labels=checks(templates[d.key],d.answers,d.info?.todo||[]);
   d.checks[labels[+id]]=value
  }
  else if(k==='roleName')d.role=value==='In Vertretung'?'represent':'self';
  else if(id)d[part][id]=value;
  else d[k]=value;
  if(scr==='wizard'&&$('#bar')){
   let t=templates[d.key],fields=t.fields.filter(f=>f.required&&active(f,d.answers,t));
   let n=fields.filter(f=>d.answers[f.key]?.trim()).length;
   $('#count').textContent=n+' von '+fields.length+' für diese Vorlage benötigten Angaben';$('#bar').style.width=(100*n/Math.max(1,fields.length))+'%';
  }
 }
 clearTimeout(saveTimer);saveTimer=setTimeout(persist,400);
 if(el.tagName==='SELECT'||k==='pdf')refresh()
}
document.addEventListener('input',e=>{if(e.target.tagName!=='SELECT')change(e)});
document.addEventListener('change',e=>{if(e.target.tagName==='SELECT')change(e)});
function begin(key){
 const t=templates[key];
 if(!t)return;
 if(d.key!==key){d.answers={};d.checks={}}
 d.key=key;d.external=t.route===-2?'Familienkasse':t.route===-3?'Wohngeldstelle':'';
 if(t.route< -1)d.route=-1;
 else if(t.route>=0)d.route=t.route;
 if(key==='extend'&&d.due&&!d.answers.due)d.answers.due=isoDate(d.due);
 if(key==='proof'&&d.info?.todo.length&&!d.answers.topic)d.answers.topic=d.info.todo.join(', ');
 if(key==='review'&&d.info?.cue&&!d.answers.topic)d.answers.topic='Bezug auf die Passage „'+d.info.cue+'“';
 if(!d.title||!d.body)d.title=t.title;
 draftTouch();go('wizard')
}
function generate(){
 let t=templates[d.key],errors=validate(t,d.answers);
 if(errors.length){notice('Bitte ergänzen oder prüfen · '+errors.slice(0,3).join(' · '));return}
 d.agent=name(d.agentContact);
 if(d.role==='represent'&&(!name(d.person)||!d.agent))return notice('Bitte beide Personen angeben.');
 const text=compose(t,d.answers,d);
 function apply(){d.title=t.id==='reply'?(d.answers.topic||d.title||'Anschreiben').split('\n')[0].slice(0,120):t.title;d.body=text;d.generated=text;draftTouch();go('edit')}
 if(d.body&&d.body!==d.generated&&d.body!==text)ask('Bisherigen Text ersetzen?','Deine manuellen Änderungen im Nachrichtentext würden durch den neuen Entwurf ersetzt.','Ersetzen',apply);else apply()
}
function inquiry(){
 const topic=d.external||d.info?.ext||'mein Anliegen';
 fresh();d.inquiry=true;d.title='Frage zur Zuständigkeit · '+topic;
 d.body='Sehr geehrte Damen und Herren,\n\nbitte teilen Sie mir mit, ob Ihre Stelle für mein Anliegen ('+topic+') zuständig ist und auf welchem Weg ich die Unterlagen einreichen kann. Falls eine andere Stelle zuständig ist, bitte ich um deren Kontaktdaten.\n\nVielen Dank und freundliche Grüße';
 topPage('edit')
}
function saveLetter(next){
 if(!d.body.trim())return notice('Bitte eine Nachricht eingeben.');
 let payload={name:'Anschreiben-'+date(Date.now())+'.pdf',sender:sender(),title:d.title,ref:formatRef(),to:letterTarget(),body:d.body};
 const signature=JSON.stringify(payload);
 afterLetter=next;
 if(signature===letterSignature&&get(letterDoc?.id)){handleLetter(letterDoc);return}
 letterSignature=signature;letterDoc=null;
 busy('Anschreiben erstellen …');req('letter',payload)
}
function handleLetter(x){
 letterDoc=x;const next=afterLetter;afterLetter='';
 if(next==='send'){launch(x);return}
 openDoc(x.id);notice('PDF in der Ablage gespeichert')
}
function launch(letter){
 const p=realContact();
 const files=[...new Set([letter?.id,...d.attach].filter(Boolean))].map(id=>{const {id:key,name,mime,size}=get(id);return {id:key,name,mime,size}});
 const fields={'Name':p.last,'Vorname':p.first,'Straße/Postfach':p.street,'Nr.':p.num,'Ort':p.city,'Postleitzahl':p.zip,'E-Mail-Adresse':p.email,'E-Mail-Adresse bestätigen':p.email,'Telefonnummer':p.tel,'Aktenzeichen':d.ref,'Kundennummer':d.customer,'Betreff':d.title,'Nachricht':d.body,'Ihre Nachricht':d.body,'Mitteilung':d.body,'Bemerkungen':d.body};
 if(!persist())return;
 req('portal',{office:where(d.route),area:routeName(d.route),fields,docs:files});approved=false;
 if($('[data-key=approved]'))$('[data-key=approved]').checked=false
}
async function receive(kind,value){
 if(kind==='voice'){voiceCommand(value);return}
 if(kind==='idle'){mic=false;voiceStatus('');if(value)notice(value);return}
 if(kind==='again'){if(state.flow&&state.speak&&state.voiceOK&&!document.hidden)capture();return}
 if(kind==='identity'){busy('');if(scr!=='idscan'){req('forget',{id:value.id});notice('Bitte den Datenabgleich erneut öffnen.');return}await scanPersonalFile(value);return}
 if(kind==='work'){busy(value);return}
 if(kind==='notice'){notice(value);return}
 busy('');
 if(kind==='closed'){go('finish');return}
 if(kind==='cancel')return;
 if(kind==='done'||kind==='error'){notice(value);return}
 if(kind==='photo'){
   busy('Aufnahme vorbereiten …');
   try{
    photo=await imageFrom('view/'+value.id+'/0');
    resetCrop();
    if(scr!=='scanner')go('scanner');
    go('crop')
   }catch(e){notice('Kein lesbares Foto. Bitte JPG oder PNG auswählen.')}
   finally{req('delete',{id:value.id});busy('')}
   return
 }
 if(!['import','receipt','letter','scan'].includes(kind))return;
 newDoc(value);
 if(kind==='letter'){handleLetter(value);return}
 if(kind==='receipt'&&d){d.proofs.push(value.id);refresh();return}
 if(kind==='scan'){pages=[];pageIndex=0}
 if(attachMode&&d){
   d.attach.push(value.id);attachMode=false;
   if(kind==='scan'&&trail[trail.length-1]==='attachments')trail.pop();
   go('attachments',true);return
 }
 if(viewable(value)){await readDoc(value);fromDoc(value)}
 else{fresh();d.attach.push(value.id);d.title='Unterlagen nachreichen';topPage('edit');notice('Word-Datei als Anlage hinzugefügt.')}
}
function dropDoc(x){
 const referenced=state.drafts.some(q=>q.source===x.id||q.proofs.includes(x.id)||q.attach.includes(x.id));
 if(referenced)return notice('Noch mit einem Vorgang verknüpft. Erst den Vorgang löschen oder die Anlage abwählen.');
 ask('Datei löschen?',x.name+' wird aus der App entfernt.','Löschen',()=>{state.docs=state.docs.filter(z=>z.id!==x.id);if(persist())req('delete',{id:x.id});topPage('library')})
}
function transfer(){
 if(!approved||!$('[data-key=approved]')?.checked)return notice('Bitte zuerst die Angaben bestätigen.');
 if(!routes[d.route]||d.external)return notice('Bitte Empfänger prüfen.');
 if(!d.attach.length&&(!d.body.trim()||d.pdf===false))return notice('Bitte eine Datei auswählen oder die Nachricht als PDF hinzufügen.');
 if(d.status!=='Entwurf')return ask('Schon eingereicht?','Prüfe vor einem erneuten Versuch den bisherigen Eingang. Der lokale Vermerk wird zurückgesetzt.','Neu öffnen',()=>{d.status='Entwurf';transfer()});
 if(d.body.trim()&&d.pdf!==false)saveLetter('send');else launch()
}
async function action(code){
 const [a,v]=code.split(':'),x=get(docId);
 switch(a){
 case 'live':req('silence');go('live',true);await openCapture();break;
 case 'liveStop':finishCapture('Kamera gestoppt. Bitte die Daten prüfen.');break;
 case 'liveForce':await liveFrame(true);break;
 case 'liveRotate':liveRotation=(liveRotation+1)%4;lastFrame=null;steady=0;statusLive('Leserichtung '+liveRotation*90+'°');break;
 case 'resolve':{const [key,index]=v.split('-');proposed[key]=conflicts[key][Number(index)];checked[key]=false;delete conflicts[key];refresh();break}
 case 'idscan':startComparison();break;
 case 'scanNew':profile={};go('profile');startComparison();break;
 case 'identityCamera':req('camera',{purpose:'identity'});break;
 case 'identityOpen':req('open',{purpose:'identity'});break;
 case 'identityExisting':go('existing');break;
 case 'identityDoc':goBack();compareCandidate(get(v).text);break;
 case 'docPerson':profile={};go('profile');startComparison();compareCandidate(x.text);break;
 case 'applyvalues':{
   if(Object.keys(conflicts).length)return notice('Erst die abweichenden Angaben klären.');
   let n=0;
   for(const k of Object.keys(profileLabels))if(checked[k]&&proposed[k]?.trim()){profile[k]=proposed[k].trim();n++}
   if(!n)return notice('Bitte mindestens ein Feld markieren.');
   proposed={};checked={};observations={};conflicts={};goBack();notice('Übernommen. Bitte das Profil noch speichern.');break}
 case 'listen':capture();break;
 case 'say':explain();break;
 case 'access':case 'compare':case 'deadlines':go(a);break;
 case 'update':req('update',{silent:false});break;
 case 'nav':
  if(['crop','scanner'].includes(scr)&&pages.length)return;
  formMode=false;attachMode=false;topPage(v);break;
 case 'themes':go('themes');break;
 case 'theme':state.theme=v;refresh();break;
 case 'about':go('about');break;
 case 'contacts':go('contacts');break;
 case 'ba':go('ba');break;
 case 'baAdd':baEditingId='';baDraft={id:uid(),kind:'bescheid',title:'',ref:'',date:'',due:'',amount:'',office:'',note:'',time:Date.now()};go('baEdit');break;
 case 'baEdit':{const id=v;baEditingId=id;const r=state.baRecords.find(x=>x.id===id);baDraft=r?Object.assign({},r):{id:uid(),kind:'bescheid',title:'',ref:'',date:'',due:'',amount:'',office:'',note:'',time:Date.now()};go('baEdit');break}
 case 'baSave':{
  if(!baDraft.title&&!baDraft.ref)return notice('Bitte Bezeichnung oder Aktenzeichen eintragen.');
  baDraft.id=baDraft.id||uid();baDraft.time=Date.now();
  const idx=state.baRecords.findIndex(x=>x.id===baDraft.id);
  if(idx>=0)state.baRecords[idx]=Object.assign({},baDraft);else state.baRecords.push(Object.assign({},baDraft));
  baEditingId='';baDraft={};persist();scheduleCloud();go('ba');notice('Gespeichert.');break}
 case 'baDel':{const id=v;ask('Eintrag löschen?','Der Eintrag wird entfernt.','Löschen',()=>{state.baRecords=state.baRecords.filter(x=>x.id!==id);persist();scheduleCloud();refresh()});break}
 case 'cloud':go('cloud');break;
 case 'syncNow':cloudSync(true).catch(()=>{});break;
 case 'cloudOff':state.cloud=Object.assign(cloudState(),{disabled:true,uid:'',idToken:'',refreshToken:''});persist();render();notice('Cloud-Abgleich deaktiviert. Lokale Daten bleiben erhalten.');break;
 case 'licence':
  go('licence');$('#license').textContent=await (await fetch('Notices.txt')).text()+'\n\n'+await (await fetch('Apache.txt')).text();break;
 case 'back':goBack();break;
 case 'cancel':$('#modal').close();break;
 case 'addprofile':profile={};go('profile');break;
 case 'profile':profile={...state.profiles.find(z=>z.id===v)};go('profile');break;
 case 'saveprofile':
  if(!profile.first||!profile.last)return notice('Bitte Vor- und Nachname eintragen.');
  if(!profile.id){profile.id=uid();state.profiles.push(profile)}else Object.assign(state.profiles.find(p=>p.id===profile.id),profile);
  goBack();break;
 case 'delprofile':ask('Profil löschen?','Kopien in gespeicherten Entwürfen bleiben erhalten.','Löschen',()=>{state.profiles=state.profiles.filter(z=>z.id!==profile.id);goBack()});break;
 case 'use':d.person={...state.profiles.find(z=>z.id===v)};draftTouch();refresh();notice('Profil übernommen. Bitte Name im Text prüfen.');break;
 case 'keep':
  if(!d.person.first||!d.person.last)return notice('Bitte Namen vervollständigen.');
  state.profiles.push({...d.person,id:uid()});persist();notice('Person gespeichert');break;
 case 'camera':case 'photo':
  if(pages.length>=12)return notice('Maximal 12 Seiten pro Scan.');
  if(scr!=='scanner')attachMode=false;
  req(a==='camera'?'camera':'open',{purpose:'photo'});break;
 case 'attachScan':attachMode=true;go('scanner');break;
 case 'rotate':rotatePhoto();break;
 case 'reset':resetCrop();drawCrop();break;
 case 'acceptPage':
  busy('Seite ausrichten …');
  await new Promise(resolve=>setTimeout(resolve,45));
  try{
   const page=flatten(photo,corners,mode);
   if(pages.reduce((s,p)=>s+p.jpeg.length,0)+page.jpeg.length>27*1024*1024)throw Error('Scan zu groß. Bitte auf mehrere PDFs aufteilen.');
   pages.push(page);photo=null;pageIndex=pages.length-1;busy('');goBack()
  }catch(e){busy('');notice(e.message||'Bitte Ecken überprüfen.')}
  break;
 case 'removePage':pages.splice(pageIndex,1);pageIndex=Math.max(0,pageIndex-1);refresh();break;
 case 'earlier':if(pageIndex){[pages[pageIndex],pages[pageIndex-1]]=[pages[pageIndex-1],pages[pageIndex]];pageIndex--;refresh()}break;
 case 'prevScan':case 'nextScan':pageIndex=(pageIndex+pages.length+(a==='prevScan'?-1:1))%pages.length;refresh();break;
 case 'makepdf':
  busy('PDF erstellen …');await new Promise(resolve=>setTimeout(resolve,35));
  req('scan',{name:'Scan-'+date(Date.now())+'-'+String(Date.now()).slice(-5)+'.pdf',base64:makePdf(pages)});break;
 case 'open':case 'attachOpen':case 'receipt':attachMode=a==='attachOpen';req('open',{purpose:a});break;
 case 'new':fresh();go('edit');break;
 case 'resume':d=state.drafts.find(z=>z.id===v);go(d.status!=='Entwurf'?'finish':d.body||d.attach.length&&!d.source?'edit':d.source?'detect':d.key==='reply'?'edit':'wizard');break;
 case 'start':fresh();begin(v);break;
 case 'template':
  if(d.key!==v&&Object.keys(d.answers).length)ask('Vorlage wechseln?','Bisherige Antworten im Fragebogen werden ersetzt.','Wechseln',()=>begin(v));else begin(v);break;
 case 'switch':formMode=true;go('forms');break;
 case 'wizard':go('wizard');break;
 case 'compose':generate();break;
 case 'inquire':inquiry();break;
 case 'correct':go('correct');break;
 case 'picker':go('picker');break;
 case 'route':d.route=+v;draftTouch();if(scr==='picker')goBack();else refresh();break;
 case 'attachments':go('attachments');break;
 case 'toggle':if(d.attach.includes(v))d.attach=d.attach.filter(z=>z!==v);else d.attach.push(v);draftTouch();refresh();break;
 case 'view':openDoc(v);break;
 case 'prev':case 'next':idx=Math.min(x.pages-1,Math.max(0,idx+(a==='prev'?-1:1)));refresh();break;
 case 'zoom':zoom=zoom===3?1:zoom+1;refresh();break;
 case 'read':case 'allpages':await readDoc(x,true,a==='allpages');refresh();break;
 case 'answer':fromDoc(x);break;
 case 'export':req('export',{name:x.name,mime:x.mime,id:x.id});break;
 case 'renameDoc':{
  const value=$('[data-key=rename]').value.replace(/[\\/\x00-\x1f]/g,'').trim();if(!value)return notice('Dateinamen eingeben.');
  const ext=x.name.substring(x.name.lastIndexOf('.'));
  x.name=value.endsWith(ext)?value:value+ext;refresh();notice('Name gespeichert');break}
 case 'deleteDoc':dropDoc(x);break;
 case 'deleteDraft':ask('Vorgang löschen?','Der Entwurf und deine Vermerke werden entfernt. Dokumente bleiben in der Ablage.','Löschen',()=>{state.drafts=state.drafts.filter(z=>z!==d);d=null;topPage('drafts')});break;
 case 'localpdf':case 'previewLetter':saveLetter('preview');break;
 case 'review':
  if(!routes[d.route])return notice('Bitte erst Amt und Bereich auswählen.');
  if(!d.body.trim()&&!d.attach.length)return notice('Schreibe eine Nachricht oder wähle Anlagen aus.');
  if(d.role==='represent'&&(!name(d.person)||!name(d.agentContact)))return notice('Bitte beide Personen prüfen.');
  approved=false;go('review');break;
 case 'send':transfer();break;
 case 'browser':req('browser');break;
 case 'finish':go('finish');break;
 case 'complete':
  if(d.status==='Eingang selbst bestätigt'&&!d.proofs.length&&!d.receipt.trim())return notice('Bitte Beleg oder Bestätigungsnummer ergänzen.');
  draftTouch();topPage('drafts');break;
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-act]');
 if(!b||working)return;
 action(b.dataset.act).catch(()=>{busy('');notice('Aktion fehlgeschlagen. Bitte Eingaben prüfen.')})
});
improve();registerProfile();installLive();render();scheduleUpdate();if(state.speak)afterGo();
