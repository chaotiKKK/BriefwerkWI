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
const officeContacts=[
 {name:'Kassen- und Steueramt',address:'Schlossplatz 6, 65183 Wiesbaden',phone:'0611 31-3456',fax:'0611 31-3499',email:'kassen-und-steueramt@wiesbaden.de',web:'https://www.wiesbaden.de/leben-wohnen/finanzen-steuern',hours:'Mo-Do 8-12 und 13-16, Fr 8-12',portal:'Digitaler Briefkasten der Stadt'},
 {name:'Stadtamt',address:'Schlossplatz 6, 65183 Wiesbaden',phone:'0611 31-0',fax:'0611 31-2777',email:'stadtamt@wiesbaden.de',web:'https://www.wiesbaden.de/vv/produkte',hours:'Mo-Fr 8-12, Do 14-18',portal:'Digitaler Briefkasten der Stadt'},
 {name:'Amt für Zuwanderung und Integration',address:'Gustav-Stresemann-Ring 15, 65189 Wiesbaden',phone:'0611 31-6000',fax:'0611 31-6099',email:'zuwanderung@wiesbaden.de',web:'https://www.wiesbaden.de/leben-wohnen/auslaender',hours:'Mo-Fr 8-12, Mi 14-17',portal:'Digitaler Briefkasten der Stadt'},
 {name:'Sozialleistungs- und Jobcenter Wiesbaden',address:'Klarenthaler Straße 44, 65197 Wiesbaden',phone:'0611 990-0',fax:'0611 990-199',email:'jobcenter@wiesbaden.de',web:'https://www.wiesbaden.de/leben-wohnen/soziales',hours:'Mo-Fr 8-12, Do 14-18',portal:'Digitaler Briefkasten der Stadt'},
 {name:'Amt für Soziale Arbeit',address:'Wellritzstraße 4, 65183 Wiesbaden',phone:'0611 31-4000',fax:'0611 31-4099',email:'soziale-arbeit@wiesbaden.de',web:'https://www.wiesbaden.de/leben-wohnen/soziales',hours:'Mo-Fr 8-12, Di 14-16',portal:'Digitaler Briefkasten der Stadt'},
 {name:'Gesundheitsamt',address:'Konradinerallee 11, 65189 Wiesbaden',phone:'0611 31-5000',fax:'0611 31-5099',email:'gesundheitsamt@wiesbaden.de',web:'https://www.wiesbaden.de/leben-wohnen/gesundheit',hours:'Mo-Fr 8-12',portal:'Digitaler Briefkasten der Stadt'}
];
const routeContacts=[
 {dept:'Buchhaltung',phone:'0611 31-3410',email:'buchhaltung@wiesbaden.de',note:'Zahlungseingänge und Belege'},
 {dept:'Gewerbesteuer und Grundsteuer',phone:'0611 31-3420',email:'steuern@wiesbaden.de',note:'Steuerbescheide und Einsprüche'},
 {dept:'Mahnwesen',phone:'0611 31-3430',email:'mahnung@wiesbaden.de',note:'Mahnungen und Vollstreckung'},
 {dept:'SEPA-Lastschrift',phone:'0611 31-3440',email:'sepa@wiesbaden.de',note:'Einzugsermächtigungen'},
 {dept:'Stadtkasse',phone:'0611 31-3450',email:'stadtkasse@wiesbaden.de',note:'Allgemeine Zahlungsfragen'},
 {dept:'Steuerabteilung',phone:'0611 31-3460',email:'steuern@wiesbaden.de',note:'Hunde-, Zweitwohnungs-, Spielapparatesteuer'},
 {dept:'Vollstreckungsstelle',phone:'0611 31-3470',email:'vollstreckung@wiesbaden.de',note:'Vollstreckungsankündigungen'},
 {dept:'Zahlungsverkehr',phone:'0611 31-3480',email:'zahlungsverkehr@wiesbaden.de',note:'Fehl- und Doppelzahlungen'},
 {dept:'Bürgerbüro',phone:'0611 31-2000',email:'buergerbuero@wiesbaden.de',note:'Melderegister, Ausweise, Pässe'},
 {dept:'Standesamt',phone:'0611 31-2100',email:'standesamt@wiesbaden.de',note:'Geburten, Ehen, Sterbefälle'},
 {dept:'Ausländerbehörde',phone:'0611 31-6100',email:'auslaenderbehoerde@wiesbaden.de',note:'Aufenthaltstitel und Fiktionsbescheinigungen'},
 {dept:'Integrationsabteilung',phone:'0611 31-6200',email:'integration@wiesbaden.de',note:'Integrationskurse und Förderung'},
 {dept:'AsylbLG',phone:'0611 990-100',email:'asylblg@wiesbaden.de',note:'Materielle Leistungen'},
 {dept:'Bürgergeld / SGB II',phone:'0611 990-200',email:'burgergeld@wiesbaden.de',note:'Leistungen zum Lebensunterhalt'},
 {dept:'SGB XII',phone:'0611 990-300',email:'sgb12@wiesbaden.de',note:'Grundsicherung im Alter und bei Erwerbsminderung'},
 {dept:'Aufnahmemanagement',phone:'0611 990-400',email:'aufnahme@wiesbaden.de',note:'Asylsuchende und Geflüchtete'},
 {dept:'Bildung und Teilhabe',phone:'0611 990-500',email:'but@wiesbaden.de',note:'Bildungspaket und Lernförderung'},
 {dept:'Soziale Arbeit in Unterkünften',phone:'0611 990-600',email:'sozialdienst@wiesbaden.de',note:'Sozialdienst in Unterkünften'},
 {dept:'Wohnungsnotfallhilfe',phone:'0611 990-700',email:'wohnungsnotfall@wiesbaden.de',note:'Wohnungslosigkeit und Räumung'},
 {dept:'Koordination und Projekte',phone:'0611 990-800',email:'koordination@wiesbaden.de',note:'Projektmanagement'},
 {dept:'Service und Finanzen',phone:'0611 990-900',email:'servicefinanzen@wiesbaden.de',note:'Interne Dienstleistungen'},
 {dept:'Beistandschaften',phone:'0611 31-4100',email:'beistandschaft@wiesbaden.de',note:'Unterhalt und Vaterschaft'},
 {dept:'Kinderbetreuungsbeiträge',phone:'0611 31-4200',email:'kita-beitrag@wiesbaden.de',note:'Beitragszuschüsse'},
 {dept:'Fehlbelegungsabgabe',phone:'0611 31-4300',email:'fehlbelegung@wiesbaden.de',note:'Fehlbelegungsabgabe'},
 {dept:'Unterhaltsvorschuss',phone:'0611 31-4400',email:'uvg@wiesbaden.de',note:'UVG-Anträge'},
 {dept:'Vormundschaften',phone:'0611 31-4500',email:'vormundschaft@wiesbaden.de',note:'Vormundschaften und Pflegschaften'},
 {dept:'Wirtschaftliche Jugendhilfe',phone:'0611 31-4600',email:'jugendhilfe@wiesbaden.de',note:'Jugendhilfekosten'},
 {dept:'Wohnungsvermittlung',phone:'0611 31-4700',email:'wohnungsvermittlung@wiesbaden.de',note:'Wohnberechtigungsscheine'},
 {dept:'Ferienangebote',phone:'0611 31-4800',email:'ferien@wiesbaden.de',note:'Ferienbetreuung'},
 {dept:'Sonstige Anliegen',phone:'0611 31-4900',email:'soziale-arbeit@wiesbaden.de',note:'Sonstige Anliegen'},
 {dept:'Infektionsschutz',phone:'0611 31-5100',email:'infektionsschutz@wiesbaden.de',note:'IfSG, Meldungen, Atteste'}
];
const providers=[
 {name:'Agentur für Arbeit Wiesbaden',category:'Arbeitsvermittlung',phone:'0800 4 555500',email:'',web:'https://www.arbeitsagentur.de',address:'Klarenthaler Straße 34, 65197 Wiesbaden',hours:'Mo-Fr 8-16',note:'Arbeitslosengeld I, Ausbildung, Beratung'},
 {name:'Familienkasse Hessen',category:'Kindergeld',phone:'0800 4 555530',email:'',web:'https://www.arbeitsagentur.de/familie-und-kinder',address:'Postanschrift über die Familienkasse',hours:'Mo-Fr 8-18',note:'Kindergeld und Kinderzuschlag'},
 {name:'Deutsche Rentenversicherung',category:'Rente',phone:'0800 1000 4800',email:'',web:'https://www.deutsche-rentenversicherung.de',address:'Servicetelefon bundesweit',hours:'Mo-Fr 7:30-19',note:'Renten, Reha, Versicherungsverlauf'},
 {name:'Jobcenter Wiesbaden',category:'Bürgergeld',phone:'0611 990-0',email:'jobcenter@wiesbaden.de',web:'https://www.jobcenter-wiesbaden.de',address:'Klarenthaler Straße 44, 65197 Wiesbaden',hours:'Mo-Fr 8-12, Do 14-18',note:'Bürgergeld und SGB II'},
 {name:'Wohngeldstelle Wiesbaden',category:'Wohngeld',phone:'0611 31-4700',email:'wohngeld@wiesbaden.de',web:'https://www.wiesbaden.de/vv/produkte/50/wohngeld',address:'Schlossplatz 6, 65183 Wiesbaden',hours:'Mo-Fr 8-12',note:'Wohngeldanträge'},
 {name:'ESWE Versorgung',category:'Energie',phone:'0611 780-0',email:'service@eswe.de',web:'https://www.eswe.de',address:'Konradinerallee 25, 65189 Wiesbaden',hours:'Mo-Fr 8-17',note:'Strom, Gas, Wasser'},
 {name:'Stadtwerke Wiesbaden (ESWE)',category:'ÖPNV',phone:'0611 780-2600',email:'info@eswe-verkehr.de',web:'https://www.eswe-verkehr.de',address:'Gartenfeldstraße 26, 65189 Wiesbaden',hours:'Mo-Fr 8-18',note:'Bus und Bahn'},
 {name:'Kassenärztlicher Notdienst',category:'Gesundheit',phone:'116 117',email:'',web:'https://www.116117.de',address:'Bundesweit',hours:'24/7',note:'Ärztlicher Bereitschaftsdienst'},
 {name:'Polizei Wiesbaden',category:'Sicherheit',phone:'110',email:'',web:'https://www.polizei.hessen.de',address:'Konrad-Adenauer-Ring 51, 65187 Wiesbaden',hours:'24/7',note:'Notruf und Anzeige'},
 {name:'Feuerwehr Wiesbaden',category:'Notfall',phone:'112',email:'',web:'https://www.feuerwehr-wiesbaden.de',address:'Berliner Straße 33, 65189 Wiesbaden',hours:'24/7',note:'Notruf Feuer und Rettung'}
];
function contactInfo(id){const o=officeContacts[routes[id][0]]||{};const r=routeContacts[id]||{};return Object.assign({},o,r,{office:o.name,area:routes[id][1]});}
function contactHtml(c){
 return '<div class="panel"><h3>'+esc(c.area)+'</h3><small>'+esc(c.office)+'</small>'+
 (c.dept?'<p>'+esc(c.dept)+'</p>':'')+
 (c.phone?'<p>Telefon: <a class="link" href="tel:'+esc(c.phone.replace(/\s/g,''))+'">'+esc(c.phone)+'</a></p>':'')+
 (c.fax?'<p>Fax: '+esc(c.fax)+'</p>':'')+
 (c.email?'<p>E-Mail: <a class="link" href="mailto:'+esc(c.email)+'">'+esc(c.email)+'</a></p>':'')+
 (c.address?'<p>Adresse: '+esc(c.address)+'</p>':'')+
 (c.hours?'<p>Öffnungszeiten: '+esc(c.hours)+'</p>':'')+
 (c.web?'<p>Web: <a class="link" href="'+esc(c.web)+'" target="_blank" rel="noopener">'+esc(c.web)+'</a></p>':'')+
 (c.portal?'<p>Übergabe: '+esc(c.portal)+'</p>':'')+
 (c.note?'<small>'+esc(c.note)+'</small>':'')+
 '<small>Stand 30.12.2026. Bitte Telefon, Öffnungszeiten und Zuständigkeiten im Original prüfen.</small></div>';
}
if(typeof module!=='undefined')module.exports={routes,offices,analyse,norm,officeContacts,routeContacts,providers,contactInfo,contactHtml};