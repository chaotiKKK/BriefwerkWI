'use strict';
const offices=['Kassen- und Steueramt','Stadtamt','Amt für Zuwanderung und Integration','Sozialleistungs- und Jobcenter','Amt für Soziale Arbeit','Gesundheitsamt'];
// The order and wording follow the visible two-stage lists on 30 December 2026.
const routes=[
 [0,'Buchhaltung','buchhaltung|finanzbuchhaltung'],
 [0,'Gewerbesteuer und Grundsteuer','gewerbesteuer|grundsteuer|grundbesitzabgaben'],
 [0,'Mahnung','zahlungserinnerung|mahnung|mahngebuhr'],
 [0,'SEPA-Basis-Lastschriftmandat abgeben','lastschriftmandat|sepa basis|einzugsermachtigung'],
 [0,'Übrige Angelegenheiten bzw. Zuständigkeit unbekannt','kassenzeichen|stadtkasse'],
 [0,'Hundesteuer, Zweitwohnungsteuer, Spielapparatesteuer, Wettaufwandsteuer','hundesteuer|zweitwohnungsteuer|zweitwohnungssteuer|spielapparatesteuer|wettaufwandsteuer'],
 [0,'Verwaltungsvollstreckung','verwaltungsvollstreckung|vollstreckungsankundigung|vollstreckungsstelle|pfandungsverfugung'],
 [0,'Zahlungsverkehr','zahlungsverkehr|fehlbuchung|doppelzahlung'],
 [1,'Bürgerbüro','burgerburo|einwohnermeldeamt|meldebescheinigung|melderegister|personalausweis|reisepass'],
 [1,'Standesamt','standesamt|geburtsurkunde|eheurkunde|sterbeurkunde|eheschliessung|geburtsanzeige|geburtenregister'],
 [2,'Ausländerbehörde allgemein','auslanderbehorde|aufenthaltstitel|aufenthaltserlaubnis|niederlassungserlaubnis|fiktionsbescheinigung'],
 [2,'Integrationsabteilung','integrationsabteilung|integrationskurs|integrationsforderung'],
 [3,'AsylbLG - Materielle Leistungen und Maßnahmemanagement Geflüchtete','asylblg|asylbewerberleistungsgesetz|massnahmemanagement gefluchtete'],
 [3,'Bürgergeld / SGB II Leistungen zum Lebensunterhalt','burgergeld|sgb ii\\b|sgb 2\\b|grundsicherungsgeld|bedarfsgemeinschaft|kommunales jobcenter|bg nummer|bg nr|weiterbewilligungsantrag nach dem zweiten'],
 [3,'SGB XII','sgb xii|sgb 12\\b|grundsicherung im alter|hilfe zum lebensunterhalt|sozialhilfe'],
 [3,'Aufnahmemanagement (für Asylsuchende und geflüchtete Ukrainer*innen)','aufnahmemanagement|aufnahme von asylsuchenden'],
 [3,'Bildung und Teilhabe','bildung und teilhabe|bildungspaket|lernforderung|but leistungen|bildungs und teilhabe'],
 [3,'Soziale Arbeit in Unterkünften','soziale arbeit in unterkunften|sozialdienst in unterkunften'],
 [3,'Wohnungsnotfallhilfe','wohnungsnotfallhilfe|wohnungslosigkeit|raumungsklage|drohender wohnungsverlust'],
 [3,'500540 Koordination und Projekte','500540|koordination und projekte'],
 [3,'Service und Finanzen (500242)','500242|service und finanzen'],
 [4,'Beistandschaften, Beurkundungen, Beratungen zum Unterhalt','beistandschaft|unterhaltsberatung|unterhaltsbeurkundung|vaterschaftsanerkennung'],
 [4,'Bezuschussung von Kinderbetreuungsbeiträgen','kinderbetreuungsbeitrag|betreuungsbeitrag|kita beitrag|beitragszuschuss|kita gebuhren'],
 [4,'Fehlbelegungsabgabe','fehlbelegungsabgabe'],
 [4,'Unterhaltsvorschuss/Antrag (UVG)','unterhaltsvorschuss|unterhaltsausfall|uvg\\b'],
 [4,'Vormundschaften und Pflegschaften','vormundschaft|pflegschaft'],
 [4,'Wirtschaftliche Jugendhilfe','wirtschaftliche jugendhilfe|jugendhilfekosten'],
 [4,'Wohnungsvermittlung','wohnungsvermittlung|wohnberechtigungsschein|sozialwohnung'],
 [4,'Zuschuss für das Ferienangebot an Schulen','ferienangebot an schulen|ferienbetreuung'],
 [4,'Anderes Thema','anderes thema amt fur soziale arbeit'],
 [5,'Infektionsschutz','infektionsschutz|ifsg\\b|masernschutz|gesundheitsamt']
];
function norm(s){return String(s||'').toLowerCase().replace(/ß/g,'ss').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim()}
function first(text,reg){return (text.match(reg)||[])[1]?.trim()||''}
function analyse(raw,profiles=[]){
 const text=raw.normalize('NFKC').replace(/[‐‑‒–—−]/g,'-').replace(/\u00ad/g,'').replace(/\bSGB\s*(?:ll|Il|lI)\b/g,'SGB II').replace(/\r/g,'').replace(/[ \t]+/g,' ').replace(/(\p{Ll})-\n(\p{Ll})/gu,'$1$2').trim();
 const head=text.slice(0,2000), start=norm(head.slice(0,500)), all=norm(text), header=norm(head);
 const lines=head.split(/\n+/).map(s=>s.trim()).filter(Boolean);
 const target=routes.map(([office,label,words],id)=>{
   let rx=new RegExp('\\b(?:'+words+')','i'), match=all.match(rx);
   let score=match?(rx.test(start)?7:rx.test(header)?5:3):0;
   let same=start.includes(norm(offices[office])) || office===3&&/jobcenter/.test(start);
   if(score&&same)score+=3;
   if([2,4,7].includes(id)&&!same&&!/landeshauptstadt wiesbaden|stadtkasse|kassenzeichen/.test(start))score=0;
   if(id===13&&!score&&/jobcenter/.test(start)&&/weiterbewillig|leistungsgewahrung|sgb ii\b|bg nr|bewilligungszeitraum/.test(all))score=6;
   if(id===13&&/sgb xii|asylblg/.test(start)&&!/sgb ii\b|burgergeld/.test(start))score=0;
   if([16,18].includes(id)&&score&&rx.test(start))score+=2;
   return {id,score,reason:match?.[0]||'Jobcenter'};
 }).filter(r=>r.score>0).sort((a,b)=>b.score-a.score);
 let ext=/familienkasse|kindergeldnummer/.test(start)?'Familienkasse':/wohngeldstelle|wohngeldbehorde|wohngeldbescheid/.test(start)?'Wohngeldstelle':/eswe versorgung|stadtwerke|energieversorger/.test(start)?'Energieversorger':'';
 if(!ext&&!target.length&&/kindergeld|kinderzuschlag|wohngeld/.test(all))ext=/wohngeld/.test(all)?'Wohngeldstelle':'Familienkasse';
 if(/(?:landeshauptstadt|stadtverwaltung|jobcenter|stadt) (?!wiesbaden\b|der\b|fur\b|und\b)(?:mainz|frankfurt|berlin|darmstadt|koln|hamburg|offenbach|munchen)\b/.test(start))ext='Andere Kommune';
 let route=!ext && target[0]?.score>=5 && (!target[1] || target[0].score>=target[1].score+2)?target[0].id:-1;
 const ref=first(head,/(?:akten[- ]?zeichen|gesch[äa]fts[- ]?zeichen|unser zeichen|kassenzeichen|(?:^|\s)(?:az|gz)\.?)(?:\s*\([^)]{1,65}\))?\s*[:.\-]?\s*((?=[^\n]{0,20}\d)[a-z0-9][a-z0-9/._\-]{1,38}(?: *[/\-] *[\w.-]+| +\d[\d.\-/]*)*)/im);
 const customer=first(head,/(?:kunden[- ]?(?:nummer|nr\.?)|bg[- ]?(?:nr\.?|nummer)|kindergeldnummer|kundennr|bedarfsgemeinschaftsnummer)\s*[:.]?\s*([a-z0-9][a-z0-9/._\-]{2,35})/i);
 const date=first(head,/(?:datum|schreiben vom|wiesbaden,?(?: den)?)\s*[:.]?\s*(\d{1,2}\.\s?\d{1,2}\.\s?\d{2,4})/i);
 const due=first(text,/(?:bis(?:\s+(?:zum|zum spätestens|spätestens))?|frist(?:ende)?|spätestens am)\s*[:.]?\s*(?:zum\s+)?(\d{1,2}\.\s?\d{1,2}\.\s?\d{2,4})/i);
 let person={};
 for(let i=1;i<Math.min(lines.length,23);i++){
   const city=lines[i].match(/^(\d{5})\s+([\p{L} .-]{2,38})$/u);
   const street=lines[i-1].match(/^(.{2,55}?)\s+(\d+[ \-\/]?[a-z0-9]*)$/i);
   if(!city||!street||/postfach/i.test(street[1]))continue;
   let full=(lines[i-2]||'').replace(/^(?:Frau|Herrn?|Familie|An)\s+/i,'');
   if(!/^[\p{L}.'-]+(?: [\p{L}.'-]+){1,5}$/u.test(full)||/amt|stadt|kasse|jobcenter|wiesbaden|gmbh|abteilung|beratung|service|zentrum|dezernat/i.test(full))continue;
   let tokens=full.split(' ');
   person={last:tokens.pop(),first:tokens.join(' '),street:street[1],num:street[2],zip:city[1],city:city[2]};break;
 }
 let candidates=profiles.filter(p=>p.first&&p.last&&norm(p.first+' '+p.last)===norm((person.first||'')+' '+(person.last||''))&&(!p.zip||p.zip===person.zip)&&(!p.street||norm(p.street)===norm(person.street))&&(!p.num||norm(p.num)===norm(person.num)));
 let todo=[];
 for(const [rx,item] of [[/kontoauszug/,'Kontoauszüge'],[/mietbescheinigung/,'Mietbescheinigung'],[/mietvertrag/,'Mietvertrag'],[/betriebskostenabrechnung|nebenkostenabrechnung/,'Nebenkostenabrechnung'],[/lohnabrechnung|gehaltsabrechnung|verdienstbescheinigung/,'Verdienstnachweis'],[/schulbescheinigung/,'Schulbescheinigung'],[/immatrikulation/,'Immatrikulationsbescheinigung'],[/geburtsurkunde/,'Geburtsurkunde'],[/bewilligungsbescheid/,'Bewilligungsbescheid'],[/arbeitsvertrag/,'Arbeitsvertrag'],[/kostenvoranschlag/,'Kostenvoranschlag'],[/mahnung|sperrankundigung/,'Mahnung oder Sperrankündigung'],[/aufenthaltstitel/,'Aufenthaltstitel']])if(rx.test(all))todo.push(item);
 const sensitive=/ablehnung|abgelehnt|aufhebung|ruckforderung|anh[oö]rung|widerspruch|rechtsbehelf|versagung|sanktion|vollstreckung|kundigung|sperrankundigung/.test(all);
 let key=sensitive?'review':/nachreich|nachweis.{0,40}(?:vorlegen|benotigt)|fehlende unterlagen|reichen sie|mitwirkung|vorzulegen|ubersenden sie/.test(all)?'proof':
 /weiterbewillig|bewilligungszeitraum endet/.test(all)?(route===14?'s12':route===13?'renew':ext==='Wohngeldstelle'?'rent':'reply'):
 /stromsperre|mietruckstand|energieruckstand|darlehen/.test(all)?'loan':
 /veranderungsmitteilung|anderungsmitteilung/.test(all)&&route===13?'change':
 ({13:'reply',16:'edu',22:'kita',24:'uvg'})[route]||'reply';
 const cue=lines.find(s=>/reichen sie|unterlagen|nachweis|bis zum|frist|weiterbewilligung|aufforderung|ablehnung|mitwirkung/i.test(s))||'';
 return {route,target:target.slice(0,4),person,ref,customer,date,due,ext,key,cue:cue.slice(0,240),todo,sensitive,profile:candidates.length===1?candidates[0].id:''};
}
if(typeof module!=='undefined')module.exports={routes,offices,analyse,norm};