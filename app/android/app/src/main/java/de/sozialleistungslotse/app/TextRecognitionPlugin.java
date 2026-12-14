package de.sozialleistungslotse.app;

import android.content.ContentResolver;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Matrix;
import android.graphics.Point;
import android.graphics.Rect;
import android.media.ExifInterface;
import android.net.Uri;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.mlkit.vision.common.InputImage;
import com.google.mlkit.vision.text.Text;
import com.google.mlkit.vision.text.TextRecognition;
import com.google.mlkit.vision.text.TextRecognizer;
import com.google.mlkit.vision.text.latin.TextRecognizerOptions;

import java.io.File;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * Texterkennung auf dem Gerät mit Google ML Kit (Modell in der App enthalten, kein Download, kein Netz).
 * JavaScript: Capacitor.Plugins.TextRecognition.recognize({ path }) -> { lines: string[], roh: string[] }
 * path: Dateipfad oder file://- bzw. content://-URI des Fotos (vom Camera-Plugin).
 *
 * Lage (Fototest 03.12.2026): Das Bild wird selbst dekodiert und nach der EXIF-Angabe gerade gedreht, bevor es an ML Kit geht
 * (InputImage.fromBitmap mit Drehung 0). So hängt das Ergebnis nicht davon ab, ob fromFilePath die EXIF-Drehung beachtet.
 * Liefert die Erkennung kaum Text (Blatt quer oder auf dem Kopf fotografiert), liest das Plugin das Bild noch um 90°, 270° und 180°
 * gedreht und nimmt das Ergebnis mit dem meisten Text.
 */
@CapacitorPlugin(name = "TextRecognition")
public class TextRecognitionPlugin extends Plugin {

    /** Längste Seite für die Erkennung (größere Fotos werden beim Dekodieren verkleinert, spart Speicher). */
    private static final int MAX_SEITE = 3000;
    /** Unter so vielen Buchstaben gilt ein Ergebnis als „kaum Text“ (eine Briefseite hat weit über 500). */
    private static final int WENIG_TEXT = 150;
    private static final int[] WEITERE_LAGEN = {90, 270, 180};

