'use strict';
// A separate capture path for contact information. No birth, nationality, identifier or MRZ fields.
const profileLabels={first:'Vorname',last:'Nachname',street:'Straße / Postfach',num:'Hausnummer',zip:'Postleitzahl',city:'Ort'};
let proposed={},checked={},profileBusy=false;
function addressFromText(raw){
 let text=String(raw).normalize('NFKC').replace(/\r/g,'').replace(/[ \t]+/g,' ').replace(/[\u00ad]/g,'');
 let lines=text.split('\n').map(l=>l.trim()).filter(l=>l&&!l.includes('<<')&&!/^[A-Z0-9<]{19,}$/.test(l));
 const out={};
 function cleanName(s){
  if(!s||s.length>60||/[/<>:0-9]|national|geburt|deutsch|behörde|personalausweis|bundesrepublik|signature|address|anschrift|geschlecht|sex|familienname|vorname|surname|given name|gültig|gültigkeit|ausweis|staat|datum|ausstellung|ort des|name of|place of|date of|prénoms|document|identit|mitarbeiter|bearbeiter|dienststelle|ansprechpartner/i.test(s))return '';
  return /^[\p{L}][\p{L}\p{M}'’ .-]{0,59}$/u.test(s)?s.trim():''
 }
 function following(rx){
  for(let i=0;i<lines.length;i++){
    const m=lines[i].match(rx); if(!m)continue;
    const value=lines[i].slice(m[0].length).trim();
    if(value&&!/^[/|]/.test(value)&&cleanName(value))return cleanName(value);
    const next=cleanName(lines[i+1]);if(next)return next
  }return ''
 }
 const ln=following(/^(?:name(?:\s*\/\s*surname)?|familienname|nachname|surname|name\s+bei\s+geburt)\s*[:.]?\s*/i);
 const fn=following(/^(?:vorname(?:n|\(n\))?|given names?|vornamen)\s*[:.]?\s*/i);
 const idLike=/personalausweis|identity card|bundesrepublik deutschland|surname|given names|ausweisinhaber/i.test(text);
 if(ln&&(fn||idLike||/nachname|familienname/i.test(text)))out.last=ln;
 if(fn)out.first=fn;
 const address=/^(?:anschrift|wohnanschrift|adresse|address|wohnort)\b/i;
 let pos=lines.findIndex(l=>address.test(l));
 const zipLine=/^(\d{5})\s+([\p{L}][\p{L} ()'’.\-]{1,48})$/u;
 const streetLine=/^([\p{L}][\p{L}0-9 \-.'’]{1,55}?)\s+(\d{1,4}(?:\s?[a-zA-Z]|[-/]\d{1,4})?)$/u;
 const candidates=[];
 for(let i=0;i<lines.length;i++){
    const pc=lines[i].replace(/^(?:D-|\bDE-)/i,'').match(zipLine);if(!pc)continue;
    for(const dir of [-1,1]){
      const house=(lines[i+dir]||'').match(streetLine);
      if(!house||/postfach|briefkasten|telefon|datum|e mail|nummer|aktenzeichen|kunden|sachgebiet|amt für/i.test(house[1]))continue;
      const before=lines[i+(dir===-1?-2:-1)]||'';
      const full=cleanName(before.replace(/^(Frau|Herrn?|Familie|An)\s+/i,''));
      const personal=full.split(/ +/).length>=2&&!/amt|kasse|jobcenter|stadt|zentrum|geschäft|service| gmbh|abteilung|fachbereich|referat|verwaltung|bank|firma| wiesbaden|team|arbeit |institut|agentur|gericht/i.test(full);
      const marked=pos>=0&&i>=pos&&i<=pos+5;
      if(!marked&&!personal)continue;
      const parts=personal?full.split(' '):[];
      let last=parts.pop();
      candidates.push({weight:(marked?6:0)+(personal?3:0)+(/frau|herrn?/i.test((lines[i-3]||'')+' '+before)?3:0),
        data:{street:house[1],num:house[2],zip:pc[1],city:pc[2],...(personal&&!idLike?{first:parts.join(' '),last}:{})}});
    }
 }
 candidates.sort((a,b)=>b.weight-a.weight);
 if(candidates.length&&(!candidates[1]||candidates[0].weight>candidates[1].weight))Object.assign(out,candidates[0].data);
 if(!idLike&&!out.last){
    const who=following(/^(?:empfänger(?:in)?|antragsteller(?:in)?|name und vorname|vor- und nachname)\s*:\s*/i);
    if(who?.includes(' ')){const names=who.split(' ');out.last=names.pop();out.first=names.join(' ')}
 }
 return out
}
function compareCandidate(text){
 const next=addressFromText(text);let count=0;
 for(let k of Object.keys(profileLabels)){
  if(next[k]&&norm(next[k])!==norm(profile[k])){proposed[k]=next[k];checked[k]=false;count++}
 }
 render();
 notice(count?count+' mögliche Ergänzungen. Bitte alle Werte mit dem Original prüfen.':Object.keys(next).length?'Keine Abweichung erkannt. Bitte selbst überprüfen.':'Keine eindeutigen Kontaktfelder. Andere Seite fotografieren oder manuell ergänzen.')
}
async function scanPersonalFile(value){
 profileBusy=true;busy('Kontaktfelder lokal lesen …');
 try{
   let raw='';
   if(value.pages>1)for(let i=0;i<Math.min(value.pages,2);i++){const r=await recognisePage(value.id,i,true);raw+=r.text+'\n'}
   else raw=(await recognisePage(value.id,0,true)).text;
   if(scr==='idscan')compareCandidate(raw)
 }catch{notice('Kein lesbares Dokument. Bitte bei gutem Licht wiederholen.')}
 finally{req('forget',{id:value.id});profileBusy=false;busy('')}
}
function startComparison(){conflicts={};observations={};proposed={};checked={};go('idscan')}
function compareView(){
 const keys=Object.keys(proposed);
 return title(profile.id?'Person abgleichen':'Person aus Foto anlegen','Persönliche Daten')+
 hint('Ausweis, Bescheid oder Brief verwenden. Nur mit Erlaubnis der betroffenen Person. Nimm bei Bedarf die zweite Seite auf. Die App liest Name und Anschrift. Du wählst jedes Feld selbst aus.')+
 '<div class="stack">'+(desktop?'':btn('identityCamera','Foto aufnehmen','camera'))+alt('identityOpen','Bild oder PDF auswählen','up')+
 (state.docs.some(viewable)?link('identityExisting','Bereits abgelegten Brief verwenden','files'):'')+'</div>'+
 (keys.length?group('Gefundene Angaben')+keys.map(k=>panel(check('usevalue.'+k,profileLabels[k]+' übernehmen',!!checked[k])+'<small>Gespeichert · '+esc(profile[k]||'Noch leer')+'</small>'+field('proposed.'+k,'Vorschlag prüfen',proposed[k]))).join('')+btn('applyvalues','Auswahl ins Profil übernehmen','check'):hint('Für den Namen die Vorderseite, für die Anschrift die Rückseite im Querformat aufnehmen. Bei Briefen das Adressfeld gut lesbar halten.'))+
 link('back','Zurück zur manuellen Eingabe')+
 fine('In diesem Modus wird kein neues Dokument archiviert. Temporäre Arbeitskopien werden nach dem Lesen entfernt. Die ursprüngliche Datei, eventuelle Kamerakopien und bereits abgelegte Briefe bleiben bestehen. Die App prüft keine Echtheit.')
}
function registerProfile(){
 views.idscan=compareView;
 views.existing=()=>title('Brief auswählen')+search('Name oder Inhalt suchen')+state.docs.filter(viewable).map(x=>docRow(x,'identityDoc')).join('');
 const person=views.profile;views.profile=()=>item('idscan',profile.id?'Daten aus Dokument abgleichen':'Person aus Dokument übernehmen','Ausweis, Brief, Bescheid oder Foto','scan')+person();
 const list=views.profiles;views.profiles=()=>item('scanNew','Person aus Foto anlegen','Nur bestätigte Kontaktfelder speichern','camera')+list();
 const doc=views.view;views.view=()=>doc()+(viewable(get(docId))?alt('docPerson','Kontakt aus Brief anlegen','person'):'');
 prompts.idscan='Dokument einlesen. Wähle Foto aufnehmen oder Bild auswählen. Vergleiche die Vorschläge und bestätige jedes Feld selbst.';
}
if(typeof module!=='undefined')module.exports={addressFromText};
