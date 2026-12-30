package de.briefwerk.wi;
import android.app.*;
import android.content.*;
import android.database.*;
import android.net.Uri;
import android.os.*;
import android.provider.*;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import org.json.*;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.*;
import android.util.Base64;

public final class MainActivity extends Activity {
    static final String LOCAL="https://appassets.androidplatform.net/";
    static final String CITY="https://stadtverwaltung.wiesbaden.de:8443/civ.public/start.html?oe=00.00.WI&mode=cc&cc_key=DigitalerBriefkasten";
    final ExecutorService queue=Executors.newSingleThreadExecutor();
    final Map<String,byte[]> temporary=new ConcurrentHashMap<>();
    Guide guide;
    Vault vault;
    FrameLayout root;
    WebView local;
    Portal portal;
    String capture,exportId,purpose;
    PermissionRequest requested;
    JSONObject cameraAction;
    boolean canShoot(){return checkSelfPermission(android.Manifest.permission.CAMERA)==android.content.pm.PackageManager.PERMISSION_GRANTED;}
    @Override public void onCreate(Bundle b){
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        vault=new Vault(this);guide=new Guide(this);
        if(b!=null){capture=b.getString("capture");exportId=b.getString("export");purpose=b.getString("purpose");}
        File[] cache=getCacheDir().listFiles();
        if(cache!=null)for(File f:cache)if(f.getName().startsWith("read-")||f.getName().startsWith("capture-")&&!f.getName().equals("capture-"+capture+".jpg")) f.delete();
        root=new FrameLayout(this);
        root.setOnApplyWindowInsetsListener((v,i)->{
            v.setPadding(i.getSystemWindowInsetLeft(),i.getSystemWindowInsetTop(),i.getSystemWindowInsetRight(),i.getSystemWindowInsetBottom());
            return i.consumeSystemWindowInsets();
        });
        setContentView(root);
        local=new WebView(this); root.addView(local);
        local.setBackgroundColor(0xfff5f6f2);
        local.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
        WebSettings settings=local.getSettings();
        settings.setAllowFileAccess(false); settings.setAllowContentAccess(false); settings.setJavaScriptEnabled(true);
        settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
        local.setWebViewClient(new WebViewClient(){
            public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){return true;}
            public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest r){
                try{
                    Uri uri=r.getUrl();
                    if(!uri.toString().startsWith(LOCAL))throw new IOException();
                    String f=uri.getPath().substring(1);
                    String type; InputStream stream;
                    if(f.matches("view/[a-f0-9-]{36}/[0-9]{1,6}")){
                        String[] parts=f.split("/");
                        type="image/jpeg";
                        stream=new ByteArrayInputStream(Papers.preview(MainActivity.this,temporary.containsKey(parts[1])?temporary.get(parts[1]):vault.read(parts[1]),Integer.parseInt(parts[2])));
                    }else{
                        if(!f.matches("[a-zA-Z0-9_-]+\\.(js|html|css|txt|traineddata)"))throw new IOException();
                        type=f.endsWith(".js")?"application/javascript":f.endsWith(".css")?"text/css":f.endsWith(".html")?"text/html":f.endsWith(".txt")?"text/plain":"application/octet-stream";
                        stream=getAssets().open(f);
                    }
                    return new WebResourceResponse(type,type.equals("image/jpeg")||type.equals("application/octet-stream")?null:"utf-8",200,"OK",Collections.singletonMap("Cache-Control","no-store"),stream);
                }catch(Exception e){return new WebResourceResponse("text/plain","utf-8",403,"Blocked",null,new ByteArrayInputStream(new byte[0]));}
            }
            public void onPageFinished(WebView w,String url){ready=true;flush();}
        });
        local.setWebChromeClient(new WebChromeClient(){
            public void onPermissionRequest(PermissionRequest r){
                if(portal!=null||!"https://appassets.androidplatform.net".equals(r.getOrigin().toString().replaceAll("/$",""))||
                    !Arrays.asList(r.getResources()).contains(PermissionRequest.RESOURCE_VIDEO_CAPTURE)){r.deny();return;}
                if(canShoot())r.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
                else{requested=r;requestPermissions(new String[]{android.Manifest.permission.CAMERA},72);}
            }
            public void onPermissionRequestCanceled(PermissionRequest r){if(requested==r)requested=null;}
        });
        local.addJavascriptInterface(new Bridge(),"Device");
        local.loadUrl(LOCAL+"index.html");
        if(Build.VERSION.SDK_INT>=33)getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0,this::back);
    }
    boolean ready;
    final List<String> pending=new ArrayList<>();
    void flush(){if(!ready||isDestroyed())return;for(String js:pending)local.evaluateJavascript(js,null);pending.clear();}
    void event(String kind,Object data){
        runOnUiThread(()->{
            pending.add("window.receive("+JSONObject.quote(kind)+","+json(data)+")");
            flush();
        });
    }
    void warn(String msg){event("notice",msg);}
    String asset(String name)throws IOException{return new String(Vault.readLimit(getAssets().open(name)),StandardCharsets.UTF_8);}
    static String json(Object x){return x instanceof String?JSONObject.quote((String)x):String.valueOf(x);}
    public final class Bridge {
        @JavascriptInterface public String load(){
            try{return new String(vault.read("state"),StandardCharsets.UTF_8);}
            catch(FileNotFoundException e){return "{}";}catch(Exception e){return "null";}
        }
        @JavascriptInterface public boolean save(String data){
            try{vault.put("state",data.getBytes(StandardCharsets.UTF_8));return true;}catch(Exception e){return false;}
        }
        @JavascriptInterface public String http(String method,String url,String headersJson,String body){
            HttpURLConnection c=null;
            try{
                URL u=new URL(url);
                c=(HttpURLConnection)u.openConnection();
                c.setRequestMethod(method==null?"GET":method);
                c.setConnectTimeout(20000);c.setReadTimeout(20000);
                try{JSONObject h=new JSONObject(headersJson==null?"{}":headersJson);Iterator<String> it=h.keys();while(it.hasNext()){String k=it.next();c.setRequestProperty(k,h.optString(k));}}catch(Exception ignored){}
                if(body!=null&&!body.isEmpty()&&(method==null||!method.equalsIgnoreCase("GET"))){
                    c.setDoOutput(true);
                    try(OutputStream os=c.getOutputStream()){os.write(body.getBytes(StandardCharsets.UTF_8));}
                }
                int code=c.getResponseCode();
                InputStream is=code>=400?c.getErrorStream():c.getInputStream();
                ByteArrayOutputStream baos=new ByteArrayOutputStream();
                if(is!=null){byte[] buf=new byte[4096];int n;while((n=is.read(buf))!=-1)baos.write(buf,0,n);is.close();}
                return new JSONObject().put("status",code).put("body",baos.toString("UTF-8")).toString();
            }catch(Exception e){
                try{return new JSONObject().put("status",0).put("body","").put("error",e.toString()).toString();}catch(Exception ignored){return "{}";}
            }finally{if(c!=null)c.disconnect();}
        }
        @JavascriptInterface public void request(String action,String json){
            queue.execute(()->{
                try{
                    JSONObject in=new JSONObject(json);
                    switch(action){
                        case "update": Updates.check(MainActivity.this,in.optBoolean("silent"));break;
                        case "letter":
                        case "scan":
                            byte[] bytes=action.equals("letter")?new Papers.Letter().create(in):Base64.decode(in.getString("base64"),Base64.DEFAULT);
                            JSONObject doc=Papers.store(MainActivity.this,vault,in.getString("name"),bytes);
                            event(action,doc);break;
                        case "forget": temporary.remove(in.getString("id"));break;
                        case "delete": new android.util.AtomicFile(vault.file(in.getString("id"))).delete();break;
                        default: runOnUiThread(()->ui(action,in));
                    }
                }catch(Exception e){event("error","Speichern fehlgeschlagen. Prüfe den freien Speicher und die Größe (maximal 25 MiB pro Datei).");}
            });
        }
    }
    void ui(String action,JSONObject in){
        if(isDestroyed())return;
        try{
            switch(action){
                case "speak":guide.say(in.optString("text"),in.optBoolean("again"));break;
                case "listen":guide.listen();break;
                case "silence":guide.stop();break;
                case "open":
                    purpose=in.optString("purpose");
                    Intent pick=new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("*/*").addCategory(Intent.CATEGORY_OPENABLE);
                    pick.putExtra(Intent.EXTRA_MIME_TYPES,new String[]{"image/*",Papers.PDF,"application/msword","application/vnd.openxmlformats-officedocument.wordprocessingml.document"});
                    startActivityForResult(pick,20);break;
                case "camera":
                    if(!canShoot()){cameraAction=in;requestPermissions(new String[]{android.Manifest.permission.CAMERA},73);return;}
                    purpose="identity".equals(in.optString("purpose"))?"identity":"camera";capture=Vault.id();
                    if(!Exchange.temp(this,capture).createNewFile())throw new IOException();
                    Uri u=Exchange.capture(capture);
                    Intent i=new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
                    i.putExtra(MediaStore.EXTRA_OUTPUT,u);i.setClipData(ClipData.newRawUri("Scan",u));
                    i.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION|Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    startActivityForResult(i,21);break;
                case "export":
                    exportId=in.getString("id");
                    startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                        .setType(in.getString("mime")).putExtra(Intent.EXTRA_TITLE,in.getString("name")),22);break;
                case "portal":
                    guide.stop();if(portal==null)portal=new Portal(this,in);
                    break;
                case "browser": browser();break;
                case "quit": finish();break;
            }
        }catch(Exception e){event("error","Funktion nicht verfügbar. Verwende den Dateiimport oder öffne das Portal im Browser.");}
    }
    void browser(){
        try{startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(CITY)));}
        catch(Exception e){Toast.makeText(this,"Kein Browser verfügbar",Toast.LENGTH_LONG).show();}
    }
    @Override protected void onSaveInstanceState(Bundle b){
        super.onSaveInstanceState(b);b.putString("capture",capture);b.putString("export",exportId);b.putString("purpose",purpose);
    }
    @Override protected void onActivityResult(int request,int result,Intent data){
        super.onActivityResult(request,result,data);
        final String token=capture, mode=purpose,id=exportId;
        if(request==21&&token!=null){revokeUriPermission(Exchange.capture(token),3);capture=null;}
        if(result!=RESULT_OK){
            if(request==21&&token!=null)Exchange.temp(this,token).delete();
            event("cancel","");return;
        }
        event("work","Datei wird gelesen …");
        queue.execute(()->{
            try{
                if(request==22){
                    try(OutputStream out=getContentResolver().openOutputStream(data.getData(),"wt")){out.write(vault.read(id));}
                    event("done","Kopie gespeichert");return;
                }
                String name="Dokument";byte[] bytes;
                if(request==21){
                    File temp=Exchange.temp(this,token);
                    try{bytes=Vault.readLimit(new FileInputStream(temp));}finally{temp.delete();}
                    name="Scan.jpg";
                }else{
                    Uri u=data.getData();
                    if(!"content".equals(u.getScheme())||"de.briefwerk.wi.files".equals(u.getAuthority()))throw new IOException();
                    try(Cursor c=getContentResolver().query(u,new String[]{OpenableColumns.DISPLAY_NAME},null,null,null)){
                        if(c!=null&&c.moveToFirst())name=c.getString(0);
                    }
                    bytes=Vault.readLimit(getContentResolver().openInputStream(u));
                }
                if("identity".equals(mode)){
                    String temp=Vault.id();temporary.put(temp,bytes);
                    int n=1;
                    if(bytes.length>4&&bytes[0]=='%')try(android.graphics.pdf.PdfRenderer pdf=new android.graphics.pdf.PdfRenderer(Vault.descriptor(this,bytes))){n=pdf.getPageCount();}catch(Exception ignored){}
                    event("identity",new JSONObject().put("id",temp).put("pages",n));return;
                }
                if("camera".equals(mode)||"photo".equals(mode)){
                    String temp=Vault.id();vault.put(temp,bytes);
                    event("photo",new JSONObject().put("id",temp));return;
                }
                JSONObject doc=Papers.store(this,vault,name,bytes);
                event("receipt".equals(mode)?"receipt":"import",doc);
            }catch(Exception e){event("error",request==22?"Kopie konnte nicht gespeichert werden.":"Die Datei konnte nicht gelesen werden. Unterstützt werden offene PDF, JPG, PNG, DOC und DOCX bis 25 MiB.");}
        });
    }
    void back(){if(portal!=null)portal.askClose();else local.evaluateJavascript("window.goBack && goBack()",null);}
    @Override public void onBackPressed(){back();}
    @Override public void onRequestPermissionsResult(int code,String[] perms,int[] grant){
        super.onRequestPermissionsResult(code,perms,grant);
        if(code==72&&requested!=null){
           if(canShoot()&&portal==null)requested.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});else requested.deny();
           requested=null;
        }
        if(code==73&&cameraAction!=null){
           if(canShoot())ui("camera",cameraAction);else warn("Kamera nicht erlaubt. Du kannst Fotos aus Dateien öffnen.");
           cameraAction=null;
        }
        if(code==71){
            if(grant.length>0&&grant[0]==android.content.pm.PackageManager.PERMISSION_GRANTED)guide.listen();
            else event("idle","Mikrofon nicht freigegeben. Alle Tasten bleiben verfügbar.");
        }
    }
    @Override protected void onPause(){super.onPause();guide.stop();if(local!=null)local.evaluateJavascript("window.persist && persist()",null);}
    @Override protected void onDestroy(){
        temporary.clear();guide.close();if(portal!=null)portal.close();queue.shutdown();
        local.removeJavascriptInterface("Device");local.destroy();super.onDestroy();
    }
}