    @PluginMethod
    public void recognize(PluginCall call) {
        String path = call.getString("path");
        if (path == null || path.isEmpty()) {
            call.reject("path fehlt");
            return;
        }
        Uri uri = (path.startsWith("file:") || path.startsWith("content:")) ? Uri.parse(path) : Uri.fromFile(new File(path));

        Bitmap bild;
        try {
            bild = ladeGerade(getContext().getContentResolver(), uri);
        } catch (Throwable e) {
            // auch OutOfMemoryError bei sehr großen Fotos: dann der alte Weg direkt aus der Datei
            bild = null;
        }
        TextRecognizer recognizer = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS);
        if (bild == null) {
            // Ersatz: wie bisher direkt aus der Datei
            InputImage image;
            try {
                image = InputImage.fromFilePath(getContext(), uri);
            } catch (Exception e) {
                call.reject("Bild nicht lesbar", e);
                recognizer.close();
                return;
            }
            recognizer.process(image)
                .addOnSuccessListener(text -> { call.resolve(ergebnis(text)); recognizer.close(); })
                .addOnFailureListener(e -> { call.reject("Texterkennung fehlgeschlagen", e); recognizer.close(); });
            return;
        }
        final Bitmap gerade = bild;
        recognizer.process(InputImage.fromBitmap(gerade, 0))
            .addOnSuccessListener(text -> {
                if (buchstaben(text) >= WENIG_TEXT) {
                    call.resolve(ergebnis(text));
                    recognizer.close();
                    return;
                }
                weitereLagen(call, recognizer, gerade, 0, text);
            })
            .addOnFailureListener(e -> {
                call.reject("Texterkennung fehlgeschlagen", e);
                recognizer.close();
            });
    }

    /** Nächste Lage probieren; bestes Ergebnis behalten. */
    private void weitereLagen(PluginCall call, TextRecognizer recognizer, Bitmap bild, int i, Text bisher) {
        if (i >= WEITERE_LAGEN.length) {
            call.resolve(ergebnis(bisher));
            recognizer.close();
            return;
        }
        Bitmap gedreht;
        try {
            gedreht = drehen(bild, WEITERE_LAGEN[i]);
        } catch (Throwable e) {
            call.resolve(ergebnis(bisher));
            recognizer.close();
            return;
        }
        recognizer.process(InputImage.fromBitmap(gedreht, 0))
            .addOnSuccessListener(text -> {
                Text besser = buchstaben(text) > buchstaben(bisher) ? text : bisher;
                if (buchstaben(besser) >= WENIG_TEXT) {
                    call.resolve(ergebnis(besser));
                    recognizer.close();
                    return;
                }
                weitereLagen(call, recognizer, bild, i + 1, besser);
            })
            .addOnFailureListener(e -> weitereLagen(call, recognizer, bild, i + 1, bisher));
    }

    /** Eine erkannte Zeile mit Lage im Bild (x entlang der Schrift, y quer dazu; nach dem Ausgleich der Schräglage). */
    private static final class Stueck {
        final String text; final double x, y, hoehe;
        Stueck(String text, double x, double y, double hoehe) { this.text = text; this.x = x; this.y = y; this.hoehe = Math.max(1, hoehe); }
    }

    /** Vier Eckpunkte einer Zeile (oben links, oben rechts, unten rechts, unten links) oder null. */
    private static Point[] ecken(Text.Line line) {
        Point[] p = line.getCornerPoints();
        if (p == null || p.length < 4) return null;
        for (int i = 0; i < 4; i++) if (p[i] == null) return null;
        return p;
    }

    /**
     * Schräglage des Blatts im Foto (Bogenmaß): Median der Richtung aller langen Zeilen (Breite mindestens das Vierfache der Höhe).
     * Ohne Eckpunkte oder bei mehr als 30° (Lage unklar): 0.
     */
    private static double schraeglage(List<Text.Line> zeilen) {
        List<Double> winkel = new ArrayList<>();
        for (Text.Line line : zeilen) {
            Point[] p = ecken(line);
            if (p == null) continue;
            double breite = Math.hypot(p[1].x - p[0].x, p[1].y - p[0].y), hoehe = Math.hypot(p[3].x - p[0].x, p[3].y - p[0].y);
            if (breite < 4 * Math.max(1, hoehe)) continue;
            winkel.add(Math.atan2(p[1].y - p[0].y, p[1].x - p[0].x));
        }
        if (winkel.isEmpty()) return 0;
        Collections.sort(winkel);
        double w = winkel.get(winkel.size() / 2);
        return Math.abs(w) > Math.toRadians(30) ? 0 : w;
    }

    /**
     * Zeilen nach Lage im Bild (Fototest 03.12.2026): ML Kit liefert den Text in Blöcken (erst alle Bezeichnungen des Infoblocks, viel später
     * die Werte; Tabellenspalten getrennt). Darum werden die Zeilen von oben nach unten geordnet und Stücke auf derselben Höhe
     * (Mitte innerhalb der halben Zeilenhöhe) von links nach rechts zu einer Zeile verbunden: „Datum 01.12.2026“, „Regelsatz 563,00“.
     * Schräg fotografiertes Blatt (Prüfung PR #267, 03.12.2026): Schon bei 2 bis 3° liegt der Betrag am rechten Rand im Bild eine Zeile höher
     * oder tiefer als seine Bezeichnung. Darum wird die Lage vorher um die Schräglage zurückgedreht (aus den Eckpunkten der Zeilen);
     * sonst stünde ein fremder Betrag in der Zeile der Bezeichnung.
     * Zeilen ohne Lage (selten) kommen in der alten Reihenfolge ans Ende. "roh" enthält die Zeilen wie von ML Kit (zum Vergleich).
     */
    private static JSObject ergebnis(Text text) {
        JSArray roh = new JSArray();
        List<Text.Line> zeilen = new ArrayList<>();
        for (Text.TextBlock block : text.getTextBlocks()) {
            for (Text.Line line : block.getLines()) {
                roh.put(line.getText());
                zeilen.add(line);
            }
        }
        double w = schraeglage(zeilen), cos = Math.cos(w), sin = Math.sin(w);
        List<Stueck> stuecke = new ArrayList<>();
        List<String> ohneLage = new ArrayList<>();
        for (Text.Line line : zeilen) {
            Point[] p = ecken(line);
            Rect r = line.getBoundingBox();
            double lx, ly, mx, my, hoehe;
            if (p != null) {
                // links: Mitte der linken Kante; Mitte: Schwerpunkt der vier Ecken; Höhe: Länge der linken Kante
                lx = (p[0].x + p[3].x) / 2.0; ly = (p[0].y + p[3].y) / 2.0;
                mx = (p[0].x + p[1].x + p[2].x + p[3].x) / 4.0; my = (p[0].y + p[1].y + p[2].y + p[3].y) / 4.0;
                hoehe = Math.hypot(p[3].x - p[0].x, p[3].y - p[0].y);
            } else if (r != null) {
                lx = r.left; ly = r.exactCenterY(); mx = r.exactCenterX(); my = r.exactCenterY(); hoehe = r.height();
            } else {
                ohneLage.add(line.getText());
                continue;
            }
            // um -w drehen: x entlang der Schrift, y quer dazu
            stuecke.add(new Stueck(line.getText(), lx * cos + ly * sin, my * cos - mx * sin, hoehe));
        }
        Collections.sort(stuecke, (a, b) -> Double.compare(a.y, b.y));
        List<List<Stueck>> reihen = new ArrayList<>();
        for (Stueck s : stuecke) {
            List<Stueck> letzte = reihen.isEmpty() ? null : reihen.get(reihen.size() - 1);
            boolean dazu = false;
            if (letzte != null) {
                Stueck erstes = letzte.get(0);
                double grenze = Math.min(s.hoehe, erstes.hoehe) / 2;
                dazu = Math.abs(s.y - erstes.y) <= grenze;
            }
            if (dazu) letzte.add(s); else { List<Stueck> neu = new ArrayList<>(); neu.add(s); reihen.add(neu); }
        }
        JSArray lines = new JSArray();
        for (List<Stueck> reihe : reihen) {
            Collections.sort(reihe, (a, b) -> Double.compare(a.x, b.x));
            StringBuilder sb = new StringBuilder();
            for (Stueck s : reihe) { if (sb.length() > 0) sb.append(' '); sb.append(s.text); }
            lines.put(sb.toString());
        }
        for (String t : ohneLage) lines.put(t);
        // Zeilen mit ihren vier Eckpunkten (Opus-Prüfung 13.12.2026): src/app.js (ocrText) ordnet damit über BriefLesen.zeilenNachLage
        // (jede Drehung, Perspektive, quer fotografiert; Generator-Testsatz 97 % statt 85 %). Fehlen Eckpunkte, bleibt es bei "lines".
        // Format wie tools/brief-generator.js: { t, p: [x0, y0, x1, y1, x2, y2, x3, y3] } (oben links, oben rechts, unten rechts, unten links).
        JSArray stueckeJs = new JSArray();
        for (Text.Line line : zeilen) {
            Point[] p = ecken(line);
            if (p == null) continue;
            JSObject s = new JSObject();
            s.put("t", line.getText());
            JSArray pa = new JSArray();
            for (int k = 0; k < 4; k++) { pa.put(p[k].x); pa.put(p[k].y); }
            s.put("p", pa);
            stueckeJs.put(s);
        }
        JSObject result = new JSObject();
        result.put("lines", lines);
        result.put("roh", roh);
        // nur, wenn alle Zeilen Eckpunkte haben (sonst fehlten im Lage-Weg Zeilen; dann "lines")
        if (stueckeJs.length() == zeilen.size() && stueckeJs.length() > 0) result.put("stuecke", stueckeJs);
        return result;
    }

    private static int buchstaben(Text text) {
        if (text == null) return 0;
        int n = 0;
        String s = text.getText();
        for (int i = 0; i < s.length(); i++) if (Character.isLetter(s.charAt(i))) n++;
        return n;
    }

    /** Bild dekodieren (verkleinert auf höchstens MAX_SEITE) und nach EXIF gerade drehen (Spiegelungen kommen bei Kamerafotos nicht vor). */
    private static Bitmap ladeGerade(ContentResolver cr, Uri uri) throws Exception {
        int grad = 0;
        try (InputStream in = cr.openInputStream(uri)) {
            if (in != null) {
                int o = new ExifInterface(in).getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL);
                if (o == ExifInterface.ORIENTATION_ROTATE_90 || o == ExifInterface.ORIENTATION_TRANSPOSE) grad = 90;
                else if (o == ExifInterface.ORIENTATION_ROTATE_180 || o == ExifInterface.ORIENTATION_FLIP_VERTICAL) grad = 180;
                else if (o == ExifInterface.ORIENTATION_ROTATE_270 || o == ExifInterface.ORIENTATION_TRANSVERSE) grad = 270;
            }
        } catch (Exception e) {
            grad = 0;
        }
        BitmapFactory.Options nurGroesse = new BitmapFactory.Options();
        nurGroesse.inJustDecodeBounds = true;
        try (InputStream in = cr.openInputStream(uri)) {
            BitmapFactory.decodeStream(in, null, nurGroesse);
        }
        int teiler = 1;
        while (Math.max(nurGroesse.outWidth, nurGroesse.outHeight) / (teiler * 2) >= MAX_SEITE) teiler *= 2;
        BitmapFactory.Options opt = new BitmapFactory.Options();
        opt.inSampleSize = teiler;
        Bitmap b;
        try (InputStream in = cr.openInputStream(uri)) {
            b = BitmapFactory.decodeStream(in, null, opt);
        }
        if (b == null) return null;
        return grad == 0 ? b : drehen(b, grad);
    }

    private static Bitmap drehen(Bitmap b, int grad) {
        Matrix m = new Matrix();
        m.postRotate(grad);
        return Bitmap.createBitmap(b, 0, 0, b.getWidth(), b.getHeight(), m, true);
    }
}
