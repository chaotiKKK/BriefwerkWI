package de.briefwerk.wi;
import android.content.*;
import android.content.pm.PackageManager;
import android.os.*;
import android.speech.*;
import android.speech.tts.*;
import java.util.*;

final class Guide implements RecognitionListener {
    private MainActivity host;
    private TextToSpeech tts;
    private SpeechRecognizer mic;
    private boolean ready,repeat,active,closed;
    private String pending="",current="";
    private final Handler handler=new Handler(Looper.getMainLooper());
    Guide(MainActivity a){host=a;}
    void say(String text,boolean again){
        stop(); pending=text;repeat=again;
        if(tts==null){
            tts=new TextToSpeech(host,status->handler.post(()->{
                if(closed)return;
                if(status==TextToSpeech.SUCCESS){
                    tts.setLanguage(Locale.GERMANY);
                    Set<Voice> voices=tts.getVoices();
                    if(voices!=null)for(Voice v:voices)if(v.getLocale().getLanguage().equals("de")&&!v.isNetworkConnectionRequired()&&!v.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)){
                        if(tts.setVoice(v)==TextToSpeech.SUCCESS){ready=true;break;}
                    }
                    tts.setOnUtteranceProgressListener(new UtteranceProgressListener(){
                        public void onStart(String s){}
                        public void onDone(String s){handler.post(()->{if(!closed&&s.equals(current)&&repeat&&host.hasWindowFocus()&&host.portal==null)host.event("again","");});}
                        public void onError(String s){host.event("idle","Die deutsche Stimme ist nicht verfügbar.");}
                    });
                }
                output();
            }));
        }else output();
    }
    void output(){
        if(pending.isEmpty())return;
        if(!ready){host.event("idle","Lokale deutsche Stimme in Android installieren.");return;}
        current=Vault.id();
        if(tts.speak(pending,TextToSpeech.QUEUE_FLUSH,null,current)==TextToSpeech.ERROR)host.event("idle","Vorlesen nicht verfügbar.");
        pending="";
    }
    void listen(){
        stop();
        if(closed||host.portal!=null)return;
        if(Build.VERSION.SDK_INT<31||!SpeechRecognizer.isOnDeviceRecognitionAvailable(host)){
            host.event("idle","Keine lokale Erkennung. Android 12 und deutsches Offline-Sprachpaket erforderlich.");return;
        }
        if(host.checkSelfPermission(android.Manifest.permission.RECORD_AUDIO)!=PackageManager.PERMISSION_GRANTED){
            host.requestPermissions(new String[]{android.Manifest.permission.RECORD_AUDIO},71);return;
        }
        try{
            if(mic==null){mic=SpeechRecognizer.createOnDeviceSpeechRecognizer(host);mic.setRecognitionListener(this);}
            Intent i=new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
                .putExtra(RecognizerIntent.EXTRA_LANGUAGE,"de-DE")
                .putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE,true)
                .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL,RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
            active=true;mic.startListening(i);
            handler.postDelayed(timeout,14000);
        }catch(Exception e){onError(-1);}
    }
    private final Runnable timeout=()->{if(active){stop();host.event("idle","Einmal auf das Mikrofon tippen und erneut sprechen.");}};
    void stop(){
        repeat=false;current="";pending="";handler.removeCallbacks(timeout);
        if(tts!=null)tts.stop();
        if(active&&mic!=null)mic.cancel();active=false;
    }
    void close(){closed=true;stop();if(tts!=null)tts.shutdown();if(mic!=null)mic.destroy();}
    public void onResults(Bundle b){
        if(!active)return;
        active=false;handler.removeCallbacks(timeout);
        ArrayList<String> r=b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
        float[] c=b.getFloatArray(SpeechRecognizer.CONFIDENCE_SCORES);
        if(r==null||r.isEmpty()||c!=null&&c.length>0&&c[0]>=0&&c[0]<.55f)host.event("idle","Nicht sicher verstanden. Bitte wiederholen.");
        else host.event("voice",r.get(0));
    }
    public void onError(int n){if(active){active=false;handler.removeCallbacks(timeout);host.event("idle","Kein Sprachbefehl. Mikrofon und Offline-Sprachpaket prüfen.");}}
    public void onReadyForSpeech(Bundle b){} public void onBeginningOfSpeech(){} public void onRmsChanged(float n){} public void onBufferReceived(byte[] b){} public void onEndOfSpeech(){} public void onPartialResults(Bundle b){} public void onEvent(int n,Bundle b){}
}