package de.sozialleistungslotse.app;

import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.security.KeyStore;
import java.security.SecureRandom;

import javax.crypto.AEADBadTagException;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/**
 * Geräteschlüssel für die verschlüsselte Ablage aller Angaben (src/geraet.js, Benchmark Sicherheit Dezember 2026).
 * JavaScript: Capacitor.Plugins.SoloSchluessel.holen() → { schluessel: base64 (32 Byte), neu: true|false }.
 *
 * Aufbau: Ein zufälliger Datenschlüssel (256 Bit, SecureRandom) wird mit einem AES-GCM-Schlüssel aus dem Android-Keystore verpackt.
 * Der Keystore-Schlüssel ist nicht exportierbar und verlässt die Sicherheits-Hardware (TEE/StrongBox, je nach Gerät) nie. In den
 * SharedPreferences ("solo_schluessel") steht nur die verpackte Form (IV + Geheimtext). Ohne den Keystore-Schlüssel dieses Geräts ist
 * sie wertlos; allowBackup="false" verhindert zusätzlich Kopien in Sicherungen.
 * Fehlerfälle:
 *  - Keystore gerade nicht erreichbar (selten, z. B. direkt nach dem Start): reject → JavaScript liest und schreibt nichts und versucht
 *    es erneut (src/vorgaenge.js lesefehler). So wird nie ein neuer Schlüssel über einen noch lesbaren alten gelegt.
 *  - Verpackter Schlüssel nachweislich unbrauchbar (Keystore-Schlüssel fehlt oder Prüfsumme falsch, z. B. nach Wiederherstellung auf einem
 *    anderen Gerät): neuer Schlüssel, neu = true. Alte verschlüsselte Werte sind dann ohnehin nicht mehr lesbar.
 */
@CapacitorPlugin(name = "SoloSchluessel")
public class SoloSchluesselPlugin extends Plugin {
    private static final String ALIAS = "solo-geraet-v1";
    private static final String DATEI = "solo_schluessel";
    private static final String FELD = "verpackt";
    private static final int IV_LAENGE = 12;
    private static final Object SPERRE = new Object();

    @PluginMethod
    public void holen(PluginCall call) {
        synchronized (SPERRE) {
            try {
                SharedPreferences sp = getContext().getSharedPreferences(DATEI, Context.MODE_PRIVATE);
                KeyStore ks = KeyStore.getInstance("AndroidKeyStore");
                ks.load(null);
                String verpackt = sp.getString(FELD, null);
                if (verpackt != null && ks.containsAlias(ALIAS)) {
                    byte[] roh;
                    try {
                        roh = auspacken((SecretKey) ks.getKey(ALIAS, null), Base64.decode(verpackt, Base64.NO_WRAP));
                    } catch (AEADBadTagException | IllegalArgumentException e) {
                        roh = null; // verpackte Form passt nicht zum Keystore-Schlüssel: unbrauchbar, neu anlegen
                    }
                    if (roh != null && roh.length == 32) { antworten(call, roh, false); return; }
                }
                // Neu: Keystore-Schlüssel (falls nötig) und zufälliger Datenschlüssel
                if (ks.containsAlias(ALIAS) && verpackt == null) ks.deleteEntry(ALIAS); // Rest ohne Datenschlüssel: sauber neu beginnen
                SecretKey kek = ks.containsAlias(ALIAS) ? (SecretKey) ks.getKey(ALIAS, null) : neuerKeystoreSchluessel();
                byte[] roh = new byte[32];
                new SecureRandom().nextBytes(roh);
                String neu = Base64.encodeToString(einpacken(kek, roh), Base64.NO_WRAP);
                if (!sp.edit().putString(FELD, neu).commit()) { call.reject("Schlüssel nicht gespeichert"); return; }
                antworten(call, roh, true);
            } catch (Exception e) {
                call.reject("Keystore nicht erreichbar");
            }
        }
    }

    private static void antworten(PluginCall call, byte[] roh, boolean neu) {
        JSObject r = new JSObject();
        r.put("schluessel", Base64.encodeToString(roh, Base64.NO_WRAP));
        r.put("neu", neu);
        java.util.Arrays.fill(roh, (byte) 0);
        call.resolve(r);
    }

    private static SecretKey neuerKeystoreSchluessel() throws Exception {
        KeyGenerator kg = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        kg.init(new KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256)
                .build());
        return kg.generateKey();
    }

    private static byte[] einpacken(SecretKey kek, byte[] roh) throws Exception {
        Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
        c.init(Cipher.ENCRYPT_MODE, kek); // IV erzeugt der Keystore selbst (zufällig)
        byte[] iv = c.getIV();
        byte[] ct = c.doFinal(roh);
        if (iv.length != IV_LAENGE) throw new IllegalStateException("IV");
        byte[] out = new byte[iv.length + ct.length];
        System.arraycopy(iv, 0, out, 0, iv.length);
        System.arraycopy(ct, 0, out, iv.length, ct.length);
        return out;
    }

    private static byte[] auspacken(SecretKey kek, byte[] daten) throws Exception {
        if (kek == null || daten.length <= IV_LAENGE + 16) throw new IllegalArgumentException("kurz");
        Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
        c.init(Cipher.DECRYPT_MODE, kek, new GCMParameterSpec(128, daten, 0, IV_LAENGE));
        return c.doFinal(daten, IV_LAENGE, daten.length - IV_LAENGE);
    }
}
