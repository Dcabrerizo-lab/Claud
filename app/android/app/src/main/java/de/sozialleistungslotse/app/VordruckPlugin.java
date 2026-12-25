package de.sozialleistungslotse.app;

import android.util.Base64;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

import javax.net.ssl.HttpsURLConnection;

/**
 * Leeren amtlichen Vordruck beim Amt holen (Entscheidung David 25.12.2026). Nur nach Hinweis und Tippen (src/antragsweg-app.js, Seite „Formulare vom Amt holen“).
 *   Vordruck.hole({ id })      -> { data: base64, von: "netz" | "geraet" }   von "geraet": kein Netz, beim Amt unverändert oder Seite gesperrt/überlastet
 *   Vordruck.behalte({ id })   -> zuletzt geholte Datei auf dem Gerät behalten (ruft die App erst auf, wenn die Fassung erkannt ist)
 *   Vordruck.loeschen()        -> alle behaltenen Dateien löschen („Alles löschen“)
 * JavaScript nennt nur ein Kürzel, nie eine Adresse: Die Adressen stehen fest im App-Paket (public/daten/vordruck-adressen.json, scripts/build-app.js).
 * So kann auch eingeschleuster Code nichts an fremde Server schicken. Die Anfrage enthält keine Angaben der Person und keine Gerätekennung.
 * Cookies setzt und sendet der Abruf nie (AmtOhneCookies). Die Dateinamen auf dem Gerät verraten nicht, um welches Formular es geht.
 * Nur https, keine Weiterleitung (jede wird abgelehnt), höchstens 12 MB, 20 Sekunden je Schritt und 60 Sekunden für den Inhalt; er muss ein PDF sein.
 * Fehler: Code NETZ (nicht erreichbar, auch nichts auf dem Gerät), AMT (Seite antwortet anders als erwartet), ID (unbekanntes Kürzel).
 */
@CapacitorPlugin(name = "Vordruck")
public class VordruckPlugin extends Plugin {
    private static final int MAX = 12 * 1024 * 1024;
    private static final int WARTEN_MS = 20000;
    private static final int GESAMT_MS = 60000;
    private final ExecutorService faden = Executors.newSingleThreadExecutor();
    private JSONObject adressen;

    /** Seite lehnt gerade ab oder ist überlastet: eine behaltene gute Datei darf einspringen. 404 und 410 nicht, dann gibt es wohl einen neuen Vordruck. */
    private static boolean voruebergehend(int code) { return code == 401 || code == 403 || code == 429 || code >= 500; }

    /** Kurzer Fingerabdruck statt Klartext, für Dateinamen und gemerkte Adressen. */
    private static String kurz(String t) {
        try {
            StringBuilder s = new StringBuilder();
            byte[] h = MessageDigest.getInstance("SHA-256").digest(t.getBytes(StandardCharsets.UTF_8));
            for (int i = 0; i < 10; i++) s.append(String.format("%02x", h[i]));
            return s.toString();
        } catch (java.security.NoSuchAlgorithmException e) { throw new IllegalStateException(e); }
    }

    private static class AmtFehler extends IOException {
        AmtFehler(String t) { super(t); }
    }

    private synchronized String adresse(String id) {
        if (id == null || !id.matches("[A-Za-z0-9_#-]{1,24}")) return null;
        try {
            if (adressen == null) {
                try (InputStream in = getContext().getAssets().open("public/daten/vordruck-adressen.json")) {
                    adressen = new JSONObject(new String(lesen(in, 1024 * 1024, Long.MAX_VALUE), StandardCharsets.UTF_8));
                }
            }
            String u = adressen.optString(id, "");
            return u.startsWith("https://") ? u : null;
        } catch (Exception e) {
            return null;
        }
    }

    /** Ordner ohne Sicherung in der Cloud. */
    private File ordner() {
        File o = new File(getContext().getNoBackupFilesDir(), "vordrucke");
        if (!o.isDirectory()) o.mkdirs();
        return o;
    }

    private File datei(String id, String endung) { return new File(ordner(), kurz(id) + endung); }

    private static byte[] lesen(InputStream in, int max, long bis) throws IOException {
        ByteArrayOutputStream aus = new ByteArrayOutputStream();
        byte[] p = new byte[16384];
        int n;
        while ((n = in.read(p)) > 0) {
            if (aus.size() + n > max) throw new AmtFehler("zu gross");
            if (System.currentTimeMillis() > bis) throw new IOException("Zeit");
            aus.write(p, 0, n);
        }
        return aus.toByteArray();
    }

