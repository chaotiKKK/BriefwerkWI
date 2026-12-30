using Microsoft.Web.WebView2.Core;
sealed partial class Brief {
 // Local app's output mode uses its own empty data folder. No portal calls or real profiles.
 async Task Demo(){
   var doc=Path.Combine(Environment.CurrentDirectory,"demo");
   Directory.CreateDirectory(doc);
   async Task Shot(string id,string step){
      string state=await web.ExecuteScriptAsync("(()=>{try{"+step+";return document.querySelector('main').innerText.slice(0,320)}catch(e){return 'ERROR '+e.toString()}})()");
      File.AppendAllText("selftest.log",id+" "+state+"\n");
      if(state=="null"||state.StartsWith("\"ERROR")||state=="\"\"")throw new Exception(state);
      await Task.Delay(500);
      using var file=File.Create(Path.Combine(doc,id+".png"));await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,file);
   }
   await Shot("start","topPage('home')");
   await Shot("vorlagen","topPage('forms')");
   await Shot("pruefen","fresh(); d.person={first:'Erika',last:'Musterfrau'};d.info=analyse('Landeshauptstadt Wiesbaden\\nSozialleistungs- und Jobcenter\\nBürgergeld\\nBitte reichen Sie die Mietbescheinigung bis zum 18.03.2027 nach.');d.source='muster';state.docs.push({id:'muster',text:'Bitte reichen Sie die Mietbescheinigung bis zum 18.03.2027 nach.',name:'Musterbrief.pdf',size:128771,pages:1,read:1,time:Date.now(),mime:'application/pdf'});d.title='Musterfall';d.ref='WI-MUSTER-123';d.route=d.info.route;d.due=d.info.due;topPage('detect')");
   await Shot("sprache","topPage('access')");
   await Shot("farben","state.theme='nacht';topPage('themes')");
   await Shot("abgleich","state.theme='park';profile={first:'Erika',last:'Musterfrau',street:'Beispielweg',num:'2',city:'Wiesbaden',zip:'65185'};topPage('idscan');proposed={street:'Musterstraße',num:'14'};render()");
   await Shot("kamera","topPage('live');progressLive();statusLive('Dokument größer und gut lesbar ins Bild halten.')");
   await Shot("darlehen","state.theme='park';fresh();begin('loan');d.answers.kind='Strom oder Gas';render()");
   string testpdf=await web.ExecuteScriptAsync("desktopLetter({sender:'Erika Musterfrau',to:'Stadtamt',title:'Muster',ref:'123',body:'Guten Tag, dies ist eine Testseite.'}).slice(0,8)");
   if(!testpdf.Contains("JVBER"))throw new Exception("PDF "+testpdf);
   if(File.Exists("letter.jpg")){
     string id=Guid.NewGuid().ToString();
     vault.Put(id,File.ReadAllBytes("letter.jpg"));
     await web.ExecuteScriptAsync("window.testResult='';recognisePage('"+id+"',0).then(r=>window.testResult=JSON.stringify(analyse(r.text))).catch(e=>window.testResult='error '+e.toString())");
     string probe="";
     for(int i=0;i<80;i++){await Task.Delay(350);probe=await web.ExecuteScriptAsync("window.testResult");if(probe!="\"\"")break;}
     File.AppendAllText("selftest.log","OCR "+probe+"\n");
     if(!probe.Contains("Musterfrau")||!probe.Contains("WI-1234/56"))throw new Exception("Testbild nicht erkannt");
   }
   File.AppendAllText("selftest.log","OK\n");Close();
 }
}