function desktopLetter(p){
 const pages=[];let c,g,y;
 function line(t,b=false,s=25){
   if(!t){y+=s;return}
   for(let part of t.split('\n')){
     if(!part.trim()){y+=s;continue}
     while(part){
       if(!g||y>1610){
         if(c)pages.push({w:c.width,h:c.height,jpeg:c.toDataURL('image/jpeg',.91)});
         c=canvas(1240,1754);g=c.getContext('2d');g.fillStyle='white';g.fillRect(0,0,c.width,c.height);
         g.fillStyle='#135550';g.font='bold 20px Segoe UI';g.fillText('KORRESPONDENZ   /   WIESBADEN',115,85);
         g.fillText('Seite '+(pages.length+1),1020,1670);g.fillRect(115,114,1010,2);y=173;
       }
       g.fillStyle='#182a2d';g.font=(b?'bold ':'')+s+'px Segoe UI';
       let n=Math.min(170,part.length);
       while(n>1&&g.measureText(part.slice(0,n)).width>1005)n--;
       if(n<part.length&&part.lastIndexOf(' ',n)>0)n=part.lastIndexOf(' ',n);
       g.fillText(part.slice(0,n),115,y);part=part.slice(n).trimStart();y+=s+11;
     }
   }
 }
 line(p.sender);line('');line(p.to,true);line('');line(new Date().toLocaleDateString('de-DE'));line(p.title,true,32);line(p.ref,true);line('');line(p.body);
 pages.push({w:c.width,h:c.height,jpeg:c.toDataURL('image/jpeg',.91)});return makePdf(pages)
}
if(typeof chrome!=='undefined'&&chrome.webview&&location.origin==='https://briefwerk.invalid'){
 const host=chrome.webview.hostObjects.sync.device;
 window.Device={load:()=>host.Load(),save:s=>host.Save(s),http:(m,u,h,b)=>host.Http(m,u,h,b),request:(action,payload)=>{if(action==='letter'){const p=JSON.parse(payload);payload=JSON.stringify({name:p.name,base64:desktopLetter(p)})}chrome.webview.postMessage({action,payload})}};
 chrome.webview.addEventListener('message',e=>window.receive(e.data.kind,e.data.value));
}