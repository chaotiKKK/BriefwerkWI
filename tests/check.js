const vm=require('vm'),fs=require('fs'),assert=require('assert/strict');
const p=__dirname+'/../app/src/main/assets/';
const dom={},log=[];
const context=vm.createContext({console,assert,log,btoa,atob,setTimeout,clearTimeout,window:{scrollTo(){},addEventListener(){}}, Device:{load:()=>'{}',save:()=>true,request:(k,v)=>log.push(k)},document:{documentElement:{dataset:{}},addEventListener(){},querySelector:k=>dom[k]??={dataset:{},style:{}}}});
for(const f of ['logic','templates','art','scan','ui','screens','access','profile-scan','live','cloud','actions'])vm.runInContext(fs.readFileSync(p+f+'.js','utf8'),context,{filename:f+'.js'});
context.letter=fs.readFileSync(process.argv[2]+'.txt','utf8');
vm.runInContext('('+function(){
 assert.equal(addressFromText('PERSONALAUSWEIS\nName / Surname / Nom\nMUSTERFRAU\nVornamen / Given names\nERIKA\nGeburtsdatum\n01.01.2000').last,'MUSTERFRAU');
 assert.equal(addressFromText('ANSCHRIFT / ADDRESS\n65185 WIESBADEN\nMUSTERSTRASSE 48').num,'48');
 assert.equal(addressFromText(letter).first,'Erika');
 let data={},conflict={};assert.equal(mergeReading(data,conflict,{first:'Erika',last:'Musterfrau'}).complete,false);
 assert.equal(mergeReading(data,conflict,{zip:'65185',city:'Wiesbaden',street:'Weg',num:'1'}).complete,true);
 assert.equal(mergeReading(data,conflict,{first:'Fritz',last:'Beispiel'}).wrongPerson,true);assert.equal(data.first,'Erika');
 assert.equal(routes.length,31);assert.equal(offices.length,6);
 assert.equal(Object.keys(templates).length,19);
 assert.equal(analyse('Landeshauptstadt Wiesbaden\nStandesamt\nGeburtsurkunde').route,9);
 assert.equal(analyse('Familienkasse Hessen\nKindergeldnummer: 12345\nJobcenter').route,-1);
 assert.equal(analyse('Wiesbaden SGB XII').route,14);
 assert.equal(analyse('Gesundheitsamt Infektionsschutz').route,30);
 assert.equal(analyse('Amt für Soziale Arbeit Unterhaltsvorschuss').route,24);
 assert.equal(analyse('Jobcenter Mainz Bürgergeld').route,-1);
 assert.equal(analyse('Bitte reichen Sie die Mietbescheinigung bis zum 03.02.2027 nach.').due,'03.02.2027');
 let doc={id:'sample',name:'Beispiel.pdf',text:letter,read:1,pages:1,size:120000,time:Date.now(),mime:'application/pdf'};
 newDoc(doc);fromDoc(doc);
 assert.equal(d.route,13);assert.equal(d.ref,'WI-1234/56');assert.equal(d.customer,'123456789');assert.equal(name(d.person),'Erika Musterfrau');assert.equal(d.key,'proof');
 begin('proof');d.answers.complete='Ja';generate();assert.equal(scr,'edit');assert(!d.attach.length);go('review');transfer();assert(!log.includes('portal'));
 for(const f of Object.values(templates)){
   fresh();begin(f.id);
   for(const z of f.fields){d.answers[z.key]=z.type.includes(';')?z.type.split(';')[0]:z.type==='date'?'2026-01-01':'1'}
   if(d.answers.until)d.answers.until='2025-12-31';
   if(f.id==='extend')d.answers.later='2026-01-03';
   assert.equal(validate(f,d.answers).length,0,f.id);generate();assert.equal(scr,'edit',f.id);
 }
 assert(!compose(templates.loan,{kind:'Haushaltsgerät',cut:'Ja',cutday:'2028-05-01'},d).includes('2028'));
 assert(norm(templates.kg.title).includes('kindergeld'));
 for(const key of ['home','forms','drafts','themes','library','profiles','edit','picker','review','finish','attachments','scanner']) {scr=key;render()}
 console.log('OK: 31 areas, 19 templates, OCR -> name, case and recipient -> review, no upload.');
}.toString()+')()',context);
let page={w:1450,h:1560,jpeg:'data:image/jpeg;base64,'+fs.readFileSync(process.argv[2]).toString('base64')};
fs.writeFileSync(process.argv[2]+'.pdf',Buffer.from(context.makePdf([page,page]),'base64'));