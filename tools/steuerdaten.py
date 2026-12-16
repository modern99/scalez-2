"""Hält die Daten des Steuerrechners aktuell (läuft über .github/workflows/steuerdaten.yml:
Kurse an Werktagen, Tarife am 1. jedes Monats und im Januar täglich).

  python tools/steuerdaten.py tarife     Quellensteuertarife der ESTV je Kanton holen, prüfen, umwandeln
  python tools/steuerdaten.py kurse      Wechselkurse CHF/EUR/USD holen

Neue Daten werden nur geschrieben, wenn alle Prüfungen bestanden sind. Sonst bleibt die alte Datei
und in stand.json steht eine Warnung für das Dashboard. Nur Python-Standardbibliothek.
Optionen: --daten ORDNER (Ziel), --quelle ORDNER (Zips lokal statt aus dem Netz), --jahr JJJJ, --heute JJJJ-MM-TT.
"""
import argparse
import io
import json
import sys
import urllib.error
import urllib.request
import zipfile
import zlib
from datetime import date
from pathlib import Path

KANTONE = "ag ai ar be bl bs fr ge gl gr ju lu ne nw ow sg sh so sz tg ti ur vd vs zg zh".split()
CODES = ["A0"] + [f"{b}{n}" for b in "BC" for n in range(6)] + [f"H{n}" for n in range(1, 6)]
TARIF_URL = "https://www.estv2.admin.ch/qst/{jahr}/loehne/tar{jj}{kt}.zip"
KURS_URL = "https://api.frankfurter.dev/v1/latest?base=CHF&symbols=EUR,USD"
MAX_BYTES = 60_000_000  # FR und NW sind entpackt gut 20 MB gross
PRUEFLOEHNE = (3000, 5000, 7000, 9000, 12000, 18000)  # Monatslöhne für den Vergleich mit dem Vorjahr
MAX_ABWEICHUNG = 300      # Basispunkte (3 Prozentpunkte) gegenüber dem Vorjahr, Tarife ohne Kinder
MAX_ABWEICHUNG_KINDER = 500  # mit Kindern: höhere Kinderabzüge wirken stark (NW 2027: bis 3,2 Prozentpunkte)
MAX_KURSSPRUNG = 0.10     # 10 % gegenüber dem letzten gespeicherten Kurs
MAX_KURSALTER = 10        # Tage (Feiertage um Weihnachten und Ostern)


class Abgelehnt(Exception):
    """Datei ist da, besteht aber eine Prüfung nicht."""


def holen(url):
    anfrage = urllib.request.Request(url, headers={"User-Agent": "steuertarif-update/1.0"})
    with urllib.request.urlopen(anfrage, timeout=60) as antwort:
        daten = antwort.read(MAX_BYTES + 1)
    if len(daten) > MAX_BYTES:
        raise Abgelehnt("Datei ist unerwartet gross")
    return daten


def lesen(pfad, sonst):
    return json.loads(pfad.read_text("utf-8")) if pfad.exists() else sonst


def schreiben(pfad, daten):
    """Schreibt nur bei einer echten Änderung. Erst daneben, dann tauschen: nie eine halbe Datei."""
    text = json.dumps(daten, ensure_ascii=False, separators=(",", ":"), sort_keys=pfad.name == "stand.json")
    if pfad.exists() and pfad.read_text("utf-8").strip() == text:
        return False
    pfad.parent.mkdir(parents=True, exist_ok=True)
    neu = pfad.with_suffix(".neu")
    neu.write_text(text, "utf-8", newline="\n")
    neu.replace(pfad)
    return True


# ---------- Tarife ----------
def entzippen(rohdaten):
    try:
        with zipfile.ZipFile(io.BytesIO(rohdaten)) as z:
            dateien = [i for i in z.infolist() if not i.is_dir()]
            if len(dateien) != 1 or dateien[0].file_size > MAX_BYTES:
                raise Abgelehnt("Zip enthält nicht genau eine Tarifdatei")
            return z.read(dateien[0]).decode("latin-1")
    except (zipfile.BadZipFile, zlib.error, EOFError, OSError) as fehler:
        raise Abgelehnt("Zip ist beschädigt") from fehler


