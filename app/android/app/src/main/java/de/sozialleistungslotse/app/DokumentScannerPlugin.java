package de.sozialleistungslotse.app;

import android.app.Activity;
import android.net.Uri;

import androidx.activity.result.ActivityResult;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.IntentSenderRequest;
import androidx.activity.result.contract.ActivityResultContracts;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.common.ConnectionResult;
import com.google.android.gms.common.GoogleApiAvailability;
import com.google.mlkit.vision.documentscanner.GmsDocumentScanner;
import com.google.mlkit.vision.documentscanner.GmsDocumentScannerOptions;
import com.google.mlkit.vision.documentscanner.GmsDocumentScanning;
import com.google.mlkit.vision.documentscanner.GmsDocumentScanningResult;

/**
 * Dokument-Scanner vor der Texterkennung (Google ML Kit Document Scanner, docs/DOKUMENT-SCANNER.md).
 * JavaScript: Capacitor.Plugins.DokumentScanner.scannen({ seiten }) -> { seiten: string[] } (file://-Adressen der Seiten als JPEG,
 * in der Reihenfolge des Scans). Danach liest src/app.js jede Seite mit TextRecognition und löscht die Dateien.
 *
 * Wichtig (Quelle: developers.google.com/ml-kit/vision/doc-scanner/android, abgerufen 07.12.2026): Oberfläche, Modelle und Logik des Scanners
 * kommen aus den Google Play-Diensten („dynamically downloaded by Google Play services“), nicht aus der App. Die App braucht dafür keine
 * Kamera-Berechtigung, der Scanner läuft als Bildschirm der Play-Dienste. „The entire document scanner flow operates on-device.“
 * Gerät ohne Play-Dienste, Modul noch nicht geladen, zu wenig Speicher (unter 1,7 GB RAM: Fehler UNSUPPORTED) oder sonstiger Fehler beim
 * Start: Ablehnung mit Code NICHT_VERFUEGBAR, dann nimmt src/app.js die bisherige Kamera (wie vor dem Scanner).
 * Abbruch durch den Nutzer: Ablehnung „canceled“ mit Code ABGEBROCHEN (kein Fehlertext in der App).
 *
 * Einstellungen: nur Kamera (kein Import aus der Galerie), nur JPEG (kein PDF), Modus BASE_WITH_FILTER: Blatt erkennen, zuschneiden, gerade
 * rücken, drehen, Filter (Graustufen, automatische Verbesserung). NICHT der Modus FULL: der bietet zusätzlich „document image cleaning“
 * (Flecken, Finger wegradieren) – bei Bescheiden soll nichts aus dem Bild entfernt werden, was Text sein könnte.
 */
@CapacitorPlugin(name = "DokumentScanner")
public class DokumentScannerPlugin extends Plugin {

    /** Höchstzahl Seiten je Durchgang (ein Brief, Bescheid oder Gutachten; die App kann danach weitere Seiten anhängen). */
    private static final int MAX_SEITEN = 20;

    private ActivityResultLauncher<IntentSenderRequest> starter;
    private PluginCall offen;

    /**
     * Aufräumen (Opus-Prüfung 13.12.2026): Der Scanner legt die Seiten im Cache der App ab (Ordner der Play-Dienste-Bibliothek). Beendet sich
     * die App, bevor src/app.js sie gelesen und gelöscht hat (Absturz, Wischen aus dem App-Wechsler), blieben sie dort liegen. Darum werden die
     * Seiten gleich nach dem Scan in einen eigenen Ordner verschoben, und dieser Ordner sowie der Scanner-Ordner werden beim Laden des Plugins
     * (App-Start), vor jedem Scan und nach dem Lesen (aufraeumen) geleert.
     */
    private static final String ORDNER = "solo-scan";
    /** Ablage der ML-Kit-Scanner-Oberfläche im Cache der App (falls vorhanden; nur leeren, nie lesen). */
    private static final String[] SCANNER_ORDNER = { "mlkit_docscan_ui_client" };

    private java.io.File ordner() { return new java.io.File(getContext().getCacheDir(), ORDNER); }

    private static void leeren(java.io.File d) {
        java.io.File[] liste = d.listFiles();
        if (liste == null) return;
        for (java.io.File f : liste) {
            if (f.isDirectory()) leeren(f);
            //noinspection ResultOfMethodCallIgnored
            f.delete();
        }
    }

    private void allesLeeren() {
        try {
            leeren(ordner());
            for (String n : SCANNER_ORDNER) leeren(new java.io.File(getContext().getCacheDir(), n));
        } catch (Throwable ignored) { /* Aufräumen darf nie den Scan verhindern */ }
    }

    @Override
    public void load() {
        // Muss vor dem Start der Activity registriert sein; Capacitor lädt Plugins in MainActivity.onCreate (Bridge-Aufbau).
        starter = getActivity().registerForActivityResult(new ActivityResultContracts.StartIntentSenderForResult(), this::ergebnis);
        allesLeeren(); // Reste eines abgebrochenen Laufs
    }

    /** Nach dem Lesen (src/app.js fotoText): alle Seiten löschen, zusätzlich zum Löschen jeder einzelnen Datei. */
    @PluginMethod
    public void aufraeumen(PluginCall call) {
        allesLeeren();
        call.resolve();
    }

