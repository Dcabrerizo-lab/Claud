package de.sozialleistungslotse.app;

import android.content.ClipData;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.webkit.WebSettings;
import android.webkit.WebView;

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
        super.onCreate(savedInstanceState);
        autofillAbschalten();
        schriftgroesseUebernehmen();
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