def umwandeln(text, kanton, jahr):
    """ESTV-Text (feste Spalten) in unser Format. Wirft Abgelehnt, sobald etwas nicht stimmt."""
    kt, zeilen = kanton.upper(), [z for z in text.splitlines() if z.strip()]
    if len(zeilen) < 3 or zeilen[0][:2] != "00" or zeilen[-1][:2] != "99":
        raise Abgelehnt("Anfangs- oder Schlusszeile fehlt")
    kopf, schluss = zeilen[0], zeilen[-1]
    if kopf[2:4] != kt or schluss[17:19] != kt:
        raise Abgelehnt(f"Datei gehört zu Kanton {kopf[2:4]}")
    erstellt = kopf[19:27]
    try:
        erstellt = date(int(erstellt[:4]), int(erstellt[4:6]), int(erstellt[6:8])).isoformat()
    except ValueError:
        raise Abgelehnt("Erstelldatum ist ungültig") from None
    try:
        anzahl = int(schluss[19:27])
    except ValueError:
        raise Abgelehnt("Zeilenzahl in der Schlusszeile ist ungültig") from None
    if anzahl != len(zeilen):
        raise Abgelehnt(f"Schlusszeile nennt {anzahl} Zeilen, die Datei hat {len(zeilen)}")

    stufen = {}
    for z in zeilen[1:-1]:
        if z[:2] != "06":
            continue
        code = z[6:9]
        if code[:2] not in CODES or code[2:] not in ("N", "Y") or z[9:16].strip():
            continue
        if z[4:6] != kt:
            raise Abgelehnt(f"Tarif {code} gehört zu einem anderen Kanton")
        if z[16:24] != f"{jahr}0101":
            raise Abgelehnt(f"Tarif {code} gilt nicht ab 1. Januar {jahr}")
        try:
            ab, schritt, minimum, satz = int(z[24:33]), int(z[33:42]), int(z[45:54]), int(z[54:59])
        except ValueError:
            raise Abgelehnt(f"Tarif {code} enthält ungültige Zahlen") from None
        stufen.setdefault(code, []).append((ab, schritt, minimum, satz))

    mit = {c + k for c in CODES for k in "NY"}
    kirche = next((n for n, soll in (("both", mit), ("withoutOnly", {c + "N" for c in CODES}), ("withOnly", {c + "Y" for c in CODES})) if set(stufen) == soll), None)
    if not kirche:
        raise Abgelehnt("Es fehlen Tarife: " + ", ".join(sorted(mit - set(stufen))[:6]))
    return {"canton": kt, "year": jahr, "created": erstellt, "church": kirche,
            "tariffs": {c: packen(c, stufen[c]) for c in sorted(stufen)}}


