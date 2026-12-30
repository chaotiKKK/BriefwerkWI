package de.briefwerk.wi;
import android.content.Context;
import android.graphics.*;
import android.graphics.pdf.*;
import android.os.Build;
import org.json.*;
import java.util.*;
import java.io.*;
import java.nio.*;
import java.nio.charset.StandardCharsets;

final class Papers {
    static final String PDF="application/pdf";
    static JSONObject store(Context ctx,Vault vault,String name,byte[] bytes) throws Exception{
        name=name.replaceAll("[/\\\\\\p{Cntrl}]","_").trim();
        if(name.length()>140)name=name.substring(name.length()-140);
        String ext=name.substring(name.lastIndexOf('.')+1).toLowerCase(Locale.ROOT);
        String header=new String(bytes,0,Math.min(5,bytes.length),StandardCharsets.ISO_8859_1);
        String mime;
        int pages=1;
        StringBuilder text=new StringBuilder();
        if(header.equals("%PDF-")){
            mime=PDF;
            if(!ext.equals("pdf"))name+=".pdf";
            try(PdfRenderer renderer=new PdfRenderer(Vault.descriptor(ctx,bytes))){
                pages=renderer.getPageCount(); if(pages==0) throw new IOException();
                if(Build.VERSION.SDK_INT>=35)try(PdfRenderer.Page page=renderer.openPage(0)){
                    for(android.graphics.pdf.content.PdfPageTextContent part:page.getTextContents()){
                        text.append(part.getText()).append('\n');if(text.length()>10000)break;
                    }
                }catch(Exception ignored){}
            }
        }else if(header.startsWith("\u00ff\u00d8\u00ff") || header.startsWith("\u0089PNG")){
            boolean jpg=header.charAt(0)==255;
            mime=jpg?"image/jpeg":"image/png";
            if(jpg?!ext.matches("jpg|jpeg"):!ext.equals("png"))name+=jpg?".jpg":".png";
            BitmapFactory.Options o=new BitmapFactory.Options(); o.inJustDecodeBounds=true;
            BitmapFactory.decodeByteArray(bytes,0,bytes.length,o);
            if(o.outWidth<=0||o.outHeight<=0)throw new IOException();
        }else if(ext.equals("docx")&&header.startsWith("PK")) mime="application/vnd.openxmlformats-officedocument.wordprocessingml.document";
        else if(ext.equals("doc")&&header.startsWith("\u00d0\u00cf\u0011\u00e0"))mime="application/msword";
        else throw new IOException();
        String id=Vault.id();
        vault.put(id,bytes);
        return new JSONObject().put("id",id).put("name",name).put("size",bytes.length).put("mime",mime)
            .put("pages",pages).put("text",text.substring(0,Math.min(10000,text.length()))).put("time",System.currentTimeMillis());
    }
    static byte[] preview(Context ctx,byte[] bytes,int index) throws Exception {
        Bitmap b;
        if(bytes[0]==37){
            try(PdfRenderer renderer=new PdfRenderer(Vault.descriptor(ctx,bytes));PdfRenderer.Page page=renderer.openPage(index)){
                double scale=2200.0/Math.max(page.getWidth(),page.getHeight());
                b=Bitmap.createBitmap(Math.max(1,(int)(page.getWidth()*scale)),Math.max(1,(int)(page.getHeight()*scale)),Bitmap.Config.ARGB_8888);
                b.eraseColor(Color.WHITE);
                page.render(b,null,null,PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY);
            }
        }else{
            b=ImageDecoder.decodeBitmap(ImageDecoder.createSource(ByteBuffer.wrap(bytes)),(decoder,info,source)->{
                decoder.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE);
                android.util.Size s=info.getSize();
                double scale=Math.min(1,2400.0/Math.max(s.getWidth(),s.getHeight()));
                decoder.setTargetSize(Math.max(1,(int)(s.getWidth()*scale)),Math.max(1,(int)(s.getHeight()*scale)));
            });
            if(b.hasAlpha()){
                Bitmap bg=Bitmap.createBitmap(b.getWidth(),b.getHeight(),Bitmap.Config.ARGB_8888);
                Canvas c=new Canvas(bg);c.drawColor(Color.WHITE);c.drawBitmap(b,0,0,null);b.recycle();b=bg;
            }
        }
        ByteArrayOutputStream out=new ByteArrayOutputStream();
        b.compress(Bitmap.CompressFormat.JPEG,93,out);b.recycle();return out.toByteArray();
    }
    // Text PDF with real line wrapping, separate sender, reference and addressee.
    static final class Letter{
        final PdfDocument doc=new PdfDocument();
        final Paint ink=new Paint(Paint.ANTI_ALIAS_FLAG);
        PdfDocument.Page page;
        Canvas canvas;
        int y,number;
        void newPage(){
            if(page!=null)doc.finishPage(page);
            page=doc.startPage(new PdfDocument.PageInfo.Builder(595,842,++number).create());
            canvas=page.getCanvas();
            ink.setColor(0xff13625d);ink.setTypeface(Typeface.DEFAULT_BOLD);ink.setTextSize(10);
            canvas.drawText("KORRESPONDENZ   /   WIESBADEN",54,44,ink);
            canvas.drawLine(54,56,541,56,ink);
            canvas.drawText("Seite "+number,494,809,ink);y=86;
        }
        void line(String text,int size,boolean bold){
            if(text.isEmpty())return;
            for(String part:text.replace("\r","").split("\n",-1)){
                if(part.isEmpty())y+=size+4;
                while(part.length()>0){
                    if(y>775)newPage();
                    ink.setColor(0xff172c30);ink.setTextSize(size);ink.setTypeface(bold?Typeface.DEFAULT_BOLD:Typeface.DEFAULT);
                    int n=ink.breakText(part,true,485,null);
                    if(n<part.length()&&part.lastIndexOf(' ',n)>0)n=part.lastIndexOf(' ',n);
                    n=Math.max(n,1);
                    canvas.drawText(part.substring(0,n),54,y,ink);
                    part=part.substring(n).replaceFirst("^ +","");y+=size+6;
                }
            }
        }
        byte[] create(JSONObject o)throws Exception{
            try{
                newPage();
                line(o.optString("sender"),11,false);y+=14;
                line("Landeshauptstadt Wiesbaden",12,true);
                line(o.optString("to"),12,false);y+=16;
                line(new java.text.SimpleDateFormat("dd.MM.yyyy",Locale.GERMANY).format(new Date()),11,false);
                y+=6;line(o.optString("title"),16,true);line(o.optString("ref"),11,true);y+=16;
                line(o.optString("body"),12,false);
                doc.finishPage(page);
                ByteArrayOutputStream out=new ByteArrayOutputStream();doc.writeTo(out);return out.toByteArray();
            }finally{doc.close();}
        }
    }
}