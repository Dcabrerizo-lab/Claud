package de.sozialleistungslotse.app;

import android.content.ClipData;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.webkit.WebSettings;
import android.webkit.WebView;

import androidx.webkit.ProxyConfig;
import androidx.webkit.ProxyController;
import androidx.webkit.WebViewFeature;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Activity wird wiederhergestellt (Android hatte sie beendet): der Intent ist der alte, die Datei wurde schon angeboten
        if (savedInstanceState != null) alteDateiVergessen(getIntent());
        soloDateiAusIntent(getIntent()); // vor super.onCreate: Capacitor liest die Start-Adresse beim Anlegen der Bridge
        // Eigene Plugins vor super.onCreate registrieren
        registerPlugin(TextRecognitionPlugin.class);
        registerPlugin(PdfAusgabePlugin.class);
        registerPlugin(SoloSchutzPlugin.class); // Bildschirmfoto-Schutz (FLAG_SECURE), gesteuert aus src/app.js
        registerPlugin(SoloSchluesselPlugin.class); // Geräteschlüssel aus dem Android-Keystore für die verschlüsselte Ablage (src/geraet.js)
        webViewNetzSperren(); // vor super.onCreate (vor dem Anlegen der WebView); greift laut Android-Doku nicht sicher sofort, die App-Seiten brauchen kein Netz
        super.onCreate(savedInstanceState);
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
     * ProxyController, WebView ab Version 72), nicht systemweit; native Teile (ML Kit) sind davon nicht betroffen.
     */
    private static void webViewNetzSperren() {
        try {
            if (!WebViewFeature.isFeatureSupported(WebViewFeature.PROXY_OVERRIDE)) return;
            ProxyConfig sperre = new ProxyConfig.Builder()
                .addProxyRule("http://127.0.0.1:9")
                .addBypassRule("localhost")
                .addBypassRule("127.0.0.1")
                .build();
            ProxyController.getInstance().setProxyOverride(sperre, Runnable::run, () -> {});
        } catch (RuntimeException e) {
            // WebView fehlt oder kann die Sperre nicht: App trotzdem starten (Verhalten wie vorher)
        }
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
     * über den vorhandenen Weg mit PIN-Abfrage (src/weitergabe.js nativInit), hier wird nichts gelesen.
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
