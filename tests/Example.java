import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.File;
import javax.imageio.ImageIO;
public class Example {
 public static void main(String[] args) throws Exception {
   BufferedImage b=new BufferedImage(1450,1560,BufferedImage.TYPE_INT_RGB);
   Graphics2D g=b.createGraphics();
   g.setColor(Color.WHITE);g.fillRect(0,0,1450,1560);
   g.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, RenderingHints.VALUE_TEXT_ANTIALIAS_ON);
   g.setColor(Color.BLACK);
   int y=110;
   for(String s:new String[]{"Landeshauptstadt Wiesbaden","Sozialleistungs- und Jobcenter","Bürgergeld / SGB II","","Frau","Erika Musterfrau","Musterstraße 14","65185 Wiesbaden","","Aktenzeichen: WI-1234/56","Kundennummer: 123456789","","Bitte reichen Sie Unterlagen nach."}){
    g.setFont(new Font("SansSerif",y<=230?Font.BOLD:Font.PLAIN,42)); g.drawString(s,100,y); y+=65;
   }
   g.dispose();ImageIO.write(b,"jpg",new File(args[0]));
 }
}