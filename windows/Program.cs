using Microsoft.Web.WebView2.WinForms;
using Microsoft.Web.WebView2.Core;
using System.Security.Cryptography;
using System.Text;
using System.Net.Http;
using System.Text.Json;
using System.Text.RegularExpressions;
using System.Runtime.InteropServices;
using System.Runtime.CompilerServices;
using System.Drawing.Imaging;
using System.Diagnostics;
using Windows.Media.SpeechRecognition;
using Windows.Storage.Streams;
using Windows.Data.Pdf;
using J=System.Text.Json.JsonElement;

static class Program {
 [STAThread] static void Main(string[] args) {
    ApplicationConfiguration.Initialize();
    bool test=args.Contains("--muster");
    using var mutex=new Mutex(true,test?"Local\\BW11-Muster":"Local\\Briefwerk-WI-11",out var first);
    if(!first){MessageBox.Show("Briefwerk ist bereits geöffnet.");return;}
    Application.Run(new Brief(test));
 }
}
[ComVisible(true),ClassInterface(ClassInterfaceType.AutoDual)]
public sealed class Vault {
 private readonly string dir;
 private static readonly byte[] key=Encoding.UTF8.GetBytes("Briefwerk-WI.v1");
 internal Vault(string root){dir=Directory.CreateDirectory(Path.Combine(root,"Archiv")).FullName;}
 string PathOf(string id){
  if(id!="state"&&!Guid.TryParseExact(id,"D",out _))throw new InvalidDataException();
  return Path.Combine(dir,id+".bw");
 }
 internal void Put(string id,byte[] data){
  string path=PathOf(id),temp=path+".writing";
  File.WriteAllBytes(temp,ProtectedData.Protect(data,key,DataProtectionScope.CurrentUser));File.Move(temp,path,true);
 }
 internal byte[] Read(string id)=>ProtectedData.Unprotect(File.ReadAllBytes(PathOf(id)),key,DataProtectionScope.CurrentUser);
 internal void Delete(string id)=>File.Delete(PathOf(id));
 public string Load(){
  try{return File.Exists(PathOf("state"))?Encoding.UTF8.GetString(Read("state")):"{}";}catch{return "null";}
 }
 public bool Save(string value){
  try{Put("state",Encoding.UTF8.GetBytes(value));return true;}catch{return false;}
 }
 public string Http(string method,string url,string headersJson,string body){
  try{
   using var client=new HttpClient();
   var req=new HttpRequestMessage(new HttpMethod(method??"GET"),url);
   if(!string.IsNullOrEmpty(headersJson)){
    using var doc=JsonDocument.Parse(headersJson);
    foreach(var kv in doc.RootElement.EnumerateObject()) req.Headers.TryAddWithoutValidation(kv.Name,kv.Value.ToString());
   }
   if(!string.IsNullOrEmpty(body) && !(method??"GET").Equals("GET",StringComparison.OrdinalIgnoreCase)){
    req.Content=new StringContent(body,Encoding.UTF8,"application/json");
   }
   var resp=client.SendAsync(req).GetAwaiter().GetResult();
   var b=resp.Content.ReadAsStringAsync().GetAwaiter().GetResult();
   return JsonSerializer.Serialize(new{status=(int)resp.StatusCode,body=b});
  }catch(Exception e){return JsonSerializer.Serialize(new{status=0,body="",error=e.ToString()});}
 }
 public string Http(string method,string url,string headersJson,string body){
  try{
   using var client=new HttpClient();
   var req=new HttpRequestMessage(new HttpMethod(method??"GET"),url);
   if(!string.IsNullOrEmpty(headersJson)){
    using var doc=JsonDocument.Parse(headersJson);
    foreach(var kv in doc.RootElement.EnumerateObject()) req.Headers.TryAddWithoutValidation(kv.Name,kv.Value.ToString());
   }
   if(!string.IsNullOrEmpty(body) && !(method??"GET").Equals("GET",StringComparison.OrdinalIgnoreCase)){
    req.Content=new StringContent(body,Encoding.UTF8,"application/json");
   }
   var resp=client.SendAsync(req).GetAwaiter().GetResult();
   var b=resp.Content.ReadAsStringAsync().GetAwaiter().GetResult();
   return JsonSerializer.Serialize(new{status=(int)resp.StatusCode,body=b});
  }catch(Exception e){return JsonSerializer.Serialize(new{status=0,body="",error=e.ToString()});}
 }
}
sealed partial class Brief : Form {
 const string Local="https://briefwerk.invalid/", City="https://stadtverwaltung.wiesbaden.de:8443/civ.public/start.html?oe=00.00.WI&mode=cc&cc_key=DigitalerBriefkasten";
 const int Limit=25*1024*1024;
 readonly string root;
 readonly Vault vault;
 readonly Dictionary<string,byte[]> scratch=new();
 readonly WebView2 web=new(){Dock=DockStyle.Fill};
 readonly bool test;
 CoreWebView2 core=>web.CoreWebView2;
 CoreWebView2Environment env;
 internal static Stream Resource(string path)=>typeof(Brief).Assembly.GetManifestResourceStream("Web/"+path)??throw new FileNotFoundException();
 internal static string TextOf(string path){using var s=new StreamReader(Resource(path));return s.ReadToEnd();}
 static string Str(J j,string p)=>j.TryGetProperty(p,out var x)?x.ToString():"";
 static string Clean(string name){
  var s=string.Concat(Path.GetFileName(name).Select(c=>Path.GetInvalidFileNameChars().Contains(c)?'_':c)).Trim().TrimEnd('.');
  return string.IsNullOrEmpty(s)?"Dokument.pdf":s;
 }
 public Brief(bool demo){
    test=demo;
    root=test?Path.Combine(Path.GetTempPath(),"Briefwerk-Selbsttest-"+Guid.NewGuid()):Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Briefwerk-WI");
    vault=new Vault(root);
    Text="Briefwerk WI    ·    Postassistent für Wiesbaden";
    BackColor=Color.FromArgb(244,246,241);MinimumSize=new Size(500,530);ClientSize=demo?new Size(1340,970):new Size(1150,815);
    StartPosition=FormStartPosition.CenterScreen;
    Controls.Add(web);
    Shown+=async(_,_)=>{try{await Init();}catch(Exception e){Problem(e);}};
    FormClosed+=(_,_)=>{StopSound();};
 }
 void Problem(Exception e){
  if(test){File.WriteAllText("selftest-error.log",e.ToString());Environment.ExitCode=1;Close();}
  else MessageBox.Show(this,"Ansicht konnte nicht gestartet werden. Bitte Microsoft Edge WebView2 und Schreibrechte im Benutzerprofil prüfen.\n"+e.GetType().Name,"Briefwerk");
 }
 async Task Init(){
  env=await CoreWebView2Environment.CreateAsync(null,Path.Combine(root,"WebView"));
  await web.EnsureCoreWebView2Async(env);
  web.AllowExternalDrop=false;
  core.Settings.AreDevToolsEnabled=false;core.Settings.AreDefaultContextMenusEnabled=false;core.Settings.IsPasswordAutosaveEnabled=false;
  core.Settings.IsGeneralAutofillEnabled=false;
  core.NewWindowRequested+=(_,e)=>e.Handled=true;
  core.NavigationStarting+=(_,e)=>e.Cancel=e.Uri!=Local+"index.html";
  core.PermissionRequested+=(_,e)=>{
    e.State=CoreWebView2PermissionState.Deny;
    if(e.PermissionKind==CoreWebView2PermissionKind.Camera&&e.Uri.StartsWith(Local,StringComparison.Ordinal)&&core.Source==Local+"index.html")
       e.State=CoreWebView2PermissionState.Allow;
    e.SavesInProfile=false;
  };
  core.AddWebResourceRequestedFilter("*",CoreWebView2WebResourceContext.All);
  core.WebResourceRequested+=Serve;
  core.WebMessageReceived+=Message;
  core.AddHostObjectToScript("device",vault);
  core.NavigationCompleted+=async(_,e)=>{
    if(!test)return;
    try{if(!e.IsSuccess)throw new IOException(e.WebErrorStatus.ToString());await Demo();}
    catch(Exception ex){Problem(ex);}
  };
  core.Navigate(Local+"index.html");
 }
 async void Serve(object sender,CoreWebView2WebResourceRequestedEventArgs e){
   using var def=e.GetDeferral();
   try{
    if(!e.Request.Uri.StartsWith(Local,StringComparison.Ordinal)){def.Complete();return;}
    var path=new Uri(e.Request.Uri).AbsolutePath.TrimStart('/');
    string mime=Path.GetExtension(path) switch {".js"=>"application/javascript; charset=utf-8",".html"=>"text/html; charset=utf-8",".txt"=>"text/plain; charset=utf-8",".css"=>"text/css; charset=utf-8",_=>"application/octet-stream"};
    Stream data;
    if(path.StartsWith("view/")){
     var q=path.Split('/');var bytes=scratch.TryGetValue(q[1],out var tmp)?tmp:vault.Read(q[1]);mime="image/jpeg";
     data=new MemoryStream(await Preview(bytes,int.Parse(q[2])));
    }else{
     if(!Regex.IsMatch(path,@"^[A-Za-z0-9._-]+$"))throw new IOException();
     using var src=Resource(path);var ms=new MemoryStream();src.CopyTo(ms);ms.Position=0;data=ms;
    }
    e.Response=env.CreateWebResourceResponse(data,200,"OK","Cache-Control: no-store\r\nContent-Type: "+mime);
   }catch{e.Response=env.CreateWebResourceResponse(null,404,"Unavailable","");}
 }
 static bool Pdf(byte[] b)=>b.AsSpan().StartsWith("%PDF-"u8);
 static async Task<InMemoryRandomAccessStream> Memory(byte[] b){
   var s=new InMemoryRandomAccessStream();using(var w=new DataWriter(s)){w.WriteBytes(b);await w.StoreAsync();w.DetachStream();}s.Seek(0);return s;
 }
 static async Task<byte[]> Preview(byte[] b,int index){
    if(Pdf(b)){
      using var stream=await Memory(b);var doc=await PdfDocument.LoadFromStreamAsync(stream);
      using var page=doc.GetPage((uint)index);
      using var output=new InMemoryRandomAccessStream();
      double scale=2220/Math.Max(page.Size.Width,page.Size.Height);
      await page.RenderToStreamAsync(output,new PdfPageRenderOptions{DestinationWidth=(uint)(scale*page.Size.Width),DestinationHeight=(uint)(scale*page.Size.Height)});
      output.Seek(0);b=new byte[checked((int)output.Size)];using var r=new DataReader(output);await r.LoadAsync((uint)b.Length);r.ReadBytes(b);
    }
    using var f=new MemoryStream(b);using var im=Image.FromStream(f);
    if((long)im.Width*im.Height>80000000)throw new IOException();
    if(im.PropertyIdList.Contains(0x112)){
      var orient=im.GetPropertyItem(0x112).Value[0];
      im.RotateFlip(orient switch {6=>RotateFlipType.Rotate90FlipNone,3=>RotateFlipType.Rotate180FlipNone,8=>RotateFlipType.Rotate270FlipNone,_=>RotateFlipType.RotateNoneFlipNone});
    }
    double factor=Math.Min(1,2400.0/Math.Max(im.Width,im.Height));
    using var result=new Bitmap((int)(im.Width*factor),(int)(im.Height*factor));
    using(var g=Graphics.FromImage(result)){
      g.Clear(Color.White);g.InterpolationMode=System.Drawing.Drawing2D.InterpolationMode.HighQualityBicubic;
      g.DrawImage(im,0,0,result.Width,result.Height);
    }
    using var ms=new MemoryStream();result.Save(ms,ImageFormat.Jpeg);return ms.ToArray();
 }
 void Send(string kind,object value){
    if(!IsDisposed&&core!=null)core.PostWebMessageAsJson(JsonSerializer.Serialize(new{kind,value}));
 }
 void Notice(string text)=>Send("notice",text);
 async Task Store(string eventName,string file,byte[] data){
    if(data.Length>Limit||data.Length<4)throw new IOException();
    var id=Guid.NewGuid().ToString();
    var name=Clean(file);string ext=Path.GetExtension(name).ToLowerInvariant();
    string mime="";uint pages=1;
    if(Pdf(data)){
      using var stream=await Memory(data);var pdf=await PdfDocument.LoadFromStreamAsync(stream);pages=pdf.PageCount;mime="application/pdf";name=Path.ChangeExtension(name,".pdf");
    }else if(data[0]==255&&data[1]==216){mime="image/jpeg";name=Path.ChangeExtension(name,".jpg");}
    else if(data[0]==137&&data[1]==80){mime="image/png";name=Path.ChangeExtension(name,".png");}
    else if(ext==".docx"&&data[0]==80&&data[1]==75)mime="application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    else if(ext==".doc"&&data[0]==208&&data[1]==207)mime="application/msword";
    else throw new IOException();
    if(eventName=="photo"&&!mime.StartsWith("image/"))throw new IOException();
    if(eventName=="identity"){scratch[id]=data;Send("identity",new{id,pages});return;}
    vault.Put(id,data);
    Send(eventName,new{id,name,mime,pages,size=data.Length,text="",time=DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()});
 }
 async void Message(object sender,CoreWebView2WebMessageReceivedEventArgs e){
   if(e.Source!=Local+"index.html")return;
   try{
    using var json=JsonDocument.Parse(e.WebMessageAsJson);
    var root=json.RootElement;var a=Str(root,"action");
    using var payload=JsonDocument.Parse(Str(root,"payload"));var p=payload.RootElement;
    // Leave the WebView event before opening a native dialog.
    await Task.Yield();
    switch(a){
     case "camera":case "open":{
       bool photo=a=="camera"||Str(p,"purpose")=="photo";
       using var fd=new OpenFileDialog{Title=photo?"Foto vom Gerät oder Scanner wählen":"Dokument auswählen",Filter=photo?"Fotos|*.jpg;*.jpeg;*.png":"Dokumente|*.pdf;*.jpg;*.jpeg;*.png;*.docx;*.doc"};
       if(fd.ShowDialog(this)!=DialogResult.OK){Send("cancel","");break;}
       if(new FileInfo(fd.FileName).Length>Limit)throw new IOException();
       Send("work","Dokument wird geladen …");
       await Store(Str(p,"purpose")=="identity"?"identity":photo?"photo":Str(p,"purpose")=="receipt"?"receipt":"import",fd.SafeFileName,await File.ReadAllBytesAsync(fd.FileName));break;
     }
     case "scan":case "letter":await Store(a,Str(p,"name"),Convert.FromBase64String(Str(p,"base64")));break;
     case "export":{
       using var sd=new SaveFileDialog{FileName=Clean(Str(p,"name")),OverwritePrompt=true};
       if(sd.ShowDialog(this)==DialogResult.OK){await File.WriteAllBytesAsync(sd.FileName,vault.Read(Str(p,"id")));Notice("Kopie gespeichert.");}break;
     }
     case "forget":scratch.Remove(Str(p,"id"));break;
     case "delete":vault.Delete(Str(p,"id"));break;
     case "update":await UpdateInfo(Str(p,"silent")=="True");break;
     case "speak":await Speak(Str(p,"text"),Str(p,"again")=="True");break;
     case "listen":await Listen(p.GetProperty("commands").EnumerateArray().Select(i=>i.ToString()).ToArray());break;
     case "silence":StopSound();break;
     case "browser":External(City);break;
     case "portal":StopSound();await Portal(p.Clone());break;
     case "quit":Close();break;
    }
   }catch(Exception err){if(test)Problem(err);else Send("error","Aktion fehlgeschlagen. Prüfe Datei, Speicher und Format. Je Datei sind bis zu 25 MiB möglich.");}
 }
 static void External(string fixedUrl){Process.Start(new ProcessStartInfo(fixedUrl){UseShellExecute=true});}
 async Task UpdateInfo(bool silent){
    try{
     using var http=new HttpClient(new HttpClientHandler{AllowAutoRedirect=false}){Timeout=TimeSpan.FromSeconds(10),MaxResponseContentBufferSize=8192};
     using var manifest=JsonDocument.Parse(await http.GetStringAsync("https://raw.githubusercontent.com/chaotiKKK/BriefwerkWI/main/update.json"));
     if(Str(manifest.RootElement,"app")!="de.briefwerk.wi")throw new IOException();
     if(manifest.RootElement.GetProperty("code").GetInt32()>2){
       if(MessageBox.Show(this,"Neue Version verfügbar. Download von GitHub öffnen?","Briefwerk",MessageBoxButtons.YesNo)==DialogResult.Yes)External("https://github.com/chaotiKKK/BriefwerkWI/releases/latest/download/Briefwerk-WI-Windows.zip");
     }else if(!silent)Notice("Du nutzt die aktuelle Version.");
    }catch{if(!silent)Notice("Versionsdatei noch nicht veröffentlicht oder offline.");}
 }
 dynamic speaker;int epoch;SpeechRecognizer listener;
 void StopSound(){epoch++;try{speaker?.Speak("",3);}catch{}try{listener?.Dispose();}catch{}listener=null;}
 async Task Speak(string text,bool again){
    StopSound();int current=epoch;
    try{
      speaker??=Activator.CreateInstance(Type.GetTypeFromProgID("SAPI.SpVoice"));
      dynamic voices=speaker.GetVoices("Language=407","");
      if(voices.Count>0)speaker.Voice=voices.Item(0);
      speaker.Speak(text,1|2|16);
      while(current==epoch&&!speaker.WaitUntilDone(1))await Task.Delay(150);
      if(again&&current==epoch&&ContainsFocus)Send("again","");
    }catch{Send("idle","Bitte eine deutsche Stimme unter Windows installieren.");}
 }
 async Task Listen(string[] commands){
    StopSound();int current=epoch;
    try{
      var recognizer=new SpeechRecognizer(new Windows.Globalization.Language("de-DE"));listener=recognizer;
      recognizer.Constraints.Add(new SpeechRecognitionListConstraint(commands.Where(s=>s.Length>0&&s.Length<70).Distinct().Take(120)));
      if((await recognizer.CompileConstraintsAsync()).Status!=SpeechRecognitionResultStatus.Success)throw new IOException();
      recognizer.Timeouts.InitialSilenceTimeout=TimeSpan.FromSeconds(7);
      var result=await recognizer.RecognizeAsync();
      if(current!=epoch)return;
      if(result.Status!=SpeechRecognitionResultStatus.Success||result.Confidence is SpeechRecognitionConfidence.Low or SpeechRecognitionConfidence.Rejected||!ContainsFocus)throw new IOException();
      Send("voice",result.Text);
    }catch{if(current==epoch)Send("idle","Nichts erkannt. Deutsches Sprachpaket und Mikrofonberechtigung prüfen.");}
    finally{if(current==epoch){listener?.Dispose();listener=null;}}
 }
}