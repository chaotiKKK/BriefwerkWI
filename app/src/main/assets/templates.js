'use strict';
// A field with a leading * is requested for a useful draft, not a legal requirement.
// A fourth component restricts the field to a preceding answer.
const templates={};
function form(id,group,title,route,opening,lines,proof,tip=''){
 templates[id]={id,group,title,route,opening,fields:lines.split('\n').map(l=>{
   const [key,label,type='text',cond='']=l.split('|');return {key:key.replace('*',''),required:key.startsWith('*'),label,type,cond}
 }),proof:proof.split('|').filter(Boolean),tip}
}
const child='*child|Name des Kindes\n*birth|Geburtsdatum des Kindes|date';
const base='*start|Gewünschter Beginn|date\n*count|Personen im Haushalt|count';
const finances='*income|Einkommenssituation|Keine eigenen Einkünfte;Beschäftigt;Selbstständig;Sonstige Einkünfte\namount|Monatliches Einkommen in Euro|eur|income!Keine eigenen Einkünfte\nmore|Weitere Einkünfte und Änderungen|long';
const housing='*living|Wohnsituation|Miete;Eigentum;Bei Angehörigen;Andere\nrent|Monatliche Grundmiete in Euro|eur|living=Miete\nfees|Nebenkosten ohne Heizung in Euro|eur|living=Miete\nheat|Heizkosten in Euro|eur';
const bill='*sum|Benötigter Betrag in Euro|eur\n*need|Grund des Bedarfs|long\nwhen|Fälligkeit|date';
const period='*until|Bisher bewilligt bis|date\n*start|Fortsetzung ab|date\n*changes|Änderungen seit dem letzten Bescheid|Keine Änderungen;Einkommen;Haushalt;Unterkunft;Mehrere Änderungen\n*what|Was hat sich seit wann geändert?|long|changes!Keine Änderungen';
const previous='Letzter Bescheid|Aktuelle Einkommensnachweise|Aktuelle Wohnkosten';
form('new','Existenzsicherung','Bürgergeld · Erstantrag',13,'ich beantrage Leistungen zur Sicherung des Lebensunterhalts nach dem SGB II.',base+'\nchildren|Davon minderjährige Kinder|number\n'+finances+'\n'+housing+'\nprior|Bisheriger Leistungsbezug und Zeitraum\ncoverage|Krankenversicherung\nspecial|Besondere Bedarfe|long','Amtlicher Hauptantrag und passende Anlagen|Identitätsnachweis nach Vorgabe|Einkommen und Vermögen|Mietvertrag und Heizkosten|Vorherige Bescheide','Für den vollständigen Antrag die verlangten amtlichen Formulare ergänzen. Ein Begleitbrief ersetzt sie nicht.');
form('renew','Existenzsicherung','Bürgergeld · Weiterbewilligung',13,'ich beantrage die Weiterbewilligung meiner Leistungen nach dem SGB II.',period+'\n*count|Personen in der Bedarfsgemeinschaft|count\n'+finances+'\n'+housing,previous+'|Ausgefüllter Weiterbewilligungsantrag');
form('loan','Existenzsicherung','Darlehen in einer Notlage',13,'ich bitte um kurzfristige Prüfung eines Darlehens zur Deckung des folgenden Bedarfs.','*kind|Anlass|Strom oder Gas;Mietrückstand;Haushaltsgerät;Möbel;Anderer Bedarf\n'+bill+'\n*own|Warum kann der Betrag nicht selbst aufgebracht werden?|long\nattempt|Bereits versuchte Lösungen|long\nprovider|Versorger oder Gläubiger\n*cut|Droht eine Versorgungssperre?|Ja;Nein;Unbekannt|kind=Strom oder Gas\n*cutday|Angekündigter Sperrtermin|date|cut=Ja\n*device|Welches Gerät ist betroffen?|text|kind=Haushaltsgerät\n*repair|Reparatur oder Ersatz und Kosten|long|kind=Haushaltsgerät\nlandlord|Kontakt mit der Vermietung|long|kind=Mietrückstand','Kostenaufstellung|Nachweise zur finanziellen Situation','Bei akuter Notlage parallel die zuständige Stelle direkt kontaktieren. Eine Portalnachricht garantiert keine sofortige Bearbeitung.');
form('change','Existenzsicherung','Veränderung mitteilen',13,'ich möchte Ihnen eine Änderung zu meinem Leistungsbezug mitteilen.','*kind|Art der Änderung|Einkommen;Umzug;Haushalt;Miete;Beschäftigung;Sonstiges\n*start|Gültig ab|date\nold|Bisherige Situation|long\n*what|Neue Situation|long\namount|Neuer Monatsbetrag in Euro|eur|kind=Einkommen\naddress|Neue Anschrift|text|kind=Umzug','Beleg zur Änderung|Gegebenenfalls amtliche Veränderungsmitteilung');
form('extra','Existenzsicherung','Erstausstattung',13,'ich beantrage Unterstützung für die erforderliche Erstausstattung.','*kind|Anlass|Wohnung;Schwangerschaft und Geburt;Bekleidung\n*need|Benötigte Gegenstände und Anzahl|long\n*reason|Warum fehlen diese Gegenstände?|long\nwhen|Benötigt ab|date\nsum|Geschätzte Gesamtkosten in Euro|eur','Bedarfsliste und Preisübersicht|Nachweis zum Anlass');
form('more','Existenzsicherung','Mehrbedarf prüfen lassen',13,'ich bitte um Prüfung und Berücksichtigung eines Mehrbedarfs.','*need|Anlass des Mehrbedarfs|long\n*start|Beginn|date\nend|Voraussichtliches Ende|date\nsum|Zusätzliche monatliche Kosten in Euro|eur','Geeignete Nachweise zum Bedarf|Kostenbelege','Nur die für das Anliegen nötigen Angaben machen.');
form('s12','Existenzsicherung','Sozialhilfe · Weiterbewilligung',14,'ich beantrage die weitere Gewährung der bisherigen Leistungen nach dem SGB XII.',period+'\n'+finances+'\n'+housing,previous+'|Amtliches Formular und Anlagen');
form('kg','Familie','Kindergeld',-2,'ich möchte Kindergeld für das nachfolgend genannte Kind beantragen.',child+'\n*start|Gewünschter Beginn|date\n*relation|Verhältnis zum Kind|Elternteil;Pflegeelternteil;Stiefelternteil;Sonstiges\n*home|Wohnort des Kindes\n*age|Situation|Minderjährig;Ab 18\n*school|Aktueller Status|Schule;Ausbildung;Studium;Übergang;Sonstiges|age=Ab 18\nend|Voraussichtliches Ende|date|age=Ab 18\nabroad|Auslandsbezug|Ja;Nein\ncountry|Betroffene Länder|text|abroad=Ja','Hauptantrag und Anlage Kind|Steuer-IDs für die Familienkasse bereithalten und nur im zuständigen Verfahren angeben','Die Familienkasse ist im Stadtportal nicht auswählbar. Der vollständige Entwurf bleibt lokal.');
form('kiz','Familie','Kinderzuschlag',-2,'ich beantrage die Prüfung eines Kinderzuschlags.',base+'\n*children|Kinder im Haushalt und Alter|long\n*kind|Anlass|Erstantrag;Folgeantrag\nuntil|Letzter Bewilligungszeitraum bis|date|kind=Folgeantrag\n'+finances+'\n'+housing,'Amtlicher Antrag und Anlagen|Nachweise zum Einkommen der Eltern und Kinder|Wohnkosten|Letzter Bescheid bei Folgeantrag');
form('uvg','Familie','Unterhaltsvorschuss',24,'ich beantrage Unterhaltsvorschuss für mein Kind.',child+'\n*start|Gewünschter Beginn|date\n*home|Seit wann lebt das Kind bei Ihnen?|date\n*paid|Zahlungen des anderen Elternteils|Keine;Teilweise;Unregelmäßig\namount|Zuletzt gezahlter Betrag in Euro|eur|paid!Keine\neffort|Bisherige Schritte|long','Amtlicher Antrag|Geburtsurkunde|Nachweise über Unterhaltszahlungen|Vorhandener Unterhaltstitel');
form('edu','Familie','Bildung und Teilhabe',16,'ich bitte um Übernahme der folgenden Kosten für Bildung und Teilhabe.',child+'\n*kind|Bedarf|Klassenfahrt;Mittagessen;Lernförderung;Schulbedarf;Sport oder Kultur;Beförderung\n*school|Einrichtung oder Verein\n*start|Beginn|date\nend|Ende|date\nsum|Kosten in Euro|eur\nbenefit|Zugrunde liegende Leistung','Leistungsbescheid|Bestätigung der Einrichtung|Kostenbeleg');
form('kita','Familie','Zuschuss zur Kinderbetreuung',22,'ich beantrage einen Zuschuss zu den Betreuungskosten.',child+'\n*school|Betreuungseinrichtung\n*start|Beginn|date\nhours|Betreuungsumfang\n*sum|Monatlicher Beitrag in Euro|eur','Betreuungsvertrag|Beitragsfestsetzung|Einkommensnachweise');
form('rent','Wohnen','Wohngeld · Erst- oder Folgeantrag',-3,'ich beantrage Wohngeld für meinen Haushalt.','*kind|Art des Antrags|Erstantrag;Weiterleistung;Änderung\nuntil|Bisher bewilligt bis|date|kind=Weiterleistung\n'+base+'\n'+housing+'\n'+finances,'Wohngeldformular|Nachweise der Wohnkosten|Einkommensnachweise der Haushaltsmitglieder','Wohngeld ist kein eigener Bereich im geprüften Briefkasten. Bitte die Zuständigkeit klären.');
form('danger','Wohnen','Drohender Wohnungsverlust',18,'ich bitte wegen eines drohenden Wohnungsverlusts um kurzfristige Unterstützung.','*kind|Aktueller Stand|Zahlungsrückstand;Kündigung;Räumungsklage;Räumungstermin;Andere Situation\n*need|Was ist passiert?|long\nwhen|Nächster bekannter Termin|date\nsum|Offener Betrag in Euro|eur\ncount|Betroffene Personen|count\nattempt|Bisherige Lösungsversuche|long','Schreiben der Vermietung oder des Gerichts|Mietvertrag|Forderungsaufstellung','Bei dringenden Terminen sofort zusätzlich direkten Kontakt aufnehmen.');
form('proof','Antworten','Nachweise nachreichen',-1,'ich reiche Unterlagen zu meinem Vorgang nach.','topic|Bezug oder angeforderte Unterlagen|long\n*complete|Sind alle geforderten Unterlagen verfügbar?|Ja;Noch nicht;Unklar\n*missing|Welche Unterlagen fehlen?|long|complete=Noch nicht\nlater|Voraussichtlich verfügbar ab|date|complete=Noch nicht','Ausgewählte Nachweise mit der Anforderung vergleichen');
form('extend','Antworten','Fristverlängerung erbitten',-1,'ich bitte um Verlängerung der Frist und um eine kurzfristige schriftliche Rückmeldung.','*due|Genannte Frist|date\n*later|Gewünschter neuer Termin|date\n*reason|Grund und noch fehlende Unterlagen|long\nattempt|Bereits unternommene Schritte|long','Gegebenenfalls Beleg über die Verzögerung','Die Bitte ändert die Frist nicht automatisch.');
form('review','Antworten','Bescheid oder Anhörung klären',-1,'ich bitte um Erläuterung der folgenden Punkte und eine schriftliche Rückmeldung.','*topic|Welche Aussage möchten Sie klären?|long\nfacts|Ihre Darstellung|long\nrequest|Gewünschte Klärung|long','Begründung und Rechtsbehelfsbelehrung prüfen|Belege zur eigenen Darstellung','Eine Rückfrage ist kein fristwahrender Rechtsbehelf. Bei Bescheiden die genannten Fristen und zulässigen Wege prüfen.');
form('status','Antworten','Bearbeitungsstand erfragen',-1,'ich bitte um Auskunft zum Bearbeitungsstand und eine kurze Mitteilung, falls noch Unterlagen fehlen.','*topic|Anliegen\n*when|Eingereicht am|date\nreceipt|Eingangsnummer\nreason|Grund der Nachfrage|long','Vorhandene Eingangsbestätigung');
form('reply','Antworten','Freies Anschreiben',-1,'','topic|Anliegen|long','');
function active(f,a,t){
 if(!f.cond)return true;
 const [,k,op,v]=f.cond.match(/^(\w+)([=!])(.+)$/);
 return !!a[k]&&active(t.fields.find(z=>z.key===k),a,t)&&(op==='='?a[k]===v:a[k]!==v);
}
function displayDate(s){return s&&/^\d{4}-\d\d-\d\d$/.test(s)?s.split('-').reverse().join('.'):s}
function isoDate(s){const m=(s||'').replace(/\s/g,'').match(/^(\d\d?)\.(\d\d?)\.(\d{4})$/);if(!m)return '';let d=m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0');return !isNaN(Date.parse(d))&&new Date(d).toISOString().startsWith(d)?d:''}
function checks(t,a,extra=[]){
 const arr=[...extra,...t.proof];
 if(a.kind==='Strom oder Gas')arr.push('Aktuelle Forderung des Versorgers',...(a.cut==='Ja'?['Sperrankündigung']:[]));
 if(a.kind==='Haushaltsgerät')arr.push('Angebot oder Reparaturkostenvoranschlag');
 if(a.kind==='Mietrückstand')arr.push('Mietkonto oder Mahnung');
 if(a.income==='Selbstständig')arr.push('Unterlagen zur Selbstständigkeit');
 if(a.age==='Ab 18')arr.push('Schul-, Studien- oder Ausbildungsnachweis');
 if(a.abroad==='Ja')arr.push('Unterlagen zum Auslandsbezug');
 if(a.changes&&a.changes!=='Keine Änderungen')arr.push('Belege zu den Änderungen');
 return [...new Set(arr)]
}
function validate(t,a){
 let errors=[];
 for(let f of t.fields.filter(f=>active(f,a,t))){
  const v=(a[f.key]||'').trim();
  if(!v&&f.required)errors.push(f.label);
  else if(v&&f.type==='eur'&&!/^\d{1,8}([,.]\d{1,2})?$/.test(v))errors.push(f.label+' (z. B. 120,50)');
  else if(v&&['count','number'].includes(f.type)&&(!/^\d{1,2}$/.test(v)||Number(v)<(f.type==='count'?1:0)))errors.push(f.label);
 }
 if(a.due&&a.later&&a.later<=a.due)errors.push('Neuer Termin muss nach der genannten Frist liegen');
 if(a.until&&a.start&&a.start<=a.until&&['renew','s12'].includes(t.id))errors.push('Beginn der Fortsetzung überprüfen');
 if(a.birth&&a.birth>new Date().toISOString().slice(0,10))errors.push('Geburtsdatum liegt in der Zukunft');
 if(a.start&&a.end&&a.end<a.start)errors.push('Zeitraum prüfen');
 if(t.id==='new'&&Number(a.children)>Number(a.count))errors.push('Personenzahl prüfen');
 return errors;
}
function compose(t,a,d){
 const name=[d.person.first,d.person.last].filter(Boolean).join(' ');
 const ref=d.date?'Ich beziehe mich auf Ihr Schreiben vom '+d.date+'.':'';
 const facts=t.fields.filter(f=>active(f,a,t)&&a[f.key]?.trim()).map(f=>{
  let val=a[f.key].trim();
  if(f.type==='date')val=displayDate(val);
  if(f.type==='eur')val=Number(val.replace(',','.')).toLocaleString('de-DE',{minimumFractionDigits:2})+' €';
  return f.label.replace(/ in Euro$|\?$/,'')+' – '+val
 }).join('\n');
 let opening=t.opening;
 if(t.id==='proof')opening=d.attach.length?'anbei erhalten Sie die ausgewählten Nachweise.':'ich melde mich wegen Ihrer Anforderung von Nachweisen.';
 if(t.id==='proof'&&a.complete==='Noch nicht')opening+=' Die noch fehlenden Unterlagen werde ich nachreichen. Bitte informieren Sie mich, wenn Sie für die Zwischenzeit einen anderen Nachweis benötigen.';
 if(t.id==='loan'&&a.kind==='Strom oder Gas'&&a.cut==='Ja'&&a.cutday)opening+=' Wegen der angekündigten Versorgungssperre am '+displayDate(a.cutday)+' bitte ich nach Möglichkeit um eine Entscheidung vor diesem Termin.';
 if(t.id==='extend'&&a.due&&a.later)opening='ich bitte darum, die Frist vom '+displayDate(a.due)+' bis zum '+displayDate(a.later)+' zu verlängern. Bitte teilen Sie mir kurzfristig schriftlich mit, ob das möglich ist.';
 if(t.id==='renew'&&a.start)opening='ich beantrage die Weiterbewilligung der Leistungen nach dem SGB II ab dem '+displayDate(a.start)+'. Bitte teilen Sie mir mit, falls für eine lückenlose Bearbeitung noch etwas fehlt.';
 if(d.role==='represent')opening='ich schreibe in Vertretung für '+name+'.\n'+(opening?opening[0].toUpperCase()+opening.slice(1):'');
 return ['Sehr geehrte Damen und Herren,',opening,ref,facts,a.note?.trim(),t.id==='reply'?'':'Bitte bestätigen Sie mir den Eingang und teilen Sie mir mit, falls weitere Angaben erforderlich sind.','Mit freundlichen Grüßen\n'+(d.role==='represent'?d.agent:name)].filter(Boolean).join('\n\n')
}
if(typeof module!=='undefined')module.exports={templates,active,compose,checks,validate,isoDate};