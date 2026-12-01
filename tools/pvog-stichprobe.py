#!/usr/bin/env python3
# Stichprobe: Anschriften aus content/behoerden-pvog.json gegen die Website der Behörde prüfen.
# Je Land mindestens 2 Gemeinden (fester Startwert), je Gemeinde eine Leistung mit Stelle und Website. Geprüft wird, ob PLZ und
# Straße (bzw. Postfach) auf der Website oder ihrer Impressums-/Kontaktseite stehen. Ergebnis: Markdown-Tabelle auf stdout.
# Aufruf: python3 -I tools/pvog-stichprobe.py [je_land=2] [startwert=2612]
import json, sys, random, re, html, pathlib, urllib.request, urllib.parse

W = pathlib.Path(__file__).resolve().parent.parent
PV = json.loads((W / "content/behoerden-pvog.json").read_text())
GV = json.loads((W / "content/quellen/pvog/gemeinden.json").read_text())["gemeinden"]
UA = "SoLo-Sozialleistungslotse-Datenabruf/1.0 (Stichprobe Anschriften)"
LAND = {"01": "SH", "02": "HH", "03": "NI", "04": "HB", "05": "NW", "06": "HE", "07": "RP", "08": "BW", "09": "BY", "10": "SL", "11": "BE", "12": "BB", "13": "MV", "14": "SN", "15": "ST", "16": "TH"}


def seite(url):
    try:
        req = urllib.request.Request(url, headers={"User-Agent": UA})
        with urllib.request.urlopen(req, timeout=25) as r:
            roh = r.read(3_000_000).decode("utf-8", "replace")
            return roh, r.geturl()
    except Exception:
        return "", url


def text(roh):
    s = re.sub(r"<(script|style)[^>]*>.*?</\1>", " ", roh, flags=re.S | re.I)
    s = html.unescape(re.sub(r"<[^>]+>", " ", s))
    return re.sub(r"\s+", " ", s).lower().replace("str.", "straße").replace("strasse", "straße")


def passt(t, zeilen):
    plz = zeilen[1][:5]
    erst = zeilen[0].lower().replace("str.", "straße").replace("strasse", "straße")
    wort = re.split(r"\s+\d", erst)[0].strip()  # Straßenname ohne Hausnummer bzw. „postfach“
    if erst.startswith("postfach"):
        nr = re.sub(r"\D", "", erst)
        return plz in t and (nr[:3] in t.replace(" ", ""))
    return plz in t and wort[:12] in t


def pruefe(e):
    web = e[3]
    if not web:
        return "ohne Website", ""
    roh, end = seite(web)
    if not roh:
        return "Website nicht abrufbar", web
    t = text(roh)
    zeilen = [e[1]] + ([e[2]] if e[2] else [])
    if any(passt(t, z) for z in zeilen):
        return "bestätigt", end
    links = re.findall(r'href="([^"]+)"[^>]*>([^<]{0,60})', roh, flags=re.I)
    for href, label in links:
        if re.search(r"impressum|kontakt|anfahrt|standort", href + " " + label, re.I):
            u = urllib.parse.urljoin(end, html.unescape(href))
            r2, e2 = seite(u)
            if r2 and any(passt(text(r2), z) for z in zeilen):
                return "bestätigt (Impressum/Kontakt)", e2
    return "nicht gefunden", end


def main():
    je = int(sys.argv[1]) if len(sys.argv) > 1 else 2
    rnd = random.Random(int(sys.argv[2]) if len(sys.argv) > 2 else 2612)
    zeilen = ["| Land | Gemeinde | Leistung | Stelle | Anschrift | Ergebnis |", "|---|---|---|---|---|---|"]
    stat = {}
    for lc in sorted(LAND):
        gems = sorted(a for a in GV if a.startswith(lc))
        rnd.shuffle(gems)
        gefunden = 0
        for ars in gems:
            K = PV["k"].get(ars[:5], {})
            werte = dict(K.get("d", {}))
            werte.update(K.get("g", {}).get(ars[5:], {}))
            kand = [(l, v) for l, v in sorted(werte.items()) if v >= 0 and PV["o"][v][3]]
            if not kand:
                continue
            l, v = rnd.choice(kand)
            e = PV["o"][v]
            erg, quelle = pruefe(e)
            stat[erg] = stat.get(erg, 0) + 1
            zeilen.append("| %s | %s | %s | %s | %s | %s |" % (LAND[lc], GV[ars][0], l, e[0][:60], ", ".join(e[1]), erg + (" ([Seite](%s))" % quelle if quelle else "")))
            gefunden += 1
            if gefunden >= je:
                break
    print("\n".join(zeilen))
    print("\nErgebnis:", ", ".join("%s %d" % kv for kv in sorted(stat.items(), key=lambda x: -x[1])))


if __name__ == "__main__":
    main()
