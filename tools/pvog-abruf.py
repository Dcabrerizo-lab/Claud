#!/usr/bin/env python3
# Zuständige Stellen bundesweit aus dem amtlichen Portalverbund Online-Gateway (PVOG, FITKO / Dataport, Suchdienst-API).
#
# Was geholt wird (nur öffentliche Schnittstellen ohne Anmeldung, siehe docs/BEHOERDEN-BUNDESWEIT.md):
#  1. Gemeindeverzeichnis GV100AD des Statistischen Bundesamts (alle Gemeinden mit 12-stelligem Regionalschlüssel ARS)
#  2. je Gemeinde: Leistungen der App über ihre LeiKa-Schlüssel mit den zuständigen Organisationseinheiten
#     GET /v3/servicedescriptions/leikaid?leikaIds=…&ars=<Gemeinde>&useArsHierarchy=true&withOrgIds=true
#  3. bei mehreren Stellen für eine Leistung: Rollen und Kriterien  GET /v6/servicedescriptions/{lbId}/detail?ars=<Gemeinde>
#  4. je Organisationseinheit: Name, Haus- und Postanschrift, Website  GET /v5/organisationunits/detail?q=<OE-ID>
#     (keine Namen von Beschäftigten, keine Telefonnummern einzelner Personen)
#
# Ergebnis (Eingabe für tools/build-behoerden-pvog.js):
#  content/quellen/pvog/gemeinden.json       ARS -> [Name, Kreisschlüssel]  (Destatis, Stand im Kopf)
#  content/quellen/pvog/zustaendig.json.gz   ARS -> { Leistung: [[OE-ID, Rollen-Code], …] }
#  content/quellen/pvog/oe.json.gz           OE-ID -> { name, haus, post, web, stand }
#  content/quellen/pvog/orte.json.gz         GeoNames: Kreis -> Ortsname -> Gemeindeschlüssel (Ortsteile)
#  content/quellen/pvog/abruf.json           Abrufdatum, Zahl der Anfragen, Fehler
# Zwischenspeicher (nicht im Repo): .pvog-cache/ – ein abgebrochener Lauf setzt dort fort.
#
# Aufruf: python3 tools/pvog-abruf.py [--land 05] [--parallel 6] [--neu]
# Höflich: ehrliche Kennung, höchstens 6 Anfragen gleichzeitig, Pause und Abbruch bei 429/403.
import json, sys, time, pathlib, datetime, zipfile, io, urllib.request, urllib.parse, urllib.error, threading
from concurrent.futures import ThreadPoolExecutor

WURZEL = pathlib.Path(__file__).resolve().parent.parent
AUS = WURZEL / "content/quellen/pvog"
CACHE = WURZEL / ".pvog-cache"
API = "https://pvog.fitko.net/suchdienst/api"
GV_URL = ("https://www.destatis.de/DE/Themen/Laender-Regionen/Regionales/Gemeindeverzeichnis/Administrativ/Archiv/"
          "GV100ADQ/GV100AD3QAktuell.zip?__blob=publicationFile")
GEO_URL = "https://download.geonames.org/export/dump/DE.zip"  # GeoNames (CC BY 4.0): Orte und Ortsteile mit Gemeindeschlüssel (admin4)
UA = "SoLo-Sozialleistungslotse-Datenabruf/1.0 (gemeinnuetzige Offline-App; Abruf zustaendiger Stellen)"

# Leistungen der App -> LeiKa-Schlüssel (Leistungskatalog, FIM). Reihenfolge = Vorrang, wenn eine Gemeinde mehrere Leistungen
# derselben Gruppe hat (z. B. „Feststellung einer Behinderung“ vor „Schwerbehindertenausweis“).
LEIKA = {
    "wohngeld": ["99107023037000"],
    "gsa": ["99107009017000"],
    "hlu": ["99107012017000"],
    "uvg": ["99107021017000"],
    "but": ["99107032017000", "99107032000000", "99107032017002", "99107032017003", "99107032017004", "99107032017005", "99107032017006"],
    "wbs": ["99107022012000"],
    "ggeld": ["99107108017000"],
    "elterngeld": ["99041006017000"],
    "ausweis": ["99015004037000", "99015007012000"],
    "blindengeld": ["99107030080000"],
    "blh": ["99107047080000"],
    "hzp": ["99107014017000"],
    "eingl": ["99107005080000"],
    "asylblg": ["99107029017000"],
}
ALLE_KEYS = [k for ks in LEIKA.values() for k in ks]

