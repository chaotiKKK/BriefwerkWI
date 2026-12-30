'use strict';
const desktop=typeof chrome!=='undefined'&&!!chrome.webview;
let mic=false,awaitingVoice=false,speakTimer,chosen=null,focusedId='',pendingUpdate=false;
const commands=['Hilfe','Zurück','Weiter','Wiederholen','Vorlesen','Stopp','Startseite','Ablage','Vorlagen','Vorgänge','Personen','Brief scannen','Datei öffnen','Antrag starten','Nachricht schreiben','Versand prüfen','Nächstes Feld','Vorheriges Feld','Fristen','Text lesen','größer','kleiner','Ja','Nein','Bürgergeld','Darlehen','Kindergeld','Weiterbewilligung','Antwort vorbereiten','Seite übernehmen','Übernehmen','Alle Ziele','Ansicht wechseln','Entwurf erstellen','Anlagen','PDF sichern','Eingabe leeren','Schritt vorlesen'];
const nums='eins zwei drei vier fünf sechs sieben acht neun zehn elf zwölf dreizehn vierzehn fünfzehn sechzehn siebzehn achtzehn neunzehn zwanzig'.split(' ');
const commandList=()=>[...commands,...nums.map(n=>'Nummer '+n),...nums.map(n=>'Option '+n),...buttons().slice(0,20).map(b=>b.querySelector('.grow')?.firstChild?.textContent||b.textContent).filter(t=>t&&t.length<70&&!['view','resume','use','toggle','profile','identityDoc'].some(p=>buttons().find(b=>b.textContent.startsWith(t))?.dataset.act?.startsWith(p+':')))];
const buttons=()=>[...document.querySelectorAll('main button[data-act]')].filter(b=>b.getClientRects().length&&!b.disabled);
const inputs=()=>[...document.querySelectorAll('main input[data-key],main select[data-key],main textarea[data-key]')].filter(el=>el.getClientRects().length&&!el.disabled&&!['approved','auto','speak','flow'].includes(el.dataset.key)&&!el.dataset.key.startsWith('usevalue.'));
function enableLabels(){
 document.documentElement.dataset.large=state.large?'yes':'no';document.documentElement.dataset.desktop=desktop?'yes':'no';
 let h=$('header .row');if(!h?.insertAdjacentHTML)return;
 h.insertAdjacentHTML('afterbegin','<button class="say" aria-label="Schritt vorlesen" data-act="say">'+icon('speak',20)+'</button><button class="say mic" aria-label="Sprachbefehl" data-act="listen">'+icon('mic',20)+'</button>');
 if(state.speak||state.flow){
  buttons().slice(0,20).forEach((el,i)=>{const a=document.createElement('span');a.className='order';a.textContent=i+1;a.setAttribute('aria-hidden','true');el.prepend(a)});
 }
 const c=$('main h1');if(c)c.setAttribute('tabindex','-1');
}
const prompts={home:'Start. Sage Brief scannen, Datei öffnen, Antrag starten oder Fristen.',forms:'Welche Vorlage? Sage zum Beispiel Darlehen oder die Nummer der Vorlage.',detect:'Prüfe die gelesenen Daten. Weiter öffnet die empfohlene Antwort.',wizard:'Der Fragebogen ist geöffnet. Sage nächstes Feld oder Entwurf erstellen.',edit:'Prüfe das Anschreiben. Sage Text lesen, Anlagen oder Versand prüfen.',review:'Lies Ziel, Nachricht und Anhänge sorgfältig. Bestätigung und Öffnen des Portals sind nur per Hand möglich.',picker:'Wähle einen Bereich mit der Nummer oder dem Namen aus.',crop:'Richte das Foto aus. Wenn alle Ecken passen, sage Seite übernehmen.',scanner:'Sage Brief scannen für eine weitere Seite oder PDF sichern.',library:'Ablage. Wähle ein Dokument mit seiner Nummer.',access:'Sprachhilfe. Sage zum Beispiel Vorlagen oder Startseite.',view:'Dokument geöffnet. Sage Text lesen oder Antwort vorbereiten.',finish:'Prüfe die Eingangsbestätigung im Original.',deadlines:'Fristen. Kontrolliere jedes Datum mit dem Original.'};
function speak(t,again=false){
 clearTimeout(speakTimer);
 if(!t||working)return;
 req('speak',{text:String(t).slice(0,3400),again:again&&!!state.flow});
}
function explain(again=false){
 let t=prompts[scr]||$('main h1')?.textContent||'Zurück';
 if(scr==='detect')t+=' '+(name(d.person)||'Person noch offen')+'. '+routeName(d.route)+'. '+(d.due?'Genannte Frist '+d.due+'. ':'')+'Vorschlag '+templates[d.info.key].title;
 if(scr==='review')t+=' '+targetText(d.route)+'. '+d.attach.length+' ausgewählte Anlagen'+(d.pdf!==false&&d.body?' und Anschreiben.':'.');
 speak(t,again)
}
function afterGo(){
 clearTimeout(speakTimer);chosen=null;focusedId='';
 if(scr!=='live'&&state.speak&&!working&&!$('#modal').open)speakTimer=setTimeout(()=>explain(true),360)
}
function capture(){
 clearTimeout(speakTimer);
 if(scr==='live'||working||$('#modal').open||document.hidden)return;
 if(mic){req('silence');mic=false;voiceStatus('');return}
 if(!state.voiceOK){go('access');notice('Bitte zuerst die Sprachbedienung einschalten.');return}
 mic=true;voiceStatus('Ich höre zu …');req('listen',{commands:[...new Set(commandList())]})
}
function voiceStatus(s){const n=$('.mic');if(n)n.classList.toggle('on',!!s);$('#voiceStatus').textContent=s}
function pickInput(step){
 const list=inputs();if(!list.length){speak('Kein Eingabefeld auf dieser Seite.');return}
 let i=list.indexOf(chosen);
 if(i===-1)i=step<0?list.length: -1;
 if(i+step>=list.length){chosen=null;speak('Letztes Feld erreicht. Prüfe deine Angaben.',true);return}
 chosen=list[Math.max(0,i+step)];chosen.focus({preventScroll:true});chosen.scrollIntoView({block:'center'});
 const title=chosen.closest('label')?.firstChild?.textContent||'Feld';
 const options=chosen.options?[...chosen.options].slice(1).map((o,i)=>'Option '+(i+1)+' '+o.textContent).join('. '):'';
 speak(title+'. '+options+(!options&&!desktop?' Zum Eintragen sage Eingabe und deinen Text.':''),true)
}
function voiceCommand(raw){
 mic=false;voiceStatus('');
 const q=norm(raw); if(!q||working||$('#modal').open||document.hidden)return;
 const respond=t=>speak(t,true);
 const number=s=>/^\d+$/.test(s)?Number(s):nums.map(norm).indexOf(s)+1;
 const match=q.match(/^(nummer|option) (.+)$/);
 if(scr==='idscan'&&['datei offnen','brief scannen'].includes(q))return action(q==='brief scannen'&&!desktop?'identityCamera':'identityOpen');
 if(q==='stopp'||q==='stop'){req('silence');return}
 if(q==='wiederholen'||q==='vorlesen'||q==='schritt vorlesen')return explain(true);
 if(q==='hilfe')return go('access');
 if(q==='text lesen')return respond(scr==='view'?get(docId).text||'Kein Text erkannt':(['edit','review'].includes(scr)?d.body:$('main').innerText));
 if(q==='nachstes feld'||q==='vorheriges feld')return pickInput(q.startsWith('nach')?1:-1);
 if(q==='grosser'||q==='kleiner'){state.large=q==='grosser';refresh();return respond('Schrift angepasst')}
 if(chosen&&chosen.isConnected&&inputs().includes(chosen)){
  let el=chosen,val=null;
  if(match?.[1]==='option'&&el.options)val=el.options[number(match[2])]?.value;
  else if(el.options)val=[...el.options].find(o=>norm(o.value)===q)?.value;
  else if(el.type==='checkbox'&&['ja','nein'].includes(q))val=q==='ja';
  else if(q==='eingabe leeren'&&el.type!=='checkbox')val='';
  else if(q.startsWith('eingabe ')&&el.type!=='checkbox')val=raw.trim().replace(/^eingabe\s+/i,'');
  if(val!=null){
   let key=el.dataset.key;
   if(el.type==='checkbox')el.checked=val;
   else el.value=el.type==='date'?isoDate(val)||val:val;
   change({target:el});chosen=inputs().find(e=>e.dataset.key===key)||null;
   return respond('Eingabe prüfen. Für das nächste Feld sage nächstes Feld.')
  }
 }
 if(q==='weiter'&&inputs().length&&['wizard','profile','correct'].includes(scr))return pickInput(1);
 const direct={'startseite':'nav:home','antrag starten':'nav:forms','vorgange':'nav:drafts','personen':'nav:profiles','ablage':'nav:library','vorlagen':'nav:forms','fristen':'deadlines','kontakte':'contacts','zuruck':'back','datei offnen':'open','brief scannen':'camera','nachricht schreiben':'new'};
 const next={home:'camera',crop:'acceptPage',scanner:'makepdf',detect:'template:'+d?.info?.key,attachments:'back',edit:'review',view:'answer'};
 let code=direct[q]||(q==='weiter'?next[scr]:null);
 if(scr==='forms'&&['burgergeld','weiterbewilligung','darlehen','kindergeld'].includes(q))code=(formMode?'template:':'start:')+({burgergeld:'new',weiterbewilligung:'renew',darlehen:'loan',kindergeld:'kg'})[q];
 if(scr==='edit'&&q==='anlagen')code='attachments';
 if(scr==='scanner'&&q==='pdf sichern')code='makepdf';
 if(scr==='detect'&&q==='alle ziele')code='picker';
 if(match?.[1]==='nummer')code=buttons()[number(match[2])-1]?.dataset.act;
 if(!code){
  const found=buttons().filter(b=>norm((b.querySelector('.grow')?.firstChild?.textContent||b.textContent).replace(/^\d+/,''))===q);
  if(found.length===1)code=found[0].dataset.act
 }
 const allowed=/^(back|scanNew|identityOpen|identityCamera|idscan|identityExisting|identityDoc|camera|photo|open|new|correct|wizard|switch|picker|themes|contacts|cloud|ba|baAdd|baEdit|baSave|baDel|access|deadlines|compose|answer|view|resume|route|template|start|nav|review|attachments|toggle|acceptPage|makepdf|next|prev|nextScan|prevScan|rotate|reset|zoom|addprofile|attachOpen|attachScan|theme|fulltext|compare|finish|inquire|syncNow)(:|$)/;
 if(!code||!allowed.test(code)||(['scanner','crop'].includes(scr)&&/^(nav|open|new|deadlines)/.test(code)))return respond('Bitte wähle eine sichtbare Aktion. Senden und Löschen bestätigst du selbst.');
 action(code).catch(()=>notice('Bitte die Aktion manuell prüfen.'));
}
function accessView(){return title('Sprachhilfe und Updates')+
 panel('<h3>Schritt für Schritt</h3>'+check('large','Größere Schrift und Bedienelemente',state.large)+check('speak','Schritte vorlesen und Tasten nummerieren',state.speak)+check('voiceOK','Mikrofon für Sprachbefehle erlauben',state.voiceOK)+check('flow','Nach der Ansage einmal auf eine Antwort hören',state.flow)+
 '<small>Startet nur, wenn Vorlesen und Mikrofon eingeschaltet sind. Es gibt keine dauerhafte Aufnahme. Persönliche Angaben können hörbar sein. Zum Stoppen das Mikrofon antippen.</small>')+
 panel('<h3>So geht’s</h3><p>Tippe auf das Mikrofon oder drücke F8. Sage „Vorlagen“, „Nummer drei“, „Weiter“, „Nächstes Feld“, „Option zwei“ oder „Zurück“. Mit „Text lesen“ hörst du den Brief. F7 liest den Schritt vor.</p><p>'+(desktop?'Windows verwendet einen installierten deutschen Spracherkenner für Befehle. Freitext per Tastatur oder Windows-Diktat eingeben.':'Für Befehle brauchst du eine lokale deutsche Spracherkennung ab Android 12. Für Freitext erst „Nächstes Feld“ und danach „Eingabe“ mit deinem Text sagen.')+'</p><p>Systemdialoge, Portal, persönliche Freigaben und Löschen bedienst du selbst.</p>'+alt('say','Vorlesen testen','speak'))+
 panel('<h3>Aktualisierungen · 1.1.0</h3>'+check('auto','Einmal täglich beim Start auf GitHub prüfen',state.auto)+'<small>Die Prüfung ruft die öffentliche Versionsdatei ab. GitHub sieht Verbindungsdaten wie die IP-Adresse. Es werden keine Briefe oder Kontaktdaten übertragen. Die Installation bestätigst du separat.</small>'+link('update','Jetzt auf Updates prüfen'))}
