package de.briefwerk.wi;
import android.app.*;
import android.content.*;
import android.graphics.Color;
import android.net.Uri;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import org.json.*;
import java.util.*;

final class Portal {
    final MainActivity host;
    final JSONObject data;
    final LinearLayout panel;
    final WebView web;
    final String helper;
    final TextView label;
    ValueCallback<Uri[]> chooser;
    boolean closed;
    Portal(MainActivity a,JSONObject packet)throws Exception{
        host=a;data=packet;helper=a.asset("fill.js");
        panel=new LinearLayout(a);panel.setOrientation(LinearLayout.VERTICAL);panel.setBackgroundColor(0xff103f40);
        int p=(int)(10*a.getResources().getDisplayMetrics().density);
        label=new TextView(a);label.setTextColor(Color.WHITE);label.setTextSize(14);label.setPadding(p,p,p,0);
        label.setText("Wiesbaden  ·  "+data.getString("office")+"\n"+data.getString("area"));
        panel.addView(label);
        LinearLayout row=new LinearLayout(a);
        row.setOrientation(LinearLayout.HORIZONTAL);panel.addView(row);
        button(row,"Übernehmen",v->fill());
        button(row,"Hinweise",v->help());
        button(row,"Schließen",v->askClose());
        web=new WebView(a);
        panel.addView(web,new LinearLayout.LayoutParams(-1,0,1));
        WebSettings s=web.getSettings();
        s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        web.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web,false);
        web.setWebViewClient(new WebViewClient(){
            public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){
                if(sameOrigin(r.getUrl()))return false;
                if(r.isForMainFrame())toast("Externer Link. Für andere Anmeldedienste den Browser nutzen.");
                return true;
            }
            public void onPageStarted(WebView w,String url,android.graphics.Bitmap icon){
                if(!sameOrigin(Uri.parse(url))){w.stopLoading();toast("Fremde Seite blockiert");}
            }
            public void onReceivedError(WebView w,WebResourceRequest r,WebResourceError e){
                if(r.isForMainFrame())toast("Portal nicht erreichbar. Entwurf bleibt lokal gespeichert.");
            }
        });
        web.setWebChromeClient(new WebChromeClient(){
            public boolean onShowFileChooser(WebView w,ValueCallback<Uri[]> cb,FileChooserParams params){
                if(!trusted()){cb.onReceiveValue(null);return true;}
                choose(cb,params.getMode()==FileChooserParams.MODE_OPEN_MULTIPLE);return true;
            }
        });
        web.setDownloadListener((url,ua,disp,mime,size)->{
            if(!sameOrigin(Uri.parse(url))){toast("Für diesen Download bitte den Browser verwenden.");return;}
            new AlertDialog.Builder(a).setTitle("Portaldatei speichern?").setMessage("Die Datei wird unverschlüsselt in Downloads gespeichert. Danach kannst du sie als Beleg importieren.")
            .setPositiveButton("Speichern",(d,i)->{
                try{
                    DownloadManager.Request r=new DownloadManager.Request(Uri.parse(url));
                    String c=CookieManager.getInstance().getCookie(url);
                    if(c!=null)r.addRequestHeader("Cookie",c);
                    r.setDestinationInExternalPublicDir(android.os.Environment.DIRECTORY_DOWNLOADS,"Beleg-"+System.currentTimeMillis()+(mime!=null&&mime.contains("pdf")?".pdf":".bin"));
                    r.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
                    ((DownloadManager)a.getSystemService(Context.DOWNLOAD_SERVICE)).enqueue(r);
                    toast("Download angefordert. Bitte Inhalt prüfen.");
                }catch(Exception e){toast("Download nicht verfügbar. Bestätigungsnummer bitte notieren.");}
            }).setNegativeButton("Abbrechen",null).show();
        });
        host.root.addView(panel);host.local.setVisibility(View.GONE);
        web.loadUrl(MainActivity.CITY);
    }
    void button(LinearLayout row,String text,View.OnClickListener action){
        Button b=new Button(host);b.setText(text);b.setAllCaps(false);b.setTextSize(12);b.setPadding(1,0,1,0);
        b.setOnClickListener(action);row.addView(b,new LinearLayout.LayoutParams(0,-2,1));
    }
    boolean sameOrigin(Uri u){
        return "https".equals(u.getScheme())&&"stadtverwaltung.wiesbaden.de:8443".equals(u.getEncodedAuthority());
    }
    boolean trusted(){
        if(closed||web.getUrl()==null)return false;
        Uri u=Uri.parse(web.getUrl());
        return sameOrigin(u)&&"/civ.public/start.html".equals(u.getPath())&&"DigitalerBriefkasten".equals(u.getQueryParameter("cc_key"));
    }
    void fill(){
        if(!trusted()){toast("Nur im Digitalen Briefkasten verfügbar.");return;}
        try{
            JSONObject p=new JSONObject().put("office",data.getString("office")).put("area",data.getString("area")).put("fields",data.getJSONObject("fields"));
            web.evaluateJavascript(helper+"\n("+p.toString()+")",v->{
                try{toast(new JSONArray("["+v+"]").getString(0));}catch(Exception e){toast("Bitte manuell eintragen.");}
            });
        }catch(Exception e){toast("Bitte manuell eintragen.");}
    }
    void choose(ValueCallback<Uri[]> cb,boolean multi){
        finishChooser(null);chooser=cb;
        JSONArray docs=data.optJSONArray("docs");int count=docs.length();
        if(count==0){finishChooser(null);toast("Keine Anlage freigegeben.");return;}
        String[] names=new String[count];boolean[] checked=new boolean[count];
        for(int i=0;i<count;i++)names[i]=docs.optJSONObject(i).optString("name");
        AlertDialog.Builder b=new AlertDialog.Builder(host).setTitle("Für das Stadtportal freigeben");
        if(multi)b.setMultiChoiceItems(names,checked,(d,i,on)->checked[i]=on);
        else b.setSingleChoiceItems(names,-1,(d,i)->{Arrays.fill(checked,false);checked[i]=true;});
        b.setPositiveButton("Bereitstellen",(d,i)->{
            ArrayList<Uri> files=new ArrayList<>();
            if(trusted())for(int k=0;k<count;k++)if(checked[k])files.add(Exchange.offer(docs.optJSONObject(k)));
            finishChooser(files.isEmpty()?null:files.toArray(new Uri[0]));
        }).setNegativeButton("Abbrechen",(d,i)->finishChooser(null)).setOnCancelListener(d->finishChooser(null)).show();
    }
    void finishChooser(Uri[] uris){if(chooser!=null){ValueCallback<Uri[]> c=chooser;chooser=null;c.onReceiveValue(uris);}}
    void toast(String msg){Toast.makeText(host,msg,Toast.LENGTH_LONG).show();}
    void help(){
        new AlertDialog.Builder(host).setTitle("Im offiziellen Formular").setMessage("1  Alter selbst bestätigen und weitergehen.\n\n2  Bei der Empfängerauswahl auf Übernehmen tippen. Amt und Bereich kontrollieren.\n\n3  Ohne Nutzerkonto wählen oder eine verfügbare Anmeldung nutzen. Bei den Kontaktfeldern erneut Übernehmen wählen.\n\n4  Anlagen im Uploadfeld einzeln freigeben. Die Stadt kann sie dann bereits erhalten. Nach der Prüfung im Formular selbst absenden und den Beleg sichern.\n\nÜbernehmen füllt nur erkannte Felder. Bei abgelaufener Sitzung erst prüfen, ob schon ein Eingang bestätigt wurde.").setPositiveButton("Verstanden",null).show();
    }
    void askClose(){
        new AlertDialog.Builder(host).setTitle("Portal schließen?").setMessage("Der lokale Entwurf bleibt erhalten. Sichere zuerst den Eingangsbeleg. Der Versandstatus wird nicht automatisch ermittelt.")
            .setNegativeButton("Bleiben",null).setPositiveButton("Schließen",(d,i)->{close();host.event("closed","");}).show();
    }
    void close(){
        closed=true;finishChooser(null);Exchange.allowed.clear();
        web.stopLoading();panel.removeView(web);host.root.removeView(panel);web.destroy();
        CookieManager.getInstance().removeAllCookies(null);WebStorage.getInstance().deleteAllData();
        host.local.setVisibility(View.VISIBLE);host.portal=null;
    }
}