const fs=require('fs'),p='../app/src/main/assets/';
const read=require(p+'ocr.js');
read(require(p+'core.js'),fs.readFileSync(__dirname+'/'+p+'deu.traineddata'),fs.readFileSync(process.argv[2])).then(x=>{console.log(x); if(!/Musterfrau/.test(x.text) || !/Jobcenter/.test(x.text)) process.exitCode=1;fs.writeFileSync(process.argv[2]+'.txt',x.text)})