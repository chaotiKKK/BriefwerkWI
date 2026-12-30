package de.briefwerk.wi;
import android.content.Context;
import android.security.keystore.*;
import android.util.AtomicFile;
import java.io.*;
import java.security.KeyStore;
import javax.crypto.*;
import javax.crypto.spec.GCMParameterSpec;
import java.nio.charset.StandardCharsets;
import java.util.UUID;

final class Vault {
    final File base;
    private static final String ALIAS="briefwerk.wi.v1";
    Vault(Context context) {base=context.getFilesDir();}
    static String id(){return UUID.randomUUID().toString();}
    File file(String id) {
        if(!id.matches("state|[a-f0-9-]{36}")) throw new IllegalArgumentException();
        return new File(base,id+".bin");
    }
    private static synchronized SecretKey key() throws Exception {
        KeyStore ks=KeyStore.getInstance("AndroidKeyStore");
        ks.load(null);
        if(ks.containsAlias(ALIAS))return (SecretKey)ks.getKey(ALIAS,null);
        KeyGenerator g=KeyGenerator.getInstance("AES","AndroidKeyStore");
        g.init(new KeyGenParameterSpec.Builder(ALIAS,KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setKeySize(256)
            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build());
        return g.generateKey();
    }
    synchronized void put(String id,byte[] data)throws Exception {
        if(data.length>25*1024*1024)throw new IOException("Datei zu groß");
        Cipher c=Cipher.getInstance("AES/GCM/NoPadding");
        c.init(Cipher.ENCRYPT_MODE,key());
        c.updateAAD(id.getBytes(StandardCharsets.UTF_8));
        AtomicFile a=new AtomicFile(file(id));
        FileOutputStream out=a.startWrite();
        try{out.write(c.getIV());out.write(c.doFinal(data));a.finishWrite(out);}
        catch(Exception ex){a.failWrite(out);throw ex;}
    }
    synchronized byte[] read(String id)throws Exception{
        byte[] all=new AtomicFile(file(id)).readFully();
        Cipher c=Cipher.getInstance("AES/GCM/NoPadding");
        c.init(Cipher.DECRYPT_MODE,key(),new GCMParameterSpec(128,all,0,12));
        c.updateAAD(id.getBytes(StandardCharsets.UTF_8));
        return c.doFinal(all,12,all.length-12);
    }
    static byte[] readLimit(InputStream src) throws IOException {
        if(src==null)throw new FileNotFoundException();
        try(InputStream in=src;ByteArrayOutputStream out=new ByteArrayOutputStream()){
            byte[] buf=new byte[32768]; int n;
            while((n=in.read(buf))!=-1) {
                if(out.size()+n>25*1024*1024) throw new IOException("Dateigröße");
                out.write(buf,0,n);
            }
            return out.toByteArray();
        }
    }
    // A renderer or upload needs a seekable descriptor. Unlink the scratch file as soon as it is open.
    static android.os.ParcelFileDescriptor descriptor(Context context,byte[] bytes)throws IOException{
        File f=File.createTempFile("read-", ".tmp",context.getCacheDir());
        try{
            try(FileOutputStream s=new FileOutputStream(f)){s.write(bytes);}
            return android.os.ParcelFileDescriptor.open(f,android.os.ParcelFileDescriptor.MODE_READ_ONLY);
        }finally{f.delete();}
    }
}