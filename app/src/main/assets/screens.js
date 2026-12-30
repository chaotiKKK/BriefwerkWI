let pickerReturn='edit',formMode=false,queryMode=false;
function warnings(){
 const a=d.info;
 return (a?.sensitive?hint('<b>Bitte im Original prüfen</b><br>Das Schreiben kann eine Anhörung, einen Bescheid oder eine dringende Forderung betreffen. Fristen und vorgeschriebene Antwortwege beachten. Eine Rückfrage ist kein Widerspruch.',true):'')+
 (a?.ext?hint('<b>'+esc(a.ext)+'</b> ist kein eigener Empfänger im geprüften Portal. Kläre zuerst das Ziel. Wenn der Brief nur ein Nachweis für eine städtische Stelle ist, wähle diese ausdrücklich aus.',true):'')
}
function profilesForDraft(){
 return (state.profiles.length?'<details><summary>Gespeicherte Person auswählen</summary>'+state.profiles.map(p=>item('use:'+p.id,name(p),p.city,'person')).join('')+'</details>':'')+personFields(d.person,'person')+link('keep','Als neues Profil speichern','plus')
}
function routeButton(){
 return item('picker',routeName(d.route),routes[d.route]?where(d.route):'6 Ämter · 31 Bereiche','bank')
}
function contact(){
 return '<details '+(name(d.person)?'':'open')+'><summary>Betroffene Person'+(name(d.person)?' · '+esc(name(d.person)):'')+'</summary>'+profilesForDraft()+'</details>'+
 field('roleName','Einreichung',d.role==='represent'?'In Vertretung':'Für mich selbst','Für mich selbst;In Vertretung')+(d.role==='represent'?hint('Kontaktdaten der Vertretung separat eintragen. Im Portal Zulässigkeit und gegebenenfalls Vollmacht prüfen.',true)+personFields(d.agentContact,'agentContact'):'')+
 grid(field('ref','Aktenzeichen',d.ref),field('customer','Kunden- / BG-Nr.',d.customer))+
 grid(field('date','Schreiben vom',d.date),field('due','Frist laut Brief',d.due))
}
function formatRef(){
 return [d.ref?'Aktenzeichen '+d.ref:'',d.customer?'Kunden-/Vorgangsnummer '+d.customer:''].filter(Boolean).join('   ·   ')
}
function wizardView(){
 let t=templates[d.key],fields=t.fields.filter(f=>active(f,d.answers,t)),valid=fields.filter(f=>f.required),n=valid.filter(f=>d.answers[f.key]?.trim()).length;
 let list=checks(t,d.answers,d.info?.todo||[]);
 return title(t.title,'Geführte Vorlage')+(t.tip?hint(esc(t.tip),true):'')+
 (t.route< -1?hint('Der vollständige Entwurf bleibt in deiner Ablage. Im Stadtportal kannst du eine neutrale Zuständigkeitsanfrage vorbereiten.',true):routeButton())+
 panel('<h3>Deine Angaben</h3>'+(valid.length?`<small id="count">${n} von ${valid.length} für diese Vorlage benötigten Angaben</small><div class="progress"><i id="bar" style="width:${100*n/valid.length}%"></i></div>`:'')+fields.map(f=>field('a.'+f.key,f.label+(f.required?' *':''),d.answers[f.key],f.type)).join('')+field('a.note','Weitere Angaben, optional',d.answers.note,'long')+'<small>* Damit daraus ein passender Entwurf entsteht. Amtliche Pflichtfelder können abweichen.</small>')+
 (list.length?panel('<h3>Nachweise prüfen</h3><small>Je nach Fall. Abhaken fügt keine Dateien an.</small>'+list.map((l,i)=>check('proof.'+i,l,d.checks[l])).join('')):'')+
 panel('<h3>Person und Bezug</h3>'+contact())+
 '<div class="stack">'+btn('compose','Entwurf erstellen','pen')+alt('attachments','Dokumente auswählen ('+d.attach.length+')','files')+link('switch','Andere Vorlage wählen')+'</div>'
}
function letterTarget(){
 if(d.external)return d.external;
 return routes[d.route]?where(d.route)+'\n'+routeName(d.route):'Empfänger noch offen';
}
function starter(){
 return d.info?.cue?panel(tag('Fundstelle im Brief')+'<p>„'+esc(d.info.cue)+'“</p>'+(d.due?'<b>Genannte Frist prüfen · '+esc(d.due)+'</b>':'')+(d.info.todo.length?'<small>Im Text erwähnt · '+d.info.todo.map(esc).join(' · ')+'</small>':'')):''
}
function respond(){
 let x=get(d.source),a=d.info;
 return title('Dein Brief','01  /  Erkennung')+item('view:'+x.id,x.name,(x.read||0)+' von '+x.pages+(x.pages===1?' Seite':' Seiten')+' gelesen · Original prüfen','doc')+warnings()+starter()+
 panel('<h3>'+esc(name(d.person)||'Person noch offen')+'</h3><small>'+esc([d.person.street,d.person.num,d.person.zip,d.person.city].filter(Boolean).join(' '))+'</small><small>'+esc(formatRef()||'Keine Vorgangsnummer erkannt')+'</small>'+(a.profile&&d.person.id?tag('Passendes Profil gefunden'):'')+link('correct','Angaben prüfen und ändern','pen'))+
 group('Ziel im Briefkasten')+routeButton()+
 (d.route<0&&!a.ext?hint('Keine eindeutige Zuordnung. Bitte Amt und Bereich selbst prüfen.',true):'')+
 (a.target.length?'<details><summary>Hinweise zur Zuordnung</summary>'+a.target.map(z=>item('route:'+z.id,routeName(z.id),'Texttreffer „'+z.reason+'“','bank',d.route===z.id)).join('')+'</details>':'')+
 group('Passende Antwort')+item('template:'+a.key,templates[a.key].title,'Mit den erkannten Angaben vorbereiten','pen')+
 (a.key==='proof'?item('template:extend','Mehr Zeit erbitten','Wenn du noch auf Nachweise wartest','clock'):'')+
 (a.ext?item('inquire','Zuständigkeit erfragen','Kurze Anfrage ohne Original und Kundendaten','mail'):'')+
 alt('switch','Alle Vorlagen anzeigen','book')+fine('Das Original wird nicht automatisch angehängt. Die Zuordnung beruht auf Textmustern und kann falsch sein.')
}
function formList(){
 const values=Object.values(templates);
 return title('Vorlagen',formMode?'Für diesen Vorgang':'Neuer Vorgang')+search('Anliegen suchen, z. B. Darlehen')+
 [...new Set(values.map(t=>t.group))].map(groupName=>group(groupName)+values.filter(t=>t.group===groupName).map(t=>item((formMode?'template:':'start:')+t.id,t.title,t.route>=0?routeName(t.route):t.route===-1?'Ziel frei wählbar':'Lokal vorbereiten · Zuständigkeit klären','book')).join('')).join('');
}
function editView(){
 const x=get(d.source);
 return title('Dein Schreiben','02  /  Entwurf')+warnings()+
 (d.external?hint('<b>Lokaler Entwurf für '+esc(d.external)+'</b><br>Kein direkter Zugang über die Stadt. Das vollständige Anschreiben kannst du lokal als PDF speichern.',true):routeButton())+
 (d.inquiry?hint('Neutrale Anfrage. Persönliche Angaben, das Original und Anlagen des anderen Entwurfs sind getrennt. Wähle eine passende städtische Anlaufstelle. Es gibt keine bestätigte Weiterleitung.',true):'')+
 (x?item('view:'+x.id,'Eingangsbrief ansehen',x.name,'doc'):'')+
 panel(contact())+
 panel(field('title','Betreff',d.title)+field('body','Nachricht',d.body,'big','Sehr geehrte Damen und Herren, …')+link('wizard','Vorlage weiter bearbeiten','book'))+
 group('Anlagen',link('attachments','Auswählen','plus'))+
 (d.attach.length?d.attach.map(id=>get(id)?docRow(get(id)):'').join(''):hint('Noch keine Anlagen. Deine Nachricht kannst du als PDF-Anschreiben übergeben.'))+
 (d.external?'<div class="stack">'+btn('localpdf','Anschreiben als PDF ablegen','down')+alt('inquire','Neutrale Anfrage erstellen','mail')+'</div>':
 '<div class="stack">'+btn('review','Versand prüfen','check')+alt('localpdf','Anschreiben als PDF ablegen','down')+'</div>')+
 link('finish','Beleg oder Status erfassen','clock')+link('deleteDraft','Vorgang löschen');
}
function realContact(){return d.role==='represent'?d.agentContact:d.person}
function sender(){
 const p=realContact();return [name(p),[p.street,p.num].filter(Boolean).join(' '),[p.zip,p.city].filter(Boolean).join(' '),p.email,p.tel].filter(Boolean).join('\n')
}
function reviewView(){
 return title('Alles richtig?','03  /  Freigabe')+
 panel(tag('Digitaler Briefkasten')+'<h2>'+esc(where(d.route))+'</h2><p>'+esc(routeName(d.route))+'</p>'+link('picker','Ziel ändern','pen'))+
 (d.info?.ext?hint('Die ausstellende Stelle gehört möglicherweise nicht zum gewählten Amt. Nur als benötigten Nachweis einreichen.',true):'')+
 panel('<h3>Kontakt im Portal</h3><p class="wrap">'+esc(sender()||'Im Formular selbst eintragen')+'</p><small>'+esc(formatRef())+'</small><hr><h3>'+esc(d.title)+'</h3><p class="wrap">'+esc(d.body)+'</p>')+
 (d.body.trim()?panel(check('pdf','Nachricht als PDF-Anschreiben hinzufügen',d.pdf!==false)+'<small>Empfohlen. Das Portal kann einen Anhang verlangen und muss kein Freitextfeld anbieten.</small>'):'')+
 group('Freigegebene Dateien')+
 d.attach.map(id=>docRow(get(id))).join('')+
 (d.pdf!==false&&d.body.trim()?item('previewLetter','Anschreiben.pdf','Inhalt vorab ansehen','doc'):'')+link('attachments','Dateiauswahl ändern','files')+
 hint('Im Portal das Alter selbst bestätigen. Bei Empfänger und Kontaktdaten jeweils „Übernehmen“ antippen. Ohne Nutzerkonto fortfahren, Dateien im Uploadfeld freigeben und erst nach Kontrolle selbst absenden.')+
 hint('Für Nachweise und Dokumente. Die Annahme eines Antrags ist damit nicht gesichert. Prüfe etwaige Formvorgaben, Originale und Fristen.',true)+
 check('approved','Ich habe Person, Ziel, Text und Dateiauswahl geprüft.')+
 btn('send','Stadtportal öffnen','send')+link('browser','Alternativ im Browser öffnen')+link('contacts','Kontakt und Öffnungszeiten','phone')+
 fine('Im Browser werden keine Daten automatisch übernommen. Gewünschte Dateien zuvor aus der Ablage exportieren.');
}
function scannerView(){
 return title('PDF-Scanner')+(pages.length?`<div class="spread">${link('prevScan','‹ Zurück')}${tag('Seite '+(pageIndex+1)+' / '+pages.length)}${link('nextScan','Weiter ›')}</div><div class="preview"><img alt="Gescannte Seite" src="${pages[pageIndex].jpeg}"></div>`+grid(alt('earlier','Nach vorne'),alt('removePage','Seite löschen')):'')+
 group(pages.length?'Seite hinzufügen':'Seite aufnehmen')+grid(alt('camera',desktop?'Fotodatei':'Kamera','camera'),alt('photo','Aus Fotos','files'))+'<div class="space"></div>'+
 (pages.length?btn('makepdf','PDF sichern und lesen','check'):'')+fine('Bis zu 12 Seiten pro Scan. Nicht gespeicherte Seiten liegen nur im Arbeitsspeicher.')
}
function documentView(){
 let x=get(docId);
 if(!x)return hint('Datei nicht mehr vorhanden.');
 return title(x.name,'Ablage  /  '+size(x.size))+
 (viewable(x)?`<div class="spread">${link('prev','‹ Seite')}${tag((idx+1)+' / '+x.pages)}${link('next','Seite ›')}</div><div class="preview"><img id="image" style="width:${zoom*100}%" alt="Dokumentseite" src="view/${x.id}/${idx}"></div>`+
 grid(alt('zoom','Zoom ×'+zoom),alt('read','Text neu lesen'))+
 (x.pages>3?link('allpages','Bis zu 12 Seiten lesen'):'')+
 panel('<h3>Erkannter Inhalt</h3><small>'+esc((x.read||0)+' von '+x.pages+' Seiten ausgewertet. Text hier korrigieren, Original bleibt unverändert.')+'</small>'+field('text','Brieftext',x.text,'big')+btn('answer','Antwort vorbereiten','pen')):hint('Word-Datei als Anlage verfügbar. Für die Erkennung bitte eine PDF-Kopie öffnen.'))+
 field('rename','Dateiname',x.name)+grid(alt('renameDoc','Umbenennen'),alt('export','Exportieren','down'))+
 link('deleteDoc','Dokument löschen')
}
Object.assign(views,{
 forms:formList,wizard:wizardView,detect:respond,edit:editView,review:reviewView,scanner:scannerView,view:documentView,
 correct:()=>title('Briefdaten prüfen')+panel(contact())+btn('back','Angaben übernehmen','check'),
 picker:()=>title('Wohin geht der Brief?')+search('Amt oder Bereich suchen')+offices.map((o,i)=>group(o)+routes.map(([of,l],id)=>of===i?item('route:'+id,l,o,'bank',d.route===id):'').join('')).join('')+fine('Abgleich vom 30.12.2026. Aktuelle Optionen im Portal kontrollieren.'),
 attachments:()=>title('Anlagen auswählen')+btn('back','Übernehmen ('+d.attach.length+')','check')+grid(link('attachOpen','Neue Datei','up'),link('attachScan','Scannen','camera'))+search('Ablage durchsuchen')+state.docs.map(x=>docRow(x,'toggle',d.attach.includes(x.id))).join('')+hint('Nur markierte Dateien werden im Portal zur Freigabe angeboten.'),
 crop:()=>title('Seite ausrichten')+'<p>Ziehe die vier Punkte auf die Blattecken.</p><canvas id="crop" style="display:block;max-height:53vh;max-width:100%;margin:auto;touch-action:none"></canvas>'+grid(link('rotate','Drehen','undo'),link('reset','Ganzes Foto'))+field('mode','Bildmodus',mode,'Farbe;Graustufen;Kontrast')+btn('acceptPage','Seite übernehmen','check'),
 finish:()=>title('Eingang dokumentieren')+hint('Das Öffnen des Portals belegt keinen Versand. Bei unklarem Ausgang vor einem neuen Versuch den Eingang prüfen.',true)+field('status','Eigener Versandvermerk',d.status,'Entwurf;Ausgang unklar;Eingang selbst bestätigt')+field('receipt','Eingangsnummer oder Vermerk',d.receipt,'long')+d.proofs.map(id=>get(id)?docRow(get(id)):'').join('')+alt('receipt','Beleg aus Dateien hinzufügen','up')+'<div class="space"></div>'+btn('complete','Vermerk speichern','check')
});
Object.assign(views,{contacts:()=>title('Kontakte der Ämter und Dienstleister')+hint('Telefon, E-Mail, Adresse und Öffnungszeiten. Stand 30.12.2026. Bitte im Original prüfen.')+group('Ämter')+offices.map((o,i)=>'<details><summary>'+esc(o)+'</summary>'+routes.map(([of,l],id)=>of===i?contactHtml(contactInfo(id)):'').join('')+'</details>').join('')+group('Dienstleister')+providers.map(p=>'<div class="panel"><h3>'+esc(p.name)+'</h3><small>'+esc(p.category)+'</small>'+(p.phone?'<p>Telefon: <a class="link" href="tel:'+esc(p.phone.replace(/\s/g,''))+'">'+esc(p.phone)+'</a></p>':'')+(p.email?'<p>E-Mail: <a class="link" href="mailto:'+esc(p.email)+'">'+esc(p.email)+'</a></p>':'')+(p.address?'<p>Adresse: '+esc(p.address)+'</p>':'')+(p.hours?'<p>Öffnungszeiten: '+esc(p.hours)+'</p>':'')+(p.web?'<p>Web: <a class="link" href="'+esc(p.web)+'" target="_blank" rel="noopener">'+esc(p.web)+'</a></p>':'')+(p.note?'<small>'+esc(p.note)+'</small>':'')+'</div>').join('')});

