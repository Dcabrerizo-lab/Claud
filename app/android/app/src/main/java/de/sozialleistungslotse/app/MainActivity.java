package de.sozialleistungslotse.app;

import android.content.ClipData;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.util.Log;
import android.view.View;
import android.webkit.WebSettings;
import android.webkit.WebView;

import androidx.webkit.ProxyConfig;
import androidx.webkit.ProxyController;
import androidx.webkit.WebViewFeature;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    /** Höchstens so lange wird die erste Seite zurückgehalten, falls die Bestätigung der Netzsperre ausbleibt. */
    private static final long SPERRE_WARTEN_MS = 3000; // Emulator API 35 (Lauf 47212519658): Bestätigung nach 1094 ms; im Normalfall wird nur bis zur Bestätigung gewartet
    /** Netzsperre bestätigt (gilt für den ganzen App-Prozess, auch nach Neuanlage der Activity). */
    private static volatile boolean netzSperreAktiv = false;
    private final Handler haupt = new Handler(Looper.getMainLooper());
    private final Runnable ersteSeiteLaden = this::ersteSeiteLaden;
    private boolean ersteSeiteWartet = false;
    private long sperreGesetztUm = 0;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Activity wird wiederhergestellt (Android hatte sie beendet): der Intent ist der alte, die Datei wurde schon angeboten
        if (savedInstanceState != null) alteDateiVergessen(getIntent());
        soloDateiAusIntent(getIntent()); // vor super.onCreate: Capacitor liest die Start-Adresse beim Anlegen der Bridge
        // Eigene Plugins vor super.onCreate registrieren
        registerPlugin(TextRecognitionPlugin.class);
        registerPlugin(DokumentScannerPlugin.class); // Dokument-Scanner der Google Play-Dienste vor der Texterkennung (docs/DOKUMENT-SCANNER.md)
        registerPlugin(PdfAusgabePlugin.class);
        registerPlugin(VordruckPlugin.class); // leeren amtlichen Vordruck beim Amt holen, nur feste Adressen aus dem Paket
        registerPlugin(SoloSchutzPlugin.class); // Bildschirmfoto-Schutz (FLAG_SECURE), gesteuert aus src/app.js
        registerPlugin(SoloSchluesselPlugin.class); // Geräteschlüssel aus dem Android-Keystore für die verschlüsselte Ablage (src/geraet.js)
        boolean aufSperreWarten = webViewNetzSperren(); // vor super.onCreate (vor dem Anlegen der WebView)
        super.onCreate(savedInstanceState);
        if (aufSperreWarten) ersteSeiteZurueckhalten(); // erste Seite erst laden, wenn die Sperre bestätigt ist
        autofillAbschalten();
        schriftgroesseUebernehmen();
    }

    /**
     * Netzsperre für die WebView der App (Issue #256): setImportantForAutofill allein reichte nicht, der Netzmitschnitt
     * (Lauf 47176659015) fand weiter content-autofill.googleapis.com im App-Prozess. Chromium fragt den Autofill-Server
     * beim Erkennen von Formularen ab (components/autofill, AutofillCrowdsourcingManager), unabhängig von den Android-
     * Autofill-Einstellungen; eine App-Einstellung dafür gibt es nicht. Darum leitet SoLo allen Netzverkehr der eigenen
     * WebView an einen Proxy auf dem Gerät, den es nicht gibt (127.0.0.1, Port 9): ohne „direct“ als Ausweichweg schlägt
     * jede Verbindung nach außen fehl. Die App-Seiten kommen über https://localhost aus dem Paket (Capacitor fängt sie
     * vor dem Netz ab), localhost ist zudem ausgenommen. Gilt nur für die WebViews dieser App (androidx.webkit
     * ProxyController, möglich: WebView ab Version 72), nicht systemweit; native Teile (ML Kit) sind davon nicht betroffen.
     * Rückgabe true: Sperre gesetzt, aber noch nicht bestätigt; dann wartet die erste Seite (ersteSeiteZurueckhalten).
     */
    private boolean webViewNetzSperren() {
        if (netzSperreAktiv) return false; // schon bestätigt (z. B. Activity nach Drehen neu angelegt)
        try {
            if (!WebViewFeature.isFeatureSupported(WebViewFeature.PROXY_OVERRIDE)) return false;
            ProxyConfig sperre = new ProxyConfig.Builder()
                .addProxyRule("http://127.0.0.1:9")
                .addBypassRule("localhost")
                .addBypassRule("127.0.0.1")
                .build();
            sperreGesetztUm = SystemClock.elapsedRealtime();
            ProxyController.getInstance().setProxyOverride(sperre, Runnable::run, this::netzSperreBestaetigt);
            return true;
        } catch (RuntimeException e) {
            // WebView fehlt oder kann die Sperre nicht: App trotzdem starten (Verhalten wie vorher)
            return false;
        }
    }

    /**
     * Abwarten der Netzsperre. Android-Doku zu ProxyController.setProxyOverride (developer.android.com/reference/androidx/
     * webkit/ProxyController, abgerufen 03.12.2026): „Network connections are not guaranteed to immediately use the new
     * proxy setting; wait for the listener before loading a page. This listener will be called in the provided executor.“
     * Ein Warten mit CountDownLatch vor super.onCreate hilft hier NICHT: Chromium übernimmt die neue Einstellung erst in
     * einer Aufgabe auf dem Haupt-Thread und meldet sie auch dort (android_webview/browser/aw_proxy_controller.cc:
     * ProxyOverrideChanged mit DCHECK_CURRENTLY_ON(BrowserThread::UI); net/proxy_resolution/proxy_config_service_android.cc:
     * SetProxyOverride legt SetNewConfigInMainSequence per PostTaskAndReply auf die „Main Sequence“; in der WebView ist das
     * derselbe Thread wie der Aufrufer, android_webview/browser/network_service/aw_proxy_config_monitor.cc übergibt zweimal
     * SingleThreadTaskRunner::GetCurrentDefault(). Erst danach und nach FlushProxyConfig an den Netzdienst ruft Chromium
     * executor.execute(listener) auf. Chromium-Quelltext main, abgerufen 03.12. und 04.12.2026; die Android-Doku selbst sagt
     * nur „in the provided executor“). Ein blockierter Haupt-Thread würde also immer bis zum Zeitlimit warten, ohne dass die Sperre
     * greift. Darum: Capacitor legt WebView und Bridge wie bisher in super.onCreate an (Plugins müssen vor onStart
     * registriert sein), das gleich gestartete Laden der ersten Seite wird angehalten und erst nach der Bestätigung neu
     * gestartet. Die Bestätigung kommt, sobald der Haupt-Thread frei ist (gemessen nur im Emulator API 35: 548 und 1094 ms
     * ab dem Setzen der Sperre, Lauf 47212519658; echte Handys nicht gemessen). Bleibt sie aus, lädt die Seite etwa
     * SPERRE_WARTEN_MS nach dem Anlegen der WebView trotzdem (App startet wie vorher, dann ohne bestätigte Sperre).
     */
    private void ersteSeiteZurueckhalten() {
        if (netzSperreAktiv || getBridge() == null || getBridge().getWebView() == null) return;
        getBridge().getWebView().stopLoading();
        ersteSeiteWartet = true;
        haupt.postDelayed(ersteSeiteLaden, SPERRE_WARTEN_MS);
    }

    /**
     * Listener von setProxyOverride. Läuft laut Chromium-Quelltext auf dem Haupt-Thread; zugesagt ist das in der
     * Android-Doku nicht. Kommt er doch von einem anderen Thread, wird er auf den Haupt-Thread gelegt: ersteSeiteWartet
     * und die WebView werden nur dort angefasst.
     */
    private void netzSperreBestaetigt() {
        if (Looper.myLooper() != Looper.getMainLooper()) {
            haupt.post(this::netzSperreBestaetigt);
            return;
        }
        netzSperreAktiv = true;
        Log.i("SoLoNetz", "Netzsperre bestaetigt nach " + (SystemClock.elapsedRealtime() - sperreGesetztUm) + " ms");
        ersteSeiteLaden();
    }

    private void ersteSeiteLaden() {
        if (!ersteSeiteWartet) return;
        ersteSeiteWartet = false;
        haupt.removeCallbacks(ersteSeiteLaden);
        if (!netzSperreAktiv) Log.w("SoLoNetz", "Netzsperre nicht bestaetigt, Seite laedt trotzdem");
        if (isDestroyed() || getBridge() == null) return;
        getBridge().reload();
    }

    /**
     * „SoLo sendet nichts“: Der Netzmitschnitt (Issue #256, tools/netz-mitschnitt.sh) fand im App-Prozess eine Abfrage an
     * content-autofill.googleapis.com (Autofill der WebView, ca. 8–10 s nach dem Start). SoLo braucht kein Autofill:
     * WebView und alle Nachfahren sowie die Fensterwurzel werden vom Android-Autofill ausgenommen (API 26+,
     * View#setImportantForAutofill). setSaveFormData(false) schaltet zusätzlich das alte WebView-Formularspeichern ab
     * (bis API 25 wirksam, danach ohne Wirkung). Wirkt nur in SoLo, nicht systemweit.
     */
    @SuppressWarnings("deprecation")
    private void autofillAbschalten() {
        WebView wv = getBridge() == null ? null : getBridge().getWebView();
        if (wv != null) wv.getSettings().setSaveFormData(false);
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        if (wv != null) wv.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
        getWindow().getDecorView().setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        soloDateiAusIntent(intent);
        super.onNewIntent(intent);
    }

    /**
     * SoLo-Datei (.solo) öffnen: Das App-Plugin von Capacitor meldet nur VIEW-Intents an JavaScript (appUrlOpen, getLaunchUrl).
     * Teilen an SoLo (SEND mit einer content://-Datei) wird darum in VIEW mit derselben Adresse umgewandelt; das Leserecht für
     * die Datei bleibt dasselbe. Wird SoLo aus „Zuletzt verwendet“ neu gestartet, liefert Android den alten Intent noch einmal:
     * dann keine alte Datei erneut öffnen (das Leserecht ist meist abgelaufen). Gelesen und geprüft wird nur in JavaScript
     * über den vorhandenen Weg mit Code-Abfrage (src/weitergabe.js nativInit), hier wird nichts gelesen.
     */
    static void soloDateiAusIntent(Intent intent) {
        if (intent == null) return;
        String aktion = intent.getAction();
        if ((intent.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) {
            alteDateiVergessen(intent);
            return;
        }
        if (!Intent.ACTION_SEND.equals(aktion)) return;
        Uri datei = null;
        ClipData clip = intent.getClipData();
        if (clip != null && clip.getItemCount() > 0) datei = clip.getItemAt(0).getUri();
        if (datei == null) datei = streamAusExtra(intent);
        if (datei == null || !"content".equals(datei.getScheme())) return;
        intent.setAction(Intent.ACTION_VIEW);
        intent.setDataAndType(datei, intent.getType());
    }

    /** Alten Öffnen- oder Teilen-Intent zu einem normalen Start machen: keine Adresse, keine Datei. */
    static void alteDateiVergessen(Intent intent) {
        if (intent == null) return;
        String aktion = intent.getAction();
        if (Intent.ACTION_VIEW.equals(aktion) || Intent.ACTION_SEND.equals(aktion)) {
            intent.setAction(Intent.ACTION_MAIN);
            intent.setDataAndType(null, null);
            intent.removeExtra(Intent.EXTRA_STREAM);
            intent.setClipData(null);
        }
    }

    @SuppressWarnings("deprecation")
    private static Uri streamAusExtra(Intent intent) {
        try {
            Object o = intent.getParcelableExtra(Intent.EXTRA_STREAM);
            return o instanceof Uri ? (Uri) o : null;
        } catch (RuntimeException e) {
            return null;
        }
    }

    @Override
    public void onResume() {
        super.onResume();
        schriftgroesseUebernehmen(); // falls die Schriftgröße in den Einstellungen geändert wurde
    }

    /** Schriftgröße aus den Android-Einstellungen (Anzeige → Schriftgröße) auf die App übertragen. */
    private void schriftgroesseUebernehmen() {
        if (getBridge() == null || getBridge().getWebView() == null) return;
        float skala = getResources().getConfiguration().fontScale;
        int zoom = Math.round(Math.max(0.85f, Math.min(2.0f, skala)) * 100);
        WebSettings ws = getBridge().getWebView().getSettings();
        if (ws.getTextZoom() != zoom) ws.setTextZoom(zoom);
    }
}