    private static byte[] ausDatei(File f) throws IOException {
        try (InputStream in = new FileInputStream(f)) { return lesen(in, MAX, Long.MAX_VALUE); }
    }

    private static void inDatei(File f, byte[] b) throws IOException {
        try (FileOutputStream o = new FileOutputStream(f)) { o.write(b); }
    }

    /** Fingerabdruck der Adresse und ETag der behaltenen Datei. Andere Adresse nach einem App-Update: alte Datei nicht mehr verwenden. */
    private static String[] merkmal(File f) {
        try { return new String(ausDatei(f), StandardCharsets.UTF_8).split("\n", 2); } catch (IOException e) { return new String[] { "", "" }; }
    }

    private static void antworte(PluginCall call, byte[] b, String von) {
        JSObject r = new JSObject();
        r.put("data", Base64.encodeToString(b, Base64.NO_WRAP));
        r.put("von", von);
        call.resolve(r);
    }

    @PluginMethod
    public void hole(PluginCall call) {
        final String id = call.getString("id");
        final String url = adresse(id);
        if (url == null) { call.reject("Unbekannter Vordruck", "ID"); return; }
        faden.execute(() -> {
            File da = datei(id, ".pdf");
            String[] m = merkmal(datei(id, ".txt"));
            boolean gilt = da.isFile() && m.length == 2 && m[0].equals(kurz(url));
            HttpsURLConnection c = null;
            try {
                AmtOhneCookies.einsetzen(getBridge().getHost());
                c = (HttpsURLConnection) new URL(url).openConnection();
                c.setInstanceFollowRedirects(false);
                c.setConnectTimeout(WARTEN_MS);
                c.setReadTimeout(WARTEN_MS);
                c.setUseCaches(false);
                c.setRequestProperty("User-Agent", "SoLo"); // statt der Voreinstellung, die das Handymodell nennt
                c.setRequestProperty("Accept", "application/pdf");
                if (gilt && !m[1].isEmpty()) c.setRequestProperty("If-None-Match", m[1]);
                long bis = System.currentTimeMillis() + GESAMT_MS;
                int code = c.getResponseCode();
                if (code == HttpURLConnection.HTTP_NOT_MODIFIED && gilt) { antworte(call, ausDatei(da), "geraet"); return; }
                if (gilt && voruebergehend(code)) { antworte(call, ausDatei(da), "geraet"); return; }
                if (code != HttpURLConnection.HTTP_OK) throw new AmtFehler("Antwort " + code);
                byte[] b;
                try (InputStream in = c.getInputStream()) { b = lesen(in, MAX, bis); }
                if (b.length < 1000 || b[0] != '%' || b[1] != 'P' || b[2] != 'D' || b[3] != 'F') throw new AmtFehler("kein PDF");
                String tag = c.getHeaderField("ETag");
                inDatei(datei(id, ".neu"), b);
                inDatei(datei(id, ".neutxt"), (kurz(url) + "\n" + (tag == null ? "" : tag)).getBytes(StandardCharsets.UTF_8));
                antworte(call, b, "netz");
            } catch (AmtFehler e) {
                call.reject("Das Amt liefert den Vordruck nicht: " + e.getMessage(), "AMT");
            } catch (Exception e) {
                try {
                    if (gilt) { antworte(call, ausDatei(da), "geraet"); return; }
                } catch (IOException x) { /* unten melden */ }
                call.reject("Keine Verbindung zum Amt", "NETZ");
            } finally {
                if (c != null) c.disconnect();
            }
        });
    }

    @PluginMethod
    public void behalte(PluginCall call) {
        final String id = call.getString("id");
        if (adresse(id) == null) { call.reject("Unbekannter Vordruck", "ID"); return; }
        faden.execute(() -> {
            File neu = datei(id, ".neu"), neuInfo = datei(id, ".neutxt");
            if (neu.isFile() && neuInfo.isFile()) {
                datei(id, ".txt").delete();
                if (neu.renameTo(datei(id, ".pdf"))) neuInfo.renameTo(datei(id, ".txt"));
            }
            call.resolve();
        });
    }

    @PluginMethod
    public void loeschen(PluginCall call) {
        faden.execute(() -> {
            File[] l = ordner().listFiles();
            if (l != null) for (File f : l) f.delete();
            call.resolve();
        });
    }
}
