'use strict';
let pages=[],photo=null,corners=[],mode='Farbe',pageIndex=0;
function canvas(w,h){let c=document.createElement('canvas');c.width=w;c.height=h;return c}
function imageFrom(src){return new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=no;im.src=src})}
function drawCrop(){
 const c=$('#crop');c.width=photo.width;c.height=photo.height;
 const g=c.getContext('2d');g.drawImage(photo,0,0);
 const pt=corners.map(([x,y])=>[x*c.width,y*c.height]);
 g.beginPath();pt.forEach(([x,y])=>g.lineTo(x,y));g.closePath();
 g.strokeStyle='#08ecad';g.lineWidth=c.width*.006;g.stroke();
 g.rect(0,0,c.width,c.height);g.fillStyle='rgba(0,10,26,.42)';g.fill('evenodd');
 for(let p of pt){g.beginPath();g.arc(...p,c.width*.024,0,2*Math.PI);g.fillStyle='#fff';g.fill();g.stroke()}
}
function cropSetup(){
 const c=$('#crop');let drag=-1;
 function xy(e){let r=c.getBoundingClientRect();return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height].map(n=>Math.max(0,Math.min(1,n)))}
 c.onpointerdown=e=>{let [x,y]=xy(e);let dist=corners.map(p=>Math.hypot(p[0]-x,p[1]-y));drag=dist.indexOf(Math.min(...dist));c.setPointerCapture(e.pointerId)};
 c.onpointermove=e=>{if(drag>=0){corners[drag]=xy(e);drawCrop()}};
 c.onpointerup=c.onpointercancel=()=>{drag=-1};drawCrop();
}
function resetCrop(){corners=[[0,0],[1,0],[1,1],[0,1]]}
function rotatePhoto(){
 let c=canvas(photo.height,photo.width),g=c.getContext('2d');
 g.translate(c.width,0);g.rotate(Math.PI/2);g.drawImage(photo,0,0);photo=c;resetCrop();render()
}
function flatten(im,pts,filter){
 const [a,b,c,d]=pts.map(([x,y])=>[x*(im.width-1),y*(im.height-1)]);
 let q=[a,b,c,d,a,b];
 for(let i=0;i<4;i++){
  let [p,r,s]=q.slice(i,i+3);
  if((r[0]-p[0])*(s[1]-r[1])-(r[1]-p[1])*(s[0]-r[0])<im.width*im.height*.02)throw Error('Ecken prüfen');
 }
 const dist=(x,y)=>Math.hypot(x[0]-y[0],x[1]-y[1]);
 const w=Math.round(Math.max(dist(a,b),dist(c,d))),h=Math.round(Math.max(dist(a,d),dist(b,c)));
 const base=canvas(im.width,im.height),bg=base.getContext('2d');bg.drawImage(im,0,0);
 const src=bg.getImageData(0,0,im.width,im.height).data;
 const out=canvas(w,h),g=out.getContext('2d'),img=g.createImageData(w,h),rgba=img.data;
 const dx=b[0]-c[0],dy=b[1]-c[1],ex=d[0]-c[0],ey=d[1]-c[1],det=dx*ey-ex*dy;
 const mx=a[0]-b[0]+c[0]-d[0],my=a[1]-b[1]+c[1]-d[1],k=(mx*ey-ex*my)/det,l=(dx*my-mx*dy)/det;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let u=x/w,v=y/h,z=1+k*u+l*v;
  let sx=(a[0]*(1-u-v)+b[0]*(1+k)*u+d[0]*(1+l)*v)/z;
  let sy=(a[1]*(1-u-v)+b[1]*(1+k)*u+d[1]*(1+l)*v)/z;
  let x0=Math.max(0,Math.min(im.width-2,Math.floor(sx))),y0=Math.max(0,Math.min(im.height-2,Math.floor(sy)));
  let p=4*(y0*im.width+x0),r=4*(y*w+x);let fx=sx-x0,fy=sy-y0;
  for(let n=0;n<3;n++,p++){
   let t=p+im.width*4;
   rgba[r+n]=((1-fx)*src[p]+fx*src[p+4])*(1-fy)+((1-fx)*src[t]+fx*src[t+4])*fy
  }
  rgba[r+3]=255;
  if(filter!=='Farbe'){
   let grey=rgba[r]*.299+rgba[r+1]*.587+rgba[r+2]*.114;
   rgba[r]=rgba[r+1]=rgba[r+2]=filter==='Kontrast'?(grey-132)*1.8+155:grey
  }
 }
 g.putImageData(img,0,0);
 return {w,h,jpeg:out.toDataURL('image/jpeg',.86)}
}
function makePdf(pages){
 let raw='%PDF-1.4\n',pos=[0];
 function obj(id,body){pos[id]=raw.length;raw+=id+' 0 obj\n'+body+'\nendobj\n'}
 obj(1,'<< /Type /Catalog /Pages 2 0 R >>');
 obj(2,'<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((p,i)=>(3+3*i)+' 0 R').join(' ')+'] >>');
 pages.forEach(({w,h,jpeg},i)=>{
   const n=3+i*3,bytes=atob(jpeg.split(',')[1]),W=w>h?842:595,H=w>h?595:842,s=Math.min(W/w,H/h);
   let draw=`q ${w*s} 0 0 ${h*s} ${(W-w*s)/2} ${(H-h*s)/2} cm /I Do Q`;
   obj(n,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /I ${n+1} 0 R >> >> /Contents ${n+2} 0 R >>`);
   obj(n+1,`<< /Type /XObject /Subtype /Image /ColorSpace /DeviceRGB /BitsPerComponent 8 /Width ${w} /Height ${h} /Filter /DCTDecode /Length ${bytes.length} >>\nstream\n${bytes}\nendstream`);
   obj(n+2,`<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`)
 });
 const start=raw.length;
 raw+='xref\n0 '+pos.length+'\n0000000000 65535 f \n'+pos.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('');
 return btoa(raw+`trailer\n<< /Size ${pos.length} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`)
}
async function recognisePage(id,index,identity=false,provided=null,guard=-1){
 const [core,script,lang,image]=await Promise.all([fetch('core.js').then(r=>r.text()),fetch('ocr.js').then(r=>r.text()),fetch('deu.traineddata').then(r=>r.arrayBuffer()),provided||fetch('view/'+id+'/'+index).then(r=>{if(!r.ok)throw Error('Vorschau');return r.arrayBuffer()})]);
 if(provided&&guard!==session)throw Error('Aufnahme beendet');
 const url=URL.createObjectURL(new Blob([core,'\n',script],{type:'text/javascript'}));
 const w=new Worker(url);if(provided)worker=w;
 try{return await new Promise((ok,no)=>{
  const timer=setTimeout(()=>no(Error('Zeitüberschreitung')),85000);
  w.onmessage=e=>{clearTimeout(timer);e.data.error?no(Error(e.data.error)):ok(e.data)};
  w.onerror=e=>{clearTimeout(timer);no(e)};
  w.postMessage({image,lang,identity},[image,lang])
 })}finally{if(provided&&worker===w)worker=null;w.terminate();URL.revokeObjectURL(url)}
}
async function readDoc(doc,force=false,all=false){
 if(!viewable(doc))return;
 let n=all?Math.min(doc.pages,12):Math.min(doc.pages,3);
 if(!force&&doc.read>=n)return;
 let texts=[],confidence=[];
 try{
  for(let i=0;i<n;i++){
   if(!force&&!i&&doc.text.trim().length>90&&!doc.read){texts.push(doc.text);continue}
   busy('Text erkennen · Seite '+(i+1)+' von '+n);
   const v=await recognisePage(doc.id,i);texts.push(v.text);confidence.push(v.confidence)
  }
  if(texts.join('').trim()){doc.text=texts.join('\n\n').slice(0,45000);doc.read=n;doc.conf=confidence.length?Math.min(...confidence):null}
  else notice('Kein lesbarer Text. Bitte Aufnahme prüfen oder Text eingeben.')
 }catch(err){if(!doc.text)doc.text=texts.join('\n\n');notice('Erkennung unvollständig. Bitte Text ergänzen.')}
 finally{busy('');persist()}
}
if(typeof module!=='undefined')module.exports={makePdf};