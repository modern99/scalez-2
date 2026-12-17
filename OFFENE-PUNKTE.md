# Offene Punkte: Website ScaleZ (Stand 17.12.2026)

Wer: **Q** = Quentin (Technik), **M** = Max/Kevin (Inhalt, Konten, Entscheide).
Reihenfolge: zuerst A (ohne das funktioniert der Livegang nicht), dann B bis E.

---

## A. Pflicht vor dem Livegang

| # | Was | Wer | Warum |
|---|-----|-----|-------|
| A1 | In `_headers` die Zeile `X-Robots-Tag: noindex` entfernen | Q | Solange sie drin ist, nimmt Google **keine einzige Seite** auf, auch keine KI-Suche. |
| A2 | Kontaktformular: Server für `/api/contact` bauen (Netlify Function oder Formular-Dienst). Neue Felder `position` und `weitere_infos` übernehmen, Lebenslauf-Upload. | Q | Im Projekt gibt es heute keinen Server dafür. Die Formulare auf `/kontakt/` würden ins Leere schicken. |
| A3 | Domain www.scale-z.ch auf Netlify umstellen, HTTPS prüfen, alte Adressen der bisherigen Website per `_redirects` auf die neuen Seiten leiten | Q | Damit Google den alten Ruf (Links, Rankings) mitnimmt und niemand auf «Seite nicht gefunden» landet. |
| A4 | Täglichen Build einrichten: Build-Hook in Netlify anlegen, als GitHub-Secret `NETLIFY_BUILD_HOOK` speichern | Q | Ohne ihn verlängern sich Stellen nicht und abgelaufene Stellen bleiben online. |
| A5 | Fachliche Prüfpunkte im Code («VOR LIVEGANG DRINGEND») entscheiden. Betroffen sind `fachkraefte/faq/`, `fachkraefte/fachbereiche/bauwesen/` und `…/industrie-technik/`: GAV-Mindestlöhne 2027, Baukadervertrag für Poliere, Kündigungsfrist in der Probezeit (Art. 335b OR: 7 Tage), FH-Zugang ohne Matura, Fachkräftemangel-Index 2026 | M + Q | Falsche Lohn- oder Rechtsangaben schaden dem Vertrauen und werden von KI-Antworten 1:1 übernommen. |
| A6 | Steuerrechner im Januar auf 2027 umstellen (Anleitung in ÄNDERUNGEN.md, Nr. 99/103) | Q | Ab 1.1.2027 gelten neue Tarife. |
| A7 | Admin-Bereich: echtes Speichern über `/api/admin/` inkl. Bilder nach `assets/images/blog/` (ÄNDERUNGEN.md Nr. 126) | Q | Heute ist der Admin nur ein Entwurf. Stellen und Artikel lassen sich noch nicht live pflegen. |
| A8 | Pull Request `design/startseite` → `main` prüfen und zusammenführen | Q | Alle Designänderungen liegen erst auf dem Branch. |
| A9 | Temporäres Script «Schriftvergleich» (`font-switch.js`) aus dem Footer-Baustein entfernen | Q | Testwerkzeug, gehört nicht auf die Live-Seite. |

## B. Google: gefunden werden

| # | Was | Wer |
|---|-----|-----|
| B1 | **Google Search Console** einrichten (Domain bestätigen), `sitemap.xml` einreichen, nach 1–2 Wochen Fehler unter «Seiten» und «Stellenanzeigen» prüfen | Q einrichten, M Zugang |
| B2 | **Bing Webmaster Tools** einrichten und Sitemap einreichen. ChatGPT-Suche und Copilot nutzen den Bing-Index | Q |
| B3 | **IndexNow** ist eingebaut (ÄNDERUNGEN.md Nr. 154) und startet von selbst, sobald A1 und A3 erledigt sind. Quentin prüft nur in Netlify: Build-Befehl `node tools/build.mjs`, Veröffentlichungsordner `dist`, Funktionsordner `netlify/functions` (Standard). Nach dem ersten Deploy im Funktions-Log von «deploy-succeeded» nachsehen | Q prüfen |
| B4 | **Google-Unternehmensprofil** (Google Maps) vollständig ausfüllen: Kategorie «Personalvermittlung», Adresse, Öffnungszeiten, Website, Fotos, Leistungen. Wöchentlich einen kurzen Beitrag | M |
| B5 | **Google-Bewertungen** aktiv sammeln: nach jeder erfolgreichen Vermittlung beide Seiten um eine Bewertung bitten (Link per WhatsApp/Mail) und jede Bewertung beantworten | M |
| B6 | Google-Stellenanzeigen testen: in der Search Console bzw. mit dem «Test für Rich-Suchergebnisse» eine Stelle prüfen | Q |
| B7 | Lange Seitentitel kürzen: 10 Blogartikel haben Titel über 65 Zeichen, z.B. Lohn Lohnbuchhalter (79) und Lohn Controller (78). Google schneidet sonst ab | Q |
| B8 | Vorschaubild (`og:image`) für 66 Seiten ergänzen, v.a. Regionen, Blog-Übersicht und Steuerrechner-Kantone. Wichtig für LinkedIn und WhatsApp, wenn jemand den Link teilt | Q |
| B9 | `sitemap.xml`: `lastmod` stimmt teils nicht (z.B. 2026-07-29 bei neu gestalteten Seiten). Beim Build automatisch aus dem Änderungsdatum setzen | Q |

