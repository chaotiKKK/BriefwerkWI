// Called only by the native button. Never advances, verifies age, signs or submits.
(function(packet){
  'use strict';
  if(location.origin!=='https://stadtverwaltung.wiesbaden.de:8443' ||
     location.pathname!=='/civ.public/start.html' ||
     new URL(location.href).searchParams.get('cc_key')!=='DigitalerBriefkasten') return 'Keine Übernahme auf dieser Seite.';
  const norm=s=>String(s||'').replace(/\s+/g,' ').replace(/\*$/,'').trim();
  const visible=e=>e && e.getClientRects().length && getComputedStyle(e).visibility!=='hidden';
  const main=document.querySelector('main')||document.querySelector('[role=main]');
  if(!main||!main.innerText.includes('Digitaler Briefkasten'))return 'Bitte warten, bis der Briefkasten geladen ist.';
  const sels=[...main.querySelectorAll('select')].filter(s=>!s.disabled && (visible(s)||visible(s.nextElementSibling)));
  const fire=(e,k)=>e.dispatchEvent(new Event(k,{bubbles:true}));
  function choose(s,label){
    if(!s)return false;
    const matches=[...s.options].filter(o=>!o.disabled && norm(o.text)===norm(label));
    if(matches.length!==1)return false;
    if(s.selectedIndex!==matches[0].index){
      s.selectedIndex=matches[0].index;fire(s,'input');fire(s,'change');
    }
    return true;
  }
  if(main.innerText.includes('Welches Amt wollen Sie kontaktieren')){
    if(!choose(sels[0],packet.office))return 'Das Amt fehlt. Bitte manuell prüfen.';
    setTimeout(()=>{
      if(!main.isConnected || norm(sels[0].selectedOptions[0]?.text)!==norm(packet.office))return;
      let area=[...main.querySelectorAll('select')].find(s=>s!==sels[0]&&visible(s.nextElementSibling)&&s.parentElement.innerText.includes('Bereich aus'));
      if(area)choose(area,packet.area);
    },550);
    return 'Amt und Bereich prüfen. Fehlt der Bereich, erneut übernehmen oder selbst auswählen.';
  }
  let n=0;
  for(const field of main.querySelectorAll('input,textarea')){
    if(!visible(field)||field.readOnly||field.disabled||field.value.trim()||!['text','email','tel','textarea'].includes(field.type))continue;
    const label=norm(field.labels?.[0]?.innerText||field.getAttribute('aria-label'));
    const val=Object.prototype.hasOwnProperty.call(packet.fields,label)?packet.fields[label]:null;
    if(!val||field.maxLength>0&&val.length>field.maxLength)continue;
    field.value=val;fire(field,'input');fire(field,'change');fire(field,'blur');n++;
  }
  return n?n+' Felder ergänzt. Bitte Eingaben und Vorschläge kontrollieren.':'Keine passenden leeren Felder. Bitte selbst ausfüllen und weitergehen.';
})