stop = threading.Event()
zaehler = {"anfragen": 0, "fehler": 0}
sperre = threading.Lock()


def holen(pfad, **q):
    url = API + pfad + ("?" + urllib.parse.urlencode(q, doseq=True) if q else "")
    for versuch in range(5):
        if stop.is_set():
            raise RuntimeError("abgebrochen")
        try:
            req = urllib.request.Request(url, headers={"Accept": "application/json", "User-Agent": UA, "Accept-Language": "de"})
            with urllib.request.urlopen(req, timeout=90) as r:
                with sperre:
                    zaehler["anfragen"] += 1
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code == 404:
                with sperre:
                    zaehler["anfragen"] += 1
                return None
            if e.code in (403, 429):
                print("Server lehnt ab (", e.code, ") – Pause 60 s", file=sys.stderr)
                time.sleep(60)
                if versuch >= 2:
                    stop.set()
                    raise
            else:
                time.sleep(2 + versuch * 3)
        except Exception:
            time.sleep(2 + versuch * 3)
    with sperre:
        zaehler["fehler"] += 1
    raise RuntimeError("kein Ergebnis: " + url)


def gemeinden_laden():
    """GV100AD: Satzart 60 = Gemeinde. ARS = Land(2) RB(1) Kreis(2) Gemeindeverband(4) Gemeinde(3) (12 Stellen)."""
    CACHE.mkdir(exist_ok=True)
    z = CACHE / "gv100ad.zip"
    if not z.exists():
        req = urllib.request.Request(GV_URL, headers={"User-Agent": UA})
        z.write_bytes(urllib.request.urlopen(req, timeout=120).read())
    with zipfile.ZipFile(z) as zf:
        name = [n for n in zf.namelist() if n.startswith("GV100AD") and n.endswith(".txt")][0]
        text = zf.read(name).decode("utf-8")
    stand = name[len("GV100AD_"):-4]  # TTMMJJJJ
    gem = {}
    for line in text.splitlines():
        if line[:2] != "60":
            continue
        # Satzstellen 11-18: Gemeindeschlüssel (AGS: Land, RB, Kreis, Gemeinde), 19-22: Gemeindeverband -> ARS = Kreis + Verband + Gemeinde
        ars = line[10:15] + line[18:22] + line[15:18]
        gem[ars] = [line[22:72].strip(), ars[:5]]
    if len(gem) < 10000:
        raise SystemExit("GV100AD: zu wenige Gemeinden: %d" % len(gem))
    return gem, "%s.%s.%s" % (stand[:2], stand[2:4], stand[4:])


def gruppe(keys):
    for g, ks in LEIKA.items():
        if any(k in ks for k in keys):
            return g
    return None


def je_gemeinde(ars):
    f = CACHE / "gem" / (ars + ".json")
    if f.exists():
        return ars, json.loads(f.read_text())
    d = holen("/v3/servicedescriptions/leikaid", leikaIds=ALLE_KEYS, ars=ars, size=200, useArsHierarchy="true", withOrgIds="true")
    out = []
    for x in (d or {}).get("content", []):
        out.append([x["id"], x.get("leikakeys") or [], x.get("ars") or [], x.get("organisationIds") or []])
    f.write_text(json.dumps(out))
    return ars, out


def rollen(lbid, ars):
    f = CACHE / "rollen" / (urllib.parse.quote(lbid, safe="") + "_" + ars + ".json")
    if f.exists():
        return json.loads(f.read_text())
    d = holen("/v6/servicedescriptions/%s/detail" % urllib.parse.quote(lbid, safe=""), ars=ars)
    out = [[o.get("id"), (o.get("role") or {}).get("code", ""), bool(o.get("criteria"))] for o in (d or {}).get("organisations", [])]
    f.write_text(json.dumps(out))
    return out