## C. KI-Assistenten (ChatGPT, Perplexity, Gemini, Claude, Copilot)

Bereits erledigt: `robots.txt` lässt alle KI-Crawler zu, `llms.txt` ist da, strukturierte Daten (Firma, Personen, FAQ, Stellen), Antwortartikel, Regionen-Seiten.

| # | Was | Wer |
|---|-----|-----|
| C1 | **Erwähnungen ausserhalb der eigenen Website** aufbauen. KI-Antworten stützen sich stark auf Drittquellen: Einträge in local.ch, search.ch, Moneyhouse, Zefix-Angaben aktuell, Verbandsverzeichnisse (z.B. swissstaffing, falls Mitglied), Branchenportale | M |
| C2 | **LinkedIn**: Firmenprofil und die Profile von Max und Kevin mit denselben Kernaussagen wie auf der Website (Fachbereiche, Region, «Festanstellungen, kein Personalverleih»). Artikel aus dem Blog regelmässig teilen | M |
| C3 | **Echte Zahlen und Zitate** liefern: z.B. Anzahl Vermittlungen pro Jahr, durchschnittliche Besetzungszeit, ein bis zwei echte Kundenstimmen mit Firmenname (mit Erlaubnis). KI zitiert konkrete, belegte Fakten bevorzugt. Nur echte Aussagen verwenden | M |
| C4 | **Regelmässig neue Artikel**, die konkrete Fragen beantworten (z.B. «Was verdient ein Projektleiter Gebäudetechnik in Zürich?»), mit Quellen. Etwa 2 pro Monat | M schreibt, Q/Claude setzt um |
| C5 | Bestehende Artikel einmal pro Jahr aktualisieren (Löhne, GAV, Datum «Zuletzt aktualisiert») | M |
| C6 | Stichprobe alle 1–2 Monate: in ChatGPT, Perplexity und Gemini fragen, z.B. «Headhunter Gebäudetechnik Zürich» oder «Personalvermittlung Bauwesen Schweiz», und notieren, ob ScaleZ genannt wird | M |
| C7 | Englische Kurzfassung (nur Startseite + Unternehmen) prüfen, falls internationale Kunden oder Expats ein Ziel sind | M entscheidet |

## D. Allgemein: Website besser machen

| # | Was | Wer |
|---|-----|-----|
| D1 | **Besucherstatistik** datenschutzfreundlich einrichten (z.B. Plausible oder Matomo, ohne Cookie-Banner möglich), dazu Ziele: Formular gesendet, Telefon/WhatsApp geklickt | Q |
| D2 | **Datenschutzerklärung und Impressum** nach revDSG prüfen. Sie müssen das Kontaktformular, den Lebenslauf-Upload, Statistik, Schriften und Hosting (Netlify, USA) nennen | M (ggf. Anwalt), Q liefert Liste der Dienste |
| D3 | Lebenslauf-Upload: Dateien nur verschlüsselt übertragen und nicht länger als nötig speichern, Löschfrist festlegen | Q + M |
| D4 | **Geschwindigkeit** nach Livegang mit PageSpeed Insights prüfen (Ziel: grün auf Handy) | Q |
| D5 | **Barrierefreiheit** einmal mit einem Prüfwerkzeug (z.B. WAVE oder axe) über alle Seitentypen laufen lassen | Q |
| D6 | Fehlerseite 404 mit Suche bzw. Links zu Jobs und Kontakt prüfen | Q |
| D7 | Echte Fotos statt Stockbildern wo möglich: Team, Büro, Kundentermine auf der Baustelle. Wirkt glaubwürdiger, auch für Google | M |
| D8 | Besetzte Stellen sofort im Admin offline nehmen (sonst verlängern sie sich automatisch und Google wertet das negativ) | M |
| D9 | Testseiten `/modul-bibliothek*` vor dem Livegang entfernen oder mit Passwort schützen (heute nur per robots.txt gesperrt, aber öffentlich aufrufbar) | Q |

## E. Noch offen aus unseren Runden

- Pull Request für Quentin, sobald Max «fertig» sagt.
- IndexNow: entschieden und eingebaut (siehe B3).
