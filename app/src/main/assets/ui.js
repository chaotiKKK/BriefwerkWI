'use strict';
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const read=JSON.parse(Device.load()),state=Object.assign({drafts:[],docs:[],profiles:[],theme:'park',baRecords:[]},read||{});
let scr='home',trail=[],docId='',d=state.drafts.find(x=>x.id===state.current),profile={},idx=0,zoom=1,editing=false,saveTimer,toastTimer,working=false;
const req=(a,data={})=>Device.request(a,JSON.stringify(data));
const get=id=>state.docs.find(x=>x.id===id), viewable=x=>x&&(x.mime.startsWith('image/')||x.mime==='application/pdf');
const date=v=>new Date(v).toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric'}),size=v=>v<1048576?Math.ceil(v/1024)+' KB':(v/1048576).toFixed(1)+' MB';
const name=p=>[p?.first,p?.last].filter(Boolean).join(' ');
const routeName=r=>routes[r]?.[1]||'Bereich auswählen';
const where=r=>routes[r]?offices[routes[r][0]]:'Ziel offen';
const targetText=r=>where(r)+' · '+routeName(r);
const fine=s=>`<div class="fine">${s}</div>`;
const tag=s=>`<span class="tag">${esc(s)}</span>`;
const hint=(v,w=false)=>`<div class="hint ${w?'warn':''}">${v}</div>`;
const title=(s,k='Briefwerk  /  Wiesbaden')=>`<div class="eyebrow">${esc(k)}</div><h1>${esc(s)}</h1>`;
const btn=(a,t,i='',k='primary')=>`<button class="${k}" data-act="${esc(a)}">${i?icon(i):''}${esc(t)}</button>`;
const alt=(a,t,i='')=>btn(a,t,i,'secondary'),link=(a,t,i='')=>btn(a,t,i,'link');
const item=(a,t,s='',i='doc',pick=false)=>`<button class="item ${pick?'picked':''}" data-act="${esc(a)}">${i?`<span class="ico">${icon(i)}</span>`:''}<span class="grow">${esc(t)}<small>${esc(s)}</small></span>${icon(pick?'check':'arrow',18)}</button>`;
const tile=(a,t,i,s)=>`<button class="tile" data-act="${a}"><span class="ico">${icon(i)}</span><span><b>${esc(t)}</b><small>${esc(s)}</small></span></button>`;
const grid=(...s)=>'<div class="grid">'+s.join('')+'</div>';
const panel=s=>'<div class="panel">'+s+'</div>';
const group=(s,extra='')=>`<div class="spread"><h2>${esc(s)}</h2>${extra}</div>`;
const check=(k,l,v=false)=>`<label class="check"><input type="checkbox" data-key="${esc(k)}" ${v?'checked':''}><span>${esc(l)}</span></label>`;
function field(k,l,v='',type='text',ph=''){
 const e=esc(v),a=`data-key="${esc(k)}" placeholder="${esc(ph)}" autocomplete="off"`;
 const control=type.includes(';')?`<select ${a}><option value="">Bitte auswählen</option>${type.split(';').map(o=>`<option ${v===o?'selected':''}>${esc(o)}</option>`).join('')}</select>`:
 type==='long'||type==='big'?`<textarea ${a} rows="${type==='big'?11:3}" maxlength="${k==='text'?45000:14000}">${e}</textarea>`:
 `<input ${a} value="${e}" maxlength="240" type="${['date','email','tel','password'].includes(type)?type:'text'}" inputmode="${['number','count'].includes(type)?'numeric':type==='eur'?'decimal':type==='email'?'email':'text'}">`;
 return `<label>${esc(l)}${control}</label>`
}
const search=l=>`<input type="search" aria-label="${l}" placeholder="${l}" id="filter"><div class="space"></div>`;
function persist(){
 clearTimeout(saveTimer);
 if(!read)return false;
 state.current=d?.id||'';
 const saved=Device.save(JSON.stringify(state));if(!saved)notice('Nicht gespeichert. Bitte Gerätespeicher prüfen.');return saved
}
function notice(msg){clearTimeout(toastTimer);$('#toast').textContent=msg;toastTimer=setTimeout(()=>$('#toast').textContent='',4700)}
function busy(msg){working=!!msg;$('#busy').hidden=!msg;$('#task').textContent=msg}
function ask(head,body,ok,go){
 const box=$('#modal');
 box.innerHTML='<h2>'+esc(head)+'</h2><p>'+esc(body)+'</p>'+grid(alt('cancel','Zurück'),btn('yes',ok));
 box.querySelector('[data-act=yes]').onclick=()=>{box.close();go()};box.showModal();
}
function fresh(){
 d={id:uid(),time:Date.now(),route:-1,person:{},role:'self',agent:'',title:'',body:'',ref:'',customer:'',date:'',due:'',attach:[],answers:{},checks:{},status:'Entwurf',key:'reply',source:'',receipt:'',info:null,proofs:[],agentContact:{}};
 state.drafts.unshift(d);persist()
}
function go(next,replace=false){
 if(scr==='live'&&next!=='live')endCapture();
 if(scr==='idscan'&&next!=='existing'&&next!=='idscan'&&next!=='live'){proposed={};checked={};observations={};conflicts={}}
 if(scr!==next&&!replace)trail.push(scr);scr=next;persist();render();window.scrollTo(0,0);afterGo()
}
function topPage(next){if(scr==='live')endCapture();if(!['idscan','existing'].includes(next)){proposed={};checked={};observations={};conflicts={}}trail=[];scr=next;persist();render();window.scrollTo(0,0);afterGo()}
function goBack(){
 if($('#modal').open){$('#modal').close();return}
 if(working)return;
 if(scr==='live'){finishCapture('Kamera gestoppt.');return}
 if(scr==='crop'){photo=null;go(trail.pop()||'scanner',true);return}
 if(scr==='scanner'&&pages.length)return ask('Scan verlassen?','Ungespeicherte Seiten gehen verloren.','Verwerfen',()=>{pages=[];goBack()});
 if(scr==='idscan'){proposed={};checked={};observations={};conflicts={}}
 if(trail.length)go(trail.pop(),true);
 else if(scr!=='home')topPage('home');else req('quit')
}
function render(){
 document.documentElement.dataset.theme=state.theme;
 if(!read){$('main').innerHTML=hint('Die verschlüsselte Ablage konnte nicht geöffnet werden. Bitte neu starten. Vorhandene Daten werden nicht überschrieben.',true);return}
 const tab=({library:'library',view:'library',profiles:'profiles',profile:'profiles',themes:'profiles',forms:'forms',wizard:'forms',drafts:'drafts',edit:'drafts',review:'drafts',finish:'drafts'})[scr]||'home';
 $('header').innerHTML=(scr==='home'?`<button class="logo" data-act="nav:home">${icon('mail',27)}Briefwerk <b>WI</b></button>`:link('back','Zurück','back'))+`<div class="row"><button aria-label="Design wählen" data-act="themes">${icon('paint')}</button>${scr==='home'?'':`<button aria-label="Startseite" data-act="nav:home">${icon('home')}</button>`}</div>`;
 $('nav').innerHTML=[['home','Start','home'],['forms','Vorlagen','book'],['drafts','Vorgänge','mail'],['library','Ablage','files'],['profiles','Personen','person']].map(([key,l,i])=>`<button data-act="nav:${key}" class="${tab===key?'selected':''}"><span>${icon(i,21)}</span>${l}</button>`).join('');
 $('nav').hidden=['crop','scanner','live'].includes(scr);
 $('main').innerHTML=views[scr]();
 if(scr==='crop')cropSetup();if(scr==='live')$('header').innerHTML=link('liveStop','Kamera stoppen','close');else enableLabels();
 if($('#filter'))$('#filter').oninput=e=>{
  const q=norm(e.target.value);
  for(const x of document.querySelectorAll('main .item'))x.hidden=!norm(x.textContent+' '+(get(x.dataset.act.split(':')[1])?.text||'')).includes(q);
 };
}
function draftRow(x){return item('resume:'+x.id,x.title||get(x.source)?.name||'Neues Schreiben',[name(x.person),x.status,date(x.time),x.due?'Frist prüfen '+x.due:''].filter(Boolean).join(' · '),'mail')}
function docRow(x,a='view',pick=false){return item(a+':'+x.id,x.name,[date(x.time),size(x.size),viewable(x)?x.pages+' S.':'Word'].join(' · '),pick?'check':'doc',pick)}
const themeList=[['park','Kurpark','Tannengrün und Lindenblüte','#073e3b','#bff2c3'],['wein','Neroberg','Weinrot und Abendsonne','#542336','#efb6a3'],['nacht','Blaue Stunde','Nachtblau und Mondlicht','#152f4c','#83b9e6'],['klar','Klarer Kontrast','Größere Schrift, Schwarz und Weiß','#001936','#ffff75'],['ba','Bundesagentur','Rot und Weiß wie die BA-App','#e2001a','#ffffff']];
const views={
home:()=>`<section class="hero"><div class="eyebrow">Wiesbaden  ·  Postassistent</div><h1>Deine Post.<br>Deine Antwort.</h1>${skyline()}${btn('camera',desktop?'Scan oder Foto öffnen':'Brief scannen','scan')}</section><div class="space"></div>`+
 grid(tile('open','Datei öffnen','up','PDF, Foto oder Word'),tile('nav:forms','Antrag starten','book',Object.keys(templates).length+' Vorlagen'))+
 item('new','Nachricht schreiben','Text und Anlagen selbst zusammenstellen','pen')+
 group('Zuletzt bearbeitet',link('nav:drafts','Alle anzeigen'))+
 (state.drafts.length?state.drafts.slice().sort((a,b)=>b.time-a.time).slice(0,3).map(draftRow).join(''):panel('<div class="row">'+icon('lock')+'<b>Dein privater Posteingang</b></div><small>Scanne einen Brief oder öffne eine Datei. Du bekommst einen Vorschlag für die Antwort und das passende Amt.</small>'))+
 fine('Unabhängige App für Wiesbaden. Die Erkennung läuft lokal. Erst im offiziellen Briefkasten gibst du Daten frei.'),
drafts:()=>title('Meine Vorgänge')+btn('new','Schreiben anlegen','plus')+search('Titel, Name oder Frist suchen')+(state.drafts.slice().sort((a,b)=>b.time-a.time).map(draftRow).join('')||hint('Hier findest du Entwürfe und deine eigenen Vermerke zum Versand.')),
library:()=>title('Dokumente')+grid(alt('camera','Scannen','scan'),alt('open','Import','up'))+search('Dateiname oder Inhalt suchen')+(state.docs.map(x=>docRow(x)).join('')||hint('Noch keine Dateien. Fotos und PDF werden auf dem Gerät gelesen.')),
profiles:()=>title('Personen')+hint('Nur eigene Daten oder Daten mit Erlaubnis speichern. Kontakte werden lokal verschlüsselt. Profile und bestehende Entwürfe bleiben getrennt.')+btn('addprofile','Person anlegen','plus')+state.profiles.map(p=>item('profile:'+p.id,name(p),p.city||'Adresse ergänzen','person')).join('')+group('App')+item('themes','Design wählen',themeList.find(t=>t[0]===state.theme)[1],'paint')+item('contacts','Kontakte der Ämter','Telefon, E-Mail, Adressen, Öffnungszeiten','phone')+item('ba','BA-Daten','Bescheide, Termine, Leistungen ('+state.baRecords.length+')','clock')+item('cloud','Konto und Abgleich',cloudStatusText(),'lock')+item('about','Datenschutz und Hinweise','Speicherung, Versand und Lizenzen','lock'),
profile:()=>title('Kontaktdaten')+personFields(profile,'p')+btn('saveprofile','Profil speichern','check')+(profile.id?btn('delprofile','Profil entfernen','','danger'):''),
themes:()=>title('Wiesbaden in Farbe')+`<section class="hero"><div class="eyebrow">Kurhaus  /  Marktkirche</div>${skyline()}</section>`+themeList.map(([key,name,desc,a,b])=>`<button class="item ${state.theme===key?'picked':''}" data-act="theme:${key}"><span class="palette" style="background:linear-gradient(125deg,${a} 57%,${b} 57%)"></span><span class="grow">${name}<small>${desc}</small></span>${state.theme===key?icon('check'):''}</button>`).join(''),
about:()=>title('Gut zu wissen')+panel('<h3>Briefwerk WI · 1.1</h3><p>Privater Assistent, keine App der Stadt. Sechs Ämter und 31 Bereiche, geprüft am 30.12.2026. Nur das aktuelle Stadtformular entscheidet über Pflichtfelder, Anhänge und Annahme.</p><h3>Deine Daten</h3><p>Entwürfe, Profile, erkannter Text und Dokumente liegen mit dem Schlüsselschutz des Betriebssystems verschlüsselt im App-Speicher. Wer dein entsperrtes Gerät nutzt, kann sie öffnen. Keine Cloud-Synchronisation. Kamera und Exporte erzeugen gegebenenfalls unverschlüsselte Kopien. Vor Deinstallation wichtige Dateien exportieren.</p><h3>Beim Versand</h3><p>Das Portal ist ein Onlinedienst der Stadt. Die Formularübernahme und jede Uploadfreigabe können Daten an die Stadt übertragen. Erst dort selbst absenden und den Eingang prüfen. Bei Unsicherheit nicht erneut senden.</p><h3>Erkennung</h3><p>Das Lesen von Briefen kann Fehler enthalten. Prüfe Fristen immer im Original. Die Vorlagen helfen beim Formulieren, ersetzen keine vorgegebenen Formulare und keine Rechtsberatung.</p>')+item('licence','Open-Source-Lizenzen','Tesseract und deutsches Sprachmodell','book'),
licence:()=>title('Lizenzen')+'<section class="panel wrap" id="license"></section>'
};
function personFields(p,prefix){
 const f=(k,l,t)=>field(prefix+'.'+k,l,p[k],t);
 return grid(f('first','Vorname'),f('last','Nachname'))+grid(f('street','Straße / Postfach'),f('num','Nr.'))+grid(f('zip','PLZ'),f('city','Ort'))+f('email','E-Mail-Adresse','email')+f('tel','Telefon, optional','tel')
}
function newDoc(x){state.docs.unshift(x);docId=x.id;idx=0;zoom=1;persist()}
function fromDoc(x){
 fresh();d.source=x.id;assign(x);topPage('detect')
}
function assign(x){
 const info=analyse(x.text,state.profiles);
 d.info=info;d.route=info.route;d.ref=info.ref;d.customer=info.customer;d.date=info.date;d.due=info.due;
 d.key=info.key;d.person={...info.person};
 const p=state.profiles.find(p=>p.id===info.profile);
 if(p)d.person={...p,...info.person};
 if(x.conf!=null&&x.conf<55){d.route=-1;d.person={...info.person}}
 if(d.due){const key=d.ref||d.customer;if(!state.baRecords.some(r=>r.ref===key&&r.due===d.due))state.baRecords.push({id:uid(),kind:/bescheid|weiterbewillig|bewillig/i.test(x.text||'')?'bescheid':'termin',title:'Aus Schreiben: '+(d.ref||x.name).slice(0,60),ref:d.ref,due:d.due,date:d.date,office:routes[d.route]?where(d.route):'',time:Date.now()})}
 d.title='Antwort · '+(d.ref||x.name);persist()
}
function openDoc(id){docId=id;idx=0;zoom=1;go('view')}