def oe_detail(oeid):
    f = CACHE / "oe" / (urllib.parse.quote(oeid, safe="") + ".json")
    if f.exists():
        return oeid, json.loads(f.read_text())
    d = holen("/v5/organisationunits/detail", q=oeid)
    out = None
    if d:
        haus = post = None
        for a in (d.get("location") or {}).get("addresses") or []:
            strasse = " ".join(x for x in [a.get("street") or "", a.get("houseNumber") or ""] if x).strip()
            zeilen = [x for x in [strasse or a.get("postbox") or "", ((a.get("zip") or "") + " " + (a.get("city") or "")).strip()] if x]
            if a.get("type") == "Hausanschrift" and not haus:
                haus = zeilen
            elif a.get("type") == "Postanschrift" and not post:
                post = zeilen
        web = ""
        for u in (d.get("internetAddresses") or []) + (d.get("location") or {}).get("urls", []):
            v = u.get("uri") or u.get("value") or u.get("url") or ""
            if v.startswith("http"):
                web = v
                break
        out = {"name": d.get("title") or "", "haus": haus, "post": post, "web": web, "stand": (d.get("lastUpdate") or "")[:10]}
    f.write_text(json.dumps(out, ensure_ascii=False))
    return oeid, out


def orte_laden():
    """GeoNames-Orte (Klasse P) -> Kreis -> Ortsname -> Gemeindeschlüssel (AGS, 8 Stellen). Für PLZ-Orte, die Ortsteile sind."""
    z = CACHE / "geonames-orte-DE.zip"
    if not z.exists():
        req = urllib.request.Request(GEO_URL, headers={"User-Agent": UA})
        z.write_bytes(urllib.request.urlopen(req, timeout=180).read())
    orte = {}
    with zipfile.ZipFile(z) as zf:
        for line in zf.read("DE.txt").decode("utf-8").splitlines():
            f = line.split("\t")
            if len(f) < 14 or f[6] != "P" or len(f[13]) != 8 or len(f[12]) != 5:
                continue
            k = orte.setdefault(f[12], {})
            for n in [f[1]]:
                s = k.setdefault(n, [])
                if f[13] not in s:
                    s.append(f[13])
    (AUS).mkdir(parents=True, exist_ok=True)
    import gzip
    with open(AUS / "orte.json.gz", "wb") as f, gzip.GzipFile(fileobj=f, mode="wb", mtime=0, filename="") as z:
        z.write(json.dumps({"quelle": "GeoNames (CC BY 4.0), " + GEO_URL, "abgerufen": datetime.date.today().isoformat(), "orte": orte},
                           ensure_ascii=False, separators=(",", ":"), sort_keys=True).encode("utf-8"))
    print("Orte (GeoNames):", sum(len(v) for v in orte.values()))


