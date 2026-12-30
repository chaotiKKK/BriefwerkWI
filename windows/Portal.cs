using Microsoft.Web.WebView2.WinForms;
using Microsoft.Web.WebView2.Core;
using System.Text.Json;
using System.Diagnostics;
sealed partial class Brief{
 async Task Portal(JsonElement p){
    using var f=new Form{Text="Digitaler Briefkasten · stadtverwaltung.wiesbaden.de:8443",Width=1080,Height=820,StartPosition=FormStartPosition.CenterParent};
    var view=new WebView2{Dock=DockStyle.Fill};
    var wrap=new FlowLayoutPanel{AutoSize=true,Padding=new Padding(8),Dock=DockStyle.Top,BackColor=Color.FromArgb(8,69,65)};
    wrap.Controls.Add(new Label{AutoSize=true,MaximumSize=new Size(400,0),ForeColor=Color.White,Text=Str(p,"office")+"\n"+Str(p,"area")});
    var fill=new Button{Text="Übernehmen",AutoSize=true,Height=37,BackColor=Color.White};
    var files=new Button{Text="Anlagen bereitstellen",AutoSize=true,Height=37,BackColor=Color.White};
    var close=new Button{Text="Schließen",AutoSize=true,Height=37,BackColor=Color.White};
    wrap.Controls.AddRange([fill,files,close]);f.Controls.Add(view);f.Controls.Add(wrap);
    var dir=Path.Combine(Path.GetTempPath(),"Briefwerk-"+Guid.NewGuid());List<string> copies=new();
    string helper=TextOf("fill.js")+"\n("+JsonSerializer.Serialize(new{office=Str(p,"office"),area=Str(p,"area"),fields=p.GetProperty("fields")})+")";
    fill.Click+=async(_,_)=>{
      if(view.CoreWebView2==null||view.Source?.AbsoluteUri!=City){MessageBox.Show(f,"Bitte im Digitalen Briefkasten bleiben.");return;}
      try{string message=await view.ExecuteScriptAsync(helper);MessageBox.Show(f,JsonSerializer.Deserialize<string>(message)??"Bitte manuell überprüfen.");}
      catch{MessageBox.Show(f,"Bitte Felder manuell ergänzen.");}
    };
    files.Click+=(_,_)=>{
     try{
      if(!Directory.Exists(dir)){
       if(MessageBox.Show(f,"Ausgewählte Dateien vorübergehend unverschlüsselt in einen eigenen Ordner legen? Wähle dort über die Uploadfunktion der Stadt die passenden Dateien aus. Sie werden beim Schließen aus dem temporären Ordner entfernt.","Anlagen",MessageBoxButtons.YesNo)!=DialogResult.Yes)return;
       Directory.CreateDirectory(dir);
       foreach(var x in p.GetProperty("docs").EnumerateArray()){
         string path=Path.Combine(dir,(copies.Count+1)+"-"+Clean(Str(x,"name")));
         File.WriteAllBytes(path,vault.Read(Str(x,"id")));copies.Add(path);
       }
      }
      Process.Start("explorer.exe","\""+dir+"\"");
      MessageBox.Show(f,"Im Uploadfeld auf „Datei auswählen“ klicken. Den folgenden Ordner findest du im geöffneten Explorer.\n\n"+dir);
     }catch{MessageBox.Show(f,"Anlagen konnten nicht bereitgestellt werden. Nutze den Export.");}
    };
    close.Click+=(_,_)=>f.Close();
    f.Shown+=async(_,_)=>{
      try{
       await view.EnsureCoreWebView2Async(env);
       var w=view.CoreWebView2;w.Settings.AreHostObjectsAllowed=false;w.Settings.IsWebMessageEnabled=false;
       w.Settings.IsPasswordAutosaveEnabled=false;w.Settings.IsGeneralAutofillEnabled=false;
       w.NavigationStarting+=(_,e)=>{e.Cancel=!e.Uri.StartsWith("https://stadtverwaltung.wiesbaden.de:8443/",StringComparison.Ordinal);};
       w.NewWindowRequested+=(_,e)=>e.Handled=true;
       w.Navigate(City);
      }catch{MessageBox.Show(f,"Portal nicht erreichbar. Bitte den Browser verwenden.");}
    };
    f.FormClosing+=(_,e)=>{if(e.CloseReason==CloseReason.UserClosing&&MessageBox.Show(f,"Hast du einen eventuellen Beleg gesichert? Portal schließen?","Abschluss",MessageBoxButtons.YesNo)!=DialogResult.Yes)e.Cancel=true;};
    f.ShowDialog(this);
    try{foreach(string path in copies)File.Delete(path);if(Directory.Exists(dir))Directory.Delete(dir,false);}
    catch{MessageBox.Show(this,"Bitte die temporären Anlagekopien entfernen. Ordner\n"+dir);}
    try{await core.Profile.ClearBrowsingDataAsync(CoreWebView2BrowsingDataKinds.AllSite);}catch{}
    Send("closed","");
 }
}