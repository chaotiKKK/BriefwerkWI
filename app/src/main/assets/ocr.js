// Runs in a private worker. No URL or model is provided by a sender.
async function recognise(Core, language, image, identity=false) {
  const tess = await Core({TesseractProgress(){}});
  tess.FS.writeFile('/deu.traineddata', new Uint8Array(language));
  const engine = new tess.TessBaseAPI();
  if (engine.Init(null, 'deu', 1, null) !== 0) throw Error('Sprachmodell');
  tess.FS.writeFile('/input', new Uint8Array(image));
  if (engine.SetImageFile(1,0) === 1) throw Error('Bildformat');
  engine.SetVariable('user_defined_dpi','240');
  engine.SetVariable('tessedit_pageseg_mode',identity?'11':'3');
  let text=engine.GetUTF8Text(), confidence=engine.MeanTextConf();
  if (identity||text.trim().length<80 || confidence<86 || !/(?:zeichen|behörde|amt|stelle|stadt|kasse|center)/i.test(text)) {
    engine.SetVariable('tessedit_pageseg_mode','6');
    engine.SetImageFile(1,0);
    const alt=engine.GetUTF8Text();
    const score=(s,c)=>c+Math.min(12,s.trim().length/30)+Math.min(12,(s.match(/aktenzeichen|kundennummer|\b\d{5}\b|\b\d{1,2}\.\d{1,2}\.\d{4}|jobcenter|wiesbaden|standesamt/gi)||[]).length*3)-Math.min(20,(s.match(/[|~^{}]/g)||[]).length);
    if(score(alt,engine.MeanTextConf())>score(text,confidence)) {
      text=alt; confidence=engine.MeanTextConf();
    }
  }
  engine.End();
  return {text:text.trim().slice(0,10000), confidence};
}
if(typeof module!=='undefined') module.exports=recognise;
else self.onmessage=async e=>{
  try{ self.postMessage(await recognise(TesseractCore,e.data.lang,e.data.image,e.data.identity)); }
  catch(err){self.postMessage({error:String(err)})}
};