def main():
    if "--nur-orte" in sys.argv:
        CACHE.mkdir(exist_ok=True)
        return orte_laden()
    args = sys.argv[1:]
    land = args[args.index("--land") + 1] if "--land" in args else None
    par = int(args[args.index("--parallel") + 1]) if "--parallel" in args else 6
    par = max(1, min(par, 8))
    for d in ("gem", "rollen", "oe"):
        (CACHE / d).mkdir(parents=True, exist_ok=True)
    if "--neu" in args:
        for d in ("gem", "rollen", "oe"):
            for f in (CACHE / d).glob("*.json"):
                f.unlink()
    beginn = datetime.datetime.now(datetime.timezone.utc)
    gem, gv_stand = gemeinden_laden()
    liste = sorted(a for a in gem if not land or a.startswith(land))
    print("Gemeinden:", len(liste), "(GV100AD, Stand", gv_stand + ")")

    roh = {}
    with ThreadPoolExecutor(par) as ex:
        for i, (ars, out) in enumerate(ex.map(je_gemeinde, liste)):
            roh[ars] = out
            if i % 500 == 0:
                print("  Gemeinden", i, "/", len(liste), "Anfragen", zaehler["anfragen"], flush=True)

    # Zuständigkeit je Gemeinde und Leistungsgruppe; Landes- vor Bundesleistung, sonst erste mit Stellen
    zust, mehrdeutig = {}, {}
    for ars, lbs in roh.items():
        z = {}
        for lbid, keys, lbars, orgs in lbs:
            g = gruppe(keys)
            if not g or not orgs:
                continue
            land_lb = not lbid.startswith("B")
            alt = z.get(g)
            # Vorrang: Landesleistung vor Bundesleistung; innerhalb der Gruppe der frühere LeiKa-Schlüssel
            rang = (0 if land_lb else 1, min([LEIKA[g].index(k) for k in keys if k in LEIKA[g]] or [99]))
            if alt is None or rang < alt[0]:
                z[g] = (rang, lbid, sorted(set(orgs)))
        zust[ars] = {g: [lbid, orgs] for g, (rang, lbid, orgs) in z.items()}
        for g, (rang, lbid, orgs) in z.items():
            if len(orgs) > 1:
                mehrdeutig.setdefault((lbid, tuple(orgs)), ars)

    print("Mehrere Stellen (Rollen abrufen):", len(mehrdeutig))
    rollen_von = {}
    with ThreadPoolExecutor(par) as ex:
        futs = {k: ex.submit(rollen, k[0], ars) for k, ars in mehrdeutig.items()}
        for k, fu in futs.items():
            try:
                rollen_von[k] = fu.result()
            except Exception as e:
                print("  Rollen fehlen:", k[0], e, file=sys.stderr)

    out_zust = {}
    oes = set()
    for ars, z in zust.items():
        e = {}
        for g, (lbid, orgs) in z.items():
            if len(orgs) == 1:
                e[g] = [[orgs[0], ""]]
            else:
                r = {o[0]: o for o in rollen_von.get((lbid, tuple(orgs)), [])}
                e[g] = [[o, (r[o][1] + ("k" if r[o][2] else "")) if o in r else "?"] for o in orgs]
            oes.update(orgs)
        out_zust[ars] = e

    print("Organisationseinheiten:", len(oes))
    oe = {}
    with ThreadPoolExecutor(par) as ex:
        for i, (oeid, d) in enumerate(ex.map(oe_detail, sorted(oes))):
            oe[oeid] = d
            if i % 1000 == 0:
                print("  OE", i, "/", len(oes), flush=True)

    AUS.mkdir(parents=True, exist_ok=True)
    teil = ("-" + land) if land else ""
    (AUS / ("gemeinden%s.json" % teil)).write_text(json.dumps({"stand": gv_stand, "quelle": "Statistisches Bundesamt, GV100AD", "gemeinden": {a: gem[a] for a in liste}}, ensure_ascii=False, separators=(",", ":")))
    # große Dateien gzip-komprimiert (ohne Zeitstempel, damit gleiche Daten gleiche Datei ergeben)
    def gz(name, obj):
        import gzip
        with open(AUS / name, "wb") as f, gzip.GzipFile(fileobj=f, mode="wb", mtime=0, filename="") as z:
            z.write(json.dumps(obj, ensure_ascii=False, separators=(",", ":"), sort_keys=True).encode("utf-8"))
    gz("zustaendig%s.json.gz" % teil, out_zust)
    gz("oe%s.json.gz" % teil, oe)
    (AUS / ("abruf%s.json" % teil)).write_text(json.dumps({
        "quelle": "Portalverbund Online-Gateway (PVOG), Suchdienst-API " + API, "leika": LEIKA,
        "abgerufen": beginn.strftime("%Y-%m-%d"), "gemeinden": len(liste), "oe": len(oes),
        "anfragen": zaehler["anfragen"], "fehler": zaehler["fehler"]}, ensure_ascii=False, indent=1))
    if not land:
        orte_laden()
    print("Fertig:", zaehler, "-> node tools/build-behoerden-pvog.js")


if __name__ == "__main__":
    main()