function dueList(){
 let today=new Date();today.setHours(0,0,0,0);
 return state.drafts.map(b=>({b,date:isoDate(b.due)})).filter(x=>x.date&&x.b.status!=='Eingang selbst bestätigt').sort((a,b)=>a.date.localeCompare(b.date)).map(({b,date})=>{
  const n=Math.round((new Date(date+'T00:00:00')-today)/86400000);
  return item('resume:'+b.id,(n<0?'Datum verstrichen':n===0?'Heute':n===1?'Morgen':'In '+n+' Tagen')+' · '+b.due,b.title+' · '+name(b.person),'clock')
 })
}
function audit(){
 const files=d.attach.map(get).filter(Boolean);
 const lines=(d.info?.todo||[]).map(label=>{
  const key=norm(label).split(' ')[0].slice(0,7);
  const hits=files.filter(x=>norm(x.name+' '+x.text).includes(key));
  return '<p><b>'+esc(label)+'</b><small>'+esc(hits.length?'Möglicher Treffer · '+hits.map(x=>x.name).join(', '):'Kein Texttreffer in den Anlagen. Bitte prüfen.')+'</small></p>';
 });
 if(d.source&&d.attach.includes(d.source))lines.push('<p>Der Eingangsbrief ist selbst als Anlage ausgewählt.</p>');
 if(files.some(x=>x.text&&analyse(x.text).person.last&&d.person.last&&norm(analyse(x.text).person.last)!==norm(d.person.last)))lines.push('<p><b>Achtung</b> In einer Anlage wurde ein abweichender Familienname erkannt.</p>');
 return lines.length?hint('<b>Anlagenabgleich</b>'+lines.join('')+'<small>Ein Worttreffer bestätigt keine Vollständigkeit.</small>',true):''
}
function improve(){
 views.access=accessView;
 views.deadlines=()=>title('Fristen im Blick')+hint('Termine aus Entwürfen ohne bestätigten Eingang. Datumsangaben sind Vorschläge. Kontrolliere das Original. Keine Erinnerungen im Hintergrund.')+(dueList().join('')||panel('Keine offenen Termine mit vollständigem Datum.'))+state.drafts.filter(b=>b.due&&!isoDate(b.due)).map(b=>item('resume:'+b.id,'Datum prüfen · '+b.due,b.title,'clock')).join('');
 views.compare=()=>title('Original und Antwort')+'<div class="columns">'+panel('<h2>Brieftext</h2><p class="wrap">'+esc(get(d.source)?.text||'Kein lesbarer Text')+'</p>')+panel('<h2>Antwort</h2>'+field('body','Text bearbeiten',d.body,'big'))+'</div>'+btn('back','Zurück zum Entwurf');
 const r=views.review;views.review=()=>audit()+r();
 const e=views.edit;views.edit=()=> (d.source?item('compare','Brief und Antwort vergleichen','Beide Texte nebeneinander prüfen','book'):'')+e();
 const p=views.profiles;views.profiles=()=>item('access','Sprachhilfe und Updates','Vorlesen, Sprachbefehle und Schriftgröße','speak')+p();
 const h=views.home;views.home=()=>h().replace('<section class="hero">','<section class="hero">').replace('<div class="space"></div>','<div class="spread">'+link('access','Sprachhilfe','speak')+link('deadlines','Fristen ('+dueList().length+')','clock')+'</div>');
}
function scheduleUpdate(){
 if(!state.auto||Date.now()-(state.lastUpdate||0)<86400000)return;
 state.lastUpdate=Date.now();persist();req('update',{silent:true})
}
paths.speak='M3 9h4l5-4v14l-5-4H3z M16 8q4 4 0 8 M19 5q7 7 0 14';
paths.mic='M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0zM5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8';
document.addEventListener('keydown',e=>{if(e.key==='F7'||e.key==='F8'){e.preventDefault();if(e.key==='F7')explain();else capture()}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTimeout(speakTimer);req('silence');mic=false;voiceStatus('')}});
