package de.sozialleistungslotse.app;

import java.io.IOException;
import java.net.CookieHandler;
import java.net.URI;
import java.util.Collections;
import java.util.List;
import java.util.Map;

/**
 * Cookies nur für die App selbst. Capacitor setzt für die ganze App einen CookieHandler, der Cookies jedes Rechners speichert und wieder mitschickt
 * (CapacitorCookies.load, Capacitor 8). Beim Abruf leerer Formulare könnte ein Amt das Gerät damit wiedererkennen. Diese Weiche reicht nur die interne
 * App-Adresse an Capacitor weiter; für jeden anderen Rechner speichert und sendet sie nichts. Test: test/test-vordruck-plugin.js
 */
final class AmtOhneCookies extends CookieHandler {
    private final CookieHandler dahinter;
    private final String intern;

    private AmtOhneCookies(CookieHandler dahinter, String intern) {
        this.dahinter = dahinter;
        this.intern = intern;
    }

    /** Vor jedem Abruf: Capacitor kann seinen Handler jederzeit neu setzen (neue Bridge). */
    static synchronized void einsetzen(String intern) {
        CookieHandler da = CookieHandler.getDefault();
        if (!(da instanceof AmtOhneCookies)) CookieHandler.setDefault(new AmtOhneCookies(da, intern));
    }

    private boolean eigene(URI u) {
        return dahinter != null && intern != null && u != null && intern.equalsIgnoreCase(u.getHost());
    }

    @Override
    public Map<String, List<String>> get(URI uri, Map<String, List<String>> kopf) throws IOException {
        return eigene(uri) ? dahinter.get(uri, kopf) : Collections.<String, List<String>>emptyMap();
    }

    @Override
    public void put(URI uri, Map<String, List<String>> kopf) throws IOException {
        if (eigene(uri)) dahinter.put(uri, kopf);
    }
}
