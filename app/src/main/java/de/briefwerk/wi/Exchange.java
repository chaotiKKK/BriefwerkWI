package de.briefwerk.wi;
import android.content.*;
import android.database.*;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.*;
import java.util.concurrent.ConcurrentHashMap;
import org.json.JSONObject;

// No path parsing. Only a short-lived, explicitly selected upload or the current camera output.
public final class Exchange extends ContentProvider {
    static final String ROOT="content://de.briefwerk.wi.files/";
    static final ConcurrentHashMap<String,JSONObject> allowed=new ConcurrentHashMap<>();
    static Uri offer(JSONObject doc){
        Uri u=Uri.parse(ROOT+"upload/"+Vault.id()+"/"+Uri.encode(doc.optString("name")));
        allowed.put(u.toString(),doc); return u;
    }
    static Uri capture(String token){ return Uri.parse(ROOT+"camera/"+token); }
    static File temp(Context c,String token){
        if(!token.matches("[a-f0-9-]{36}")) throw new IllegalArgumentException();
        return new File(c.getCacheDir(),"capture-"+token+".jpg");
    }
    boolean isCamera(Uri u){return u.toString().startsWith(ROOT+"camera/") && u.getPathSegments().size()==2;}
    public boolean onCreate(){return true;}
    public String getType(Uri u){
        JSONObject d=allowed.get(u.toString());
        return d!=null?d.optString("mime"):(isCamera(u)?"image/jpeg":null);
    }
    public Cursor query(Uri u,String[] cols,String sel,String[] args,String sort){
        if(cols==null)cols=new String[]{OpenableColumns.DISPLAY_NAME,OpenableColumns.SIZE};
        MatrixCursor c=new MatrixCursor(cols);
        JSONObject d=allowed.get(u.toString());
        if(d==null&&!isCamera(u))return c;
        MatrixCursor.RowBuilder b=c.newRow();
        for(String col:cols){
            if(col.equals(OpenableColumns.DISPLAY_NAME))b.add(d==null?"Scan.jpg":d.optString("name"));
            else if(col.equals(OpenableColumns.SIZE))b.add(d==null?0L:d.optLong("size"));
            else b.add(null);
        }
        return c;
    }
    public ParcelFileDescriptor openFile(Uri u,String mode)throws FileNotFoundException{
        if(isCamera(u)){
            File f=temp(getContext(),u.getLastPathSegment());
            if(!f.isFile())throw new FileNotFoundException();
            return ParcelFileDescriptor.open(f,ParcelFileDescriptor.parseMode(mode));
        }
        JSONObject d=allowed.get(u.toString());
        if(d==null||!"r".equals(mode))throw new FileNotFoundException();
        try{return Vault.descriptor(getContext(),new Vault(getContext()).read(d.getString("id")));}
        catch(Exception ex){throw new FileNotFoundException();}
    }
    public Uri insert(Uri u,ContentValues v){throw new UnsupportedOperationException();}
    public int delete(Uri u,String s,String[] a){return 0;}
    public int update(Uri u,ContentValues v,String s,String[] a){return 0;}
}