    /** Seite in den eigenen Ordner verschieben (file://) bzw. kopieren (content://) und das Original löschen; Ergebnis: file://-Adresse oder null. */
    private String uebernehmen(Uri u, int nr) {
        java.io.File ziel = new java.io.File(ordner(), "seite-" + System.currentTimeMillis() + "-" + nr + ".jpg");
        try {
            if ("file".equals(u.getScheme()) && u.getPath() != null) {
                java.io.File q = new java.io.File(u.getPath());
                if (q.renameTo(ziel)) return Uri.fromFile(ziel).toString();
            }
            try (java.io.InputStream in = getContext().getContentResolver().openInputStream(u);
                 java.io.OutputStream out = new java.io.FileOutputStream(ziel)) {
                if (in == null) throw new java.io.IOException("Seite nicht lesbar"); // catch unten löscht die angelegte Datei
                byte[] buf = new byte[65536];
                int n;
                while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
            }
            try {
                if ("file".equals(u.getScheme()) && u.getPath() != null) //noinspection ResultOfMethodCallIgnored
                    new java.io.File(u.getPath()).delete();
                else getContext().getContentResolver().delete(u, null, null);
            } catch (Throwable ignored) { /* Original liegt im Scanner-Ordner; der wird beim nächsten Leeren mit entfernt */ }
            return Uri.fromFile(ziel).toString();
        } catch (Throwable e) {
            //noinspection ResultOfMethodCallIgnored
            ziel.delete();
            return null;
        }
    }

    /** Nur für die Fehlersuche (Gerätetest, Fototest): Play-Dienste vorhanden? Lädt nichts nach und startet keinen Scanner. */
    @PluginMethod
    public void pruefen(PluginCall call) {
        JSObject r = new JSObject();
        int status = GoogleApiAvailability.getInstance().isGooglePlayServicesAvailable(getContext());
        r.put("playDienste", status == ConnectionResult.SUCCESS);
        r.put("status", status);
        call.resolve(r);
    }

    @PluginMethod
    public void scannen(PluginCall call) {
        if (offen != null) { call.reject("Scanner läuft schon", "BESETZT"); return; }
        if (starter == null) { call.reject("Scanner nicht verfügbar", "NICHT_VERFUEGBAR"); return; }
        int status = GoogleApiAvailability.getInstance().isGooglePlayServicesAvailable(getContext());
        if (status != ConnectionResult.SUCCESS) { call.reject("Google Play-Dienste fehlen (" + status + ")", "NICHT_VERFUEGBAR"); return; }
        allesLeeren(); // vor jedem Scan: nichts vom vorigen Brief
        int seiten = Math.max(1, Math.min(MAX_SEITEN, call.getInt("seiten", MAX_SEITEN)));
        GmsDocumentScannerOptions opt = new GmsDocumentScannerOptions.Builder()
            .setGalleryImportAllowed(false)
            .setPageLimit(seiten)
            .setResultFormats(GmsDocumentScannerOptions.RESULT_FORMAT_JPEG)
            .setScannerMode(GmsDocumentScannerOptions.SCANNER_MODE_BASE_WITH_FILTER)
            .build();
        GmsDocumentScanner scanner;
        try {
            scanner = GmsDocumentScanning.getClient(opt);
        } catch (Throwable e) {
            call.reject("Scanner nicht verfügbar", "NICHT_VERFUEGBAR");
            return;
        }
        offen = call;
        scanner.getStartScanIntent(getActivity())
            .addOnSuccessListener(sender -> {
                try {
                    starter.launch(new IntentSenderRequest.Builder(sender).build());
                } catch (Throwable e) {
                    fertig(null, "Scanner nicht verfügbar", "NICHT_VERFUEGBAR");
                }
            })
            // z. B. Modul wird noch von den Play-Diensten geladen, Gerät nicht unterstützt (MlKitException UNAVAILABLE/UNSUPPORTED)
            .addOnFailureListener(e -> fertig(null, "Scanner nicht verfügbar: " + e.getMessage(), "NICHT_VERFUEGBAR"));
    }

    private void ergebnis(ActivityResult res) {
        if (offen == null) return;
        if (res.getResultCode() == Activity.RESULT_CANCELED) { allesLeeren(); fertig(null, "canceled", "ABGEBROCHEN"); return; }
        GmsDocumentScanningResult r = res.getResultCode() == Activity.RESULT_OK ? GmsDocumentScanningResult.fromActivityResultIntent(res.getData()) : null;
        if (r == null || r.getPages() == null || r.getPages().isEmpty()) { fertig(null, "Scanner ohne Ergebnis", "NICHT_VERFUEGBAR"); return; }
        JSArray seiten = new JSArray();
        //noinspection ResultOfMethodCallIgnored
        ordner().mkdirs();
        int nr = 0;
        for (GmsDocumentScanningResult.Page p : r.getPages()) {
            Uri u = p.getImageUri();
            if (u == null) continue;
            String eigen = uebernehmen(u, ++nr);
            if (eigen != null) seiten.put(eigen);
        }
        if (seiten.length() == 0) { allesLeeren(); fertig(null, "Seiten nicht übernommen", "FEHLER"); return; }
        JSObject o = new JSObject();
        o.put("seiten", seiten);
        fertig(o, null, null);
    }

    private void fertig(JSObject ok, String fehler, String code) {
        PluginCall c = offen;
        offen = null;
        if (c == null) return;
        if (ok != null) c.resolve(ok); else c.reject(fehler, code);
    }
}
