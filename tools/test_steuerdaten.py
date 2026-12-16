"""Tests für steuerdaten.py: python tools/test_steuerdaten.py (ohne Netz)."""
import copy
import io
import json
import tempfile
import unittest
import zipfile
from datetime import date
from pathlib import Path

import steuerdaten as s


def datei(kt="AG", jahr=2027, satz=1000, codes=None):
    z = [f"00{kt}               20261207"]
    for c in codes or [c + k for c in s.CODES for k in "NY"]:
        for i in range(400):
            ab, schritt = (100, 5000) if i == 0 else (100 + i * 5000, 5000)
            z.append(f"0601{kt}{c}       {jahr}0101{ab:09d}{schritt:09d} 00{0:09d}{satz + i:05d}   ")
    z.append(f"99               {kt}{len(z) + 1:08d}")
    return z


class Tarife(unittest.TestCase):
    def ablehnen(self, zeilen, teil, **k):
        with self.assertRaises(s.Abgelehnt) as f:
            s.umwandeln("\n".join(zeilen), k.get("kt", "ag"), 2027)
        self.assertIn(teil, str(f.exception))

    def test_gut(self):
        d = s.umwandeln("\r\n".join(datei()), "ag", 2027)
        self.assertEqual((d["church"], len(d["tariffs"]), d["created"]), ("both", 36, "2026-12-07"))
        self.assertEqual(s.satz_bei(d["tariffs"]["A0N"], 51), 1001)

    def test_abgeschnitten(self):
        self.ablehnen(datei()[:-1], "Schlusszeile")

    def test_zeile_fehlt(self):
        z = datei(); del z[50]
        self.ablehnen(z, "Schlusszeile nennt")

    def test_falscher_kanton(self):
        self.ablehnen(datei(), "gehört zu Kanton", kt="zh")

    def test_falsches_jahr(self):
        self.ablehnen(datei(jahr=2026), "gilt nicht ab")

    def test_tarif_fehlt(self):
        self.ablehnen(datei(codes=["A0N", "A0Y"]), "Es fehlen Tarife")

    def test_reihenfolge(self):
        z = datei(); z[50], z[51] = z[51], z[50]
        self.ablehnen(z, "Reihenfolge")

    def test_satz_unmoeglich(self):
        self.ablehnen(datei(satz=7000), "unmöglicher Wert")

    def test_sprung_zum_vorjahr(self):
        alt = s.umwandeln("\n".join(datei()), "ag", 2027)
        s.vergleichen(copy.deepcopy(alt), alt)
        with self.assertRaises(s.Abgelehnt):
            s.vergleichen(s.umwandeln("\n".join(datei(satz=1400)), "ag", 2027), alt)

    def test_zip_kaputt(self):
        b = io.BytesIO()
        with zipfile.ZipFile(b, "w", zipfile.ZIP_DEFLATED) as z:
            z.writestr("a.txt", "x" * 5000)
        for roh in (b"<html>", b.getvalue()[:60], b.getvalue()[:40] + b"zz" + b.getvalue()[42:]):
            with self.assertRaises(s.Abgelehnt):
                s.entzippen(roh)


class Erinnerung(unittest.TestCase):
    def test_abzuege_fehlen(self):
        with tempfile.TemporaryDirectory() as t:
            ziel = Path(t)
            (ziel / "sozial.json").write_text(json.dumps({"2027": {}}))
            for tag, erwartet in (("2027-11-30", 0), ("2027-12-01", 1), ("2028-01-01", 1)):
                self.assertEqual(len(s.tarife(ziel, [], date.fromisoformat(tag), ziel)), erwartet, tag)


class Kurse(unittest.TestCase):
    alt = {"datum": "2026-12-14", "EUR": 1.07, "USD": 1.15}

    def pruefen(self, heute="2026-12-16", **neu):
        d = {"base": "CHF", "date": "2026-12-15", "rates": {"EUR": 1.0728, "USD": 1.1515}} | neu
        return s.kurse_pruefen(d, self.alt, date.fromisoformat(heute))

    def test_gut(self):
        self.assertEqual(self.pruefen()["USD"], 1.1515)

    def test_abgelehnt(self):
        for neu in ({"rates": {"EUR": 1.07}}, {"base": "EUR"}, {"rates": {"EUR": 1.5, "USD": 1.15}}, {"date": "2026-12-01"}, {"date": "2026-12-20"}, {"rates": None}):
            with self.subTest(neu), self.assertRaises(s.Abgelehnt):
                self.pruefen(**neu)


if __name__ == "__main__":
    unittest.main()