let baEditingId='';
let baDraft={};
function baKindLabel(k){return k==='bescheid'?'Bescheid':k==='termin'?'Termin':k==='leistung'?'Leistung':'Sonstiges'}
Object.assign(views,{
 ba:()=>title('BA-Daten')+hint('Bescheide, Termine und Leistungen der Bundesagentur für Arbeit und des Jobcenters. Bleiben lokal und werden abgeglichen.')+
 btn('baAdd','Eintrag hinzufügen','plus')+
 (state.baRecords.length?state.baRecords.slice().sort((a,b)=>(b.due||b.date||'').localeCompare(a.due||a.date||'')).map(r=>
  '<div class="panel"><div class="spread"><h3>'+esc(r.title||baKindLabel(r.kind))+'</h3><span class="tag">'+esc(baKindLabel(r.kind))+'</span></div>'+
  (r.ref?'<small>Aktenzeichen/Vorgang: '+esc(r.ref)+'</small>':'')+
  (r.due?'<p>Frist/Termin: '+esc(r.due)+'</p>':'')+
  (r.date?'<small>Datum: '+esc(r.date)+'</small>':'')+
  (r.amount?'<p>Betrag: '+esc(r.amount)+'</p>':'')+
  (r.office?'<small>Stelle: '+esc(r.office)+'</small>':'')+
  (r.note?'<small>'+esc(r.note)+'</small>':'')+
  '<div class="stack"><button class="link" data-act="baEdit:'+r.id+'">Bearbeiten</button><button class="link" data-act="baDel:'+r.id+'">Löschen</button></div></div>').join(''):
  panel('Noch keine Einträge. Füge Bescheide, Termine oder Leistungen hinzu.')),
 baEdit:()=>{const r=Object.assign({id:'',kind:'bescheid',title:'',ref:'',date:'',due:'',amount:'',office:'',note:''},state.baRecords.find(x=>x.id===baEditingId)||{},baDraft);
  return title(baEditingId?'Eintrag bearbeiten':'Neuer Eintrag')+
  field('ba.kind','Art',r.kind,'bescheid;termin;leistung;sonstiges')+
  field('ba.title','Bezeichnung',r.title)+
  field('ba.ref','Aktenzeichen / Vorgangsnummer',r.ref)+
  grid(field('ba.date','Datum',r.date,'date'),field('ba.due','Frist / Termin',r.due,'date'))+
  field('ba.amount','Betrag, optional',r.amount)+
  field('ba.office','Stelle / Amt',r.office)+
  field('ba.note','Notiz, optional',r.note,'long')+
  '<div class="stack">'+btn('baSave','Speichern','check')+alt('back','Abbrechen')+'</div>'
 }
});