def packen(code, stufen):
    ab_liste, satz_liste, min_liste, ende = [], [], [], None
    for ab, schritt, minimum, satz in stufen:
        if ende is not None and not 0 <= ab - ende <= 100:  # GE lässt 5 Rappen zwischen den Stufen
            raise Abgelehnt(f"Tarif {code}: Lücke oder falsche Reihenfolge bei CHF {ab // 100}")
        if schritt <= 0 or not 0 <= satz <= 6000:
            raise Abgelehnt(f"Tarif {code}: unmöglicher Wert bei CHF {ab // 100}")
        ende = ab + schritt
        if satz_liste and satz == satz_liste[-1] and minimum == min_liste[-1]:
            continue
        ab_liste.append(ab // 100)
        satz_liste.append(satz)
        min_liste.append(minimum)
    if ab_liste[0] > 1:
        raise Abgelehnt(f"Tarif {code} beginnt erst bei CHF {ab_liste[0]}")
    delta = lambda l: [x - y for x, y in zip(l, [0] + l)]
    return {"a": delta(ab_liste), "s": delta(satz_liste), "m": min_liste[0] if len(set(min_liste)) == 1 else min_liste}


def satz_bei(tarif, lohn):
    ab = satz = treffer = 0
    for a, s in zip(tarif["a"], tarif["s"]):
        ab += a
        satz += s
        if ab > lohn:
            break
        treffer = satz
    return treffer


def vergleichen(neu, alt):
    if neu["church"] != alt["church"]:
        raise Abgelehnt("Die Tarife mit und ohne Kirchensteuer sind anders aufgeteilt als im Vorjahr")
    for code, tarif in neu["tariffs"].items():
        grenze = MAX_ABWEICHUNG if code[1] == "0" else MAX_ABWEICHUNG_KINDER
        for lohn in PRUEFLOEHNE:
            n, a = satz_bei(tarif, lohn), satz_bei(alt["tariffs"][code], lohn)
            if abs(n - a) > grenze:
                raise Abgelehnt(f"Tarif {code} weicht bei CHF {lohn} stark ab: bisher {a / 100:.2f} %, neu {n / 100:.2f} %")


def tarife(ziel, jahre, heute, quelle):
    stand = lesen(ziel / "stand.json", {"tarife": {}, "warnungen": []})
    warnungen, neu_da = [], []
    for jahr in jahre:
        for kt in KANTONE:
            name = f"tar{jahr % 100:02d}{kt}.zip"
            pfad = ziel / str(jahr) / f"{kt}.json"
            try:
                if quelle:
                    if not (quelle / name).exists():
                        raise FileNotFoundError
                    roh = (quelle / name).read_bytes()
                else:
                    roh = holen(TARIF_URL.format(jahr=jahr, jj=f"{jahr % 100:02d}", kt=kt))
                neu = umwandeln(entzippen(roh), kt, jahr)
                alt = lesen(pfad, None) or lesen(ziel / str(jahr - 1) / f"{kt}.json", None)
                if alt:
                    if alt["year"] == jahr and alt["created"] > neu["created"]:
                        raise Abgelehnt("Die Datei ist älter als unsere")
                    vergleichen(neu, alt)
                if schreiben(pfad, neu):
                    neu_da.append(f"{kt.upper()} {jahr}")
                stand["tarife"].setdefault(str(jahr), {})[kt.upper()] = neu["created"]
            except (FileNotFoundError, urllib.error.HTTPError) as fehler:
                if getattr(fehler, "code", 404) != 404:
                    warnungen.append({"kanton": kt.upper(), "jahr": jahr, "text": f"Abruf fehlgeschlagen ({fehler.code})"})
                elif heute >= date(jahr, 2, 1) and not pfad.exists():
                    warnungen.append({"kanton": kt.upper(), "jahr": jahr, "text": "Tarif ist noch nicht veröffentlicht"})
            except Abgelehnt as fehler:
                warnungen.append({"kanton": kt.upper(), "jahr": jahr, "text": str(fehler)})
            except OSError:
                warnungen.append({"kanton": kt.upper(), "jahr": jahr, "text": "Die Steuerverwaltung war nicht erreichbar"})
    # AHV, ALV, NBU und BVG werden von Hand gepflegt: ab Dezember ans neue Jahr erinnern
    sozialjahr = heute.year + (heute.month == 12)
    if str(sozialjahr) not in lesen(ziel / "sozial.json", {}):
        warnungen.append({"kanton": "Alle", "jahr": sozialjahr, "text": "Abzüge für AHV, ALV, NBU und BVG fehlen noch"})
    stand["warnungen"] = warnungen
    schreiben(ziel / "stand.json", stand)
    print("Neu:", ", ".join(neu_da) or "nichts")
    return [f"{w['kanton']} {w['jahr']}: {w['text']}" for w in warnungen]


# ---------- Wechselkurse ----------
def kurse_pruefen(daten, alt, heute):
    try:
        tag = date.fromisoformat(daten["date"])
        neu = {"datum": daten["date"], "EUR": float(daten["rates"]["EUR"]), "USD": float(daten["rates"]["USD"])}
    except (KeyError, TypeError, ValueError):
        raise Abgelehnt("Kurs ist unvollständig") from None
    if daten.get("base") != "CHF" or not 0 <= (heute - tag).days <= MAX_KURSALTER:
        raise Abgelehnt("Kurs hat eine falsche Basis oder ein unpassendes Datum")
    for w in ("EUR", "USD"):
        if not 0.2 < neu[w] < 5 or (alt and abs(neu[w] / alt[w] - 1) > MAX_KURSSPRUNG):
            raise Abgelehnt(f"Kurs {w} ist unplausibel: {neu[w]}")
    if alt and neu["datum"] < alt["datum"]:
        raise Abgelehnt("Kurs ist älter als der gespeicherte")
    return neu


def kurse(ziel, heute):
    alt = lesen(ziel / "kurse.json", None)
    try:
        neu = kurse_pruefen(json.loads(holen(KURS_URL)), alt, heute)
    except (Abgelehnt, OSError, ValueError) as fehler:
        return [f"Wechselkurse: {fehler}. Der letzte Kurs bleibt."]
    print("Kurse:", neu, "(neu)" if schreiben(ziel / "kurse.json", neu) else "(unverändert)")
    return []


def main():
    p = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    p.add_argument("was", choices=["tarife", "kurse"])
    p.add_argument("--daten", type=Path, default=Path(__file__).resolve().parent.parent / "assets/data/steuerrechner")
    p.add_argument("--quelle", type=Path)
    p.add_argument("--jahr", type=int, action="append")
    p.add_argument("--heute", type=date.fromisoformat, default=date.today())
    o = p.parse_args()
    if o.was == "kurse":
        warnungen = kurse(o.daten, o.heute)
    else:
        # Die Tarife fürs Folgejahr erscheinen meist ab November
        warnungen = tarife(o.daten, o.jahr or [o.heute.year] + ([o.heute.year + 1] if o.heute.month >= 11 else []), o.heute, o.quelle)
    for w in warnungen:
        print("::warning::" + w)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main()
