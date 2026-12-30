package de.briefwerk.wi;
import java.net.*;
import android.app.*;
import android.content.*;
import android.net.Uri;
import org.json.*;
import java.nio.charset.StandardCharsets;
final class Updates{
    static final String PROJECT="https://github.com/chaotiKKK/BriefwerkWI";
    static final String MANIFEST="https://raw.githubusercontent.com/chaotiKKK/BriefwerkWI/main/update.json";
    static void check(MainActivity a,boolean quiet){
        HttpURLConnection conn=null;
        try{
            conn=(HttpURLConnection)new URL(MANIFEST).openConnection();
            conn.setInstanceFollowRedirects(false);conn.setConnectTimeout(6000);conn.setReadTimeout(6000);conn.setUseCaches(false);
            if(conn.getResponseCode()!=200||conn.getContentLengthLong()>8192)throw new java.io.IOException();
            JSONObject o=new JSONObject(new String(Vault.readLimit(conn.getInputStream()),StandardCharsets.UTF_8));
            if(!"de.briefwerk.wi".equals(o.getString("app")))throw new java.io.IOException();
            int latest=o.getInt("code");
            if(latest<=a.getPackageManager().getPackageInfo(a.getPackageName(),0).getLongVersionCode()){
                if(!quiet)a.warn("Du nutzt die aktuelle Version.");return;
            }
            a.runOnUiThread(()->{
                if(a.isFinishing()||a.isDestroyed()||a.portal!=null)return;
                new AlertDialog.Builder(a).setTitle("Neue Version verfügbar").setMessage("Die APK von GitHub herunterladen? Android fragt vor der Installation erneut nach. Eine vorhandene Version nicht deinstallieren.")
                .setPositiveButton("Download öffnen",(d,i)->{
                    try{a.startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(PROJECT+"/releases/latest/download/Briefwerk-WI.apk")));}
                    catch(Exception ex){a.warn("Kein Browser verfügbar.");}
                }).setNegativeButton("Später",null).show();
            });
        }catch(Exception e){if(!quiet)a.warn("Die Versionsdatei ist noch nicht verfügbar oder du bist offline.");}
        finally{if(conn!=null)conn.disconnect();}
    }
}