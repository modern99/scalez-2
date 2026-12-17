# Designänderungen ScaleZ 2.0

Liste aller Designänderungen für die Umsetzung. Jede Änderung ist ein eigener Commit auf dem genannten Branch.

## Branch `design/startseite`

### 1. Alle Seiten: einheitlicher Sand-Hintergrund, schwarze Schrift, Blocksatz

**Was sich ändert (sichtbar)**
- Jeder Abschnitt auf allen 73 öffentlichen Seiten hat den Hintergrund **Sand** (`#F0EAE5`, `--color-highlight`). Olivgrün (Mud Green) und Dunkel (Core Black) gibt es in den Inhalten nicht mehr.
- **Dunkel bleiben nur** der Balken oben (Header/Navigation) und der Footer (Impressum, Datenschutz).
- Schrift durchgehend **schwarz** (Core Black). **Orange** bleibt als Akzent: zweite Titelzeilen, Knöpfe, Linien, Nummern.
- Die Bild-Heros der Fachbereich-Seiten (Bauwesen, Gebäudetechnik, Industrie & Technik, Finanzwesen) sind jetzt hell: Das Foto liegt blass unter einem Sand-Verlauf, der Titel ist schwarz.
- **Fliesstext im Blocksatz** (Absätze, Aufzählungen, Zitate). Kurze Beschriftungen, Etiketten und zentrierte Kurzlisten bleiben wie bisher (bestehende Ausnahmen im Block `TEXT-BLOCKSATZ` in `styles.css`).
- **Worttrennung**: siehe Änderung 3 (überarbeitet).
- Wird ein langes Wort in einer Überschrift auf schmalen Handys breiter als die Zeile, wird **nur diese Überschrift** so weit verkleinert, dass das Wort hineinpasst.

**Wie umgesetzt (für die Übernahme)**
1. **HTML, alle öffentlichen Seiten** (nicht `modul-bibliothek*`, `modulbibliotheken`):
   - Klasse `page-section--mud` → `page-section--highlight` (148 Stellen).
   - Bild-Heros: `page-section--dark` → `page-section--highlight` (8 Stellen, nur `hero--bild`).
   - Seitenthema am `<main>`: `fd-black` (Fachkräfte > Gebäudetechnik) und `fd-mud` (Fachkräfte > Industrie & Technik) → `fd-sand`.
   - Damit greifen die bestehenden Sand-Regeln aus `styles.css`, es braucht keine neuen Farbwerte.
2. **Neu: `assets/css/design-sand.css`**, auf jeder öffentlichen Seite als **letztes** Stylesheet vor `</head>` eingebunden. Inhalt:
   - Korrekturen für Stellen, an denen `styles.css` Weiss fest vorgibt (Blog-/Jobs-Kopf `hero-mitte` inkl. Suche und Filter, Fachkräfte > Ablauf Überblick `fka-kurz`, Lohntabellen-Unterschrift Unternehmen > Finanzwesen).
   - Blocksatz und Worttrennung: in Änderung 3 überarbeitet (Abschnitt 2 der Datei).
3. **Neu: `assets/js/wort-passt.js`**, auf jeder öffentlichen Seite vor `</body>` eingebunden (`defer`). Verkleinert `h1`–`h4` in `<main>` schrittweise, falls das längste Wort sonst überläuft. Läuft beim Laden, nach dem Laden der Schriften und bei Grössenänderung.

**Geprüft**
- Alle 73 Seiten, Desktop (1440 px) und Handy (390 px, 320 px): keine Konsolenfehler, keine fehlenden Dateien, keine weisse Schrift auf Sand, kein Wort ragt über den Bildschirmrand.
- Offen: Orange Akzentwörter in Titeln haben auf Sand einen Kontrast von 2,8 : 1 (WCAG-Richtwert für grosse Schrift: 3 : 1). Das war auf den bisherigen Sand-Abschnitten schon so.

### 2. Teamfotos in besserer Qualität (alle Seiten)
- Neue, schärfere Originalfotos von Max und Kevin. **Dateinamen und Bildmasse sind gleich geblieben**, im HTML ändert sich nichts. Ersetzt wurden:
  - `team-max-frontal-{480,600,720}.webp`, `team-kevin-frontal-{480,600,720}.webp` (Startseite «Die Köpfe hinter ScaleZ»)
  - `max-telefon-icon-{160,450}.webp`, `kevin-telefon-icon-{160,450}.webp` (Kontakt-Symbole, alle Seiten)
  - `autor-max-160.webp` (Autorenbild Blog)
  - `max-kontakt-icon-450.webp`: **Startseite «Lieber direkt reden?»** zeigt jetzt Max stehend mit Telefon, Ausschnitt Kopf, Hand und Telefon (nicht zu nah, nicht zu weit).
- Nicht ersetzt (kein neues Foto vorhanden): Anzug-Porträts (`*-portrait-*`), `autor-kevin-160.webp`.

### 3. Blocksatz: Worttrennung nur, wo sie sinnvoll ist (ersetzt «nie trennen» aus Änderung 1)
- Fliesstext bleibt im Blocksatz. Lange Wörter dürfen getrennt werden, aber nur mit Grenzen:
  - nur Wörter ab **10 Buchstaben** («Mindestlöhne» → «Mindest-löhne»),
  - mindestens **4 Buchstaben vor und nach** dem Trennstrich,
  - höchstens **2 getrennte Zeilen** hintereinander (nur Safari),
  - `text-wrap: pretty`: kein einzelnes kurzes Wort allein in der letzten Zeile.
- **Nie getrennt:** Überschriften, Knöpfe, Etiketten, Menüs, Brotkrumen («Fachkräfte» bleibt ganz). Zu lange Wörter in Überschriften verkleinert weiterhin `wort-passt.js`.
- Blocksatz und Ausnahmen (Inhaltsverzeichnisse, Fakten, Kurztexte) kommen wie bisher aus dem Block `TEXT-BLOCKSATZ` in `styles.css`; `design-sand.css` Abschnitt 2 macht die Trennung nur strenger.

### 4. Startseite: neues Hero-Bild, Personen weiter links, weniger heller Übergang
- **Bild:** Das bisherige breite Büro-Bild war nur 1565 px breit (trotz Dateinamen «3724»). Neu: die beiden Personen aus dem scharfen Originalfoto, passgenau in den breiten Büro-Hintergrund gesetzt; rechts um rund 14 % erweitert (Glaswand weich auslaufend, wie Tiefenunschärfe). Dadurch stehen Max und Kevin auf Desktop weiter links.
- **Dateien** (`assets/legacy/startseite/images/`):
  - Desktop ab 1024 px: `hero-team-desktop-{1440,2000,2446}.webp` (mit Erweiterung rechts)
  - Handy/Tablet: `hero-team-mobil-{800,1440,2146}.webp` (ohne Erweiterung, damit die Personen im Ausschnitt bleiben)
  - Alte `hero-team-lg-*` und `hero-team-wide-*` gelöscht.
  - `srcSet`/`src` angepasst in `index.html` **und** `assets/legacy/startseite/startseite-app.js` (das Skript zeichnet den Hero neu).
- **Übergang** (`design-sand.css` Abschnitt 3), damit das Foto als Hintergrund wirkt:
  - Verlauf von links: vorher 90 % → 72 % bei 40 % → klar bei 62 %; neu 70 % → 42 % bei 30 % → klar bei 52 %.
  - Ausblendung unten: vorher `9rem + 3vh`, neu `5rem` (Handy: 28 % → 16 % der Bildhöhe).
  - Ausblendung oben: vorher `3.5rem`, neu `1.5rem`.

### 5. Startseite «Unsere Spezialisierungen»: Foto je Fachbereich
- Jede der vier Karten hat ein abgedunkeltes Foto als Hintergrund (68 % dunkle Überlagerung, beim Überfahren 60 %), Schrift weiss mit leichtem Schatten, Etiketten weiss mit schwarzer Schrift. Die Linien-Zeichnung unten rechts entfällt auf diesen Karten.
- Überfahren/Tastaturfokus: oranger Rahmen und orange Etiketten statt oranger Fläche (die Fläche würde das Foto verdecken).
- Nur auf der Startseite (`.start-fachbereiche`). Dieselben Karten auf `/fachkraefte/` und `/unternehmen/fachbereiche/` sind unverändert.
- Fotos von Pexels (frei nutzbar ohne Namensnennung, Pexels-Lizenz), gespeichert als `assets/images/fachbereich-foto-*-1000.webp`:
  - Bauwesen: Bauarbeiter auf Gerüst, https://www.pexels.com/de-de/foto/41350646/
  - Gebäudetechnik: Elektriker an Schalttafel (Pixabay), https://www.pexels.com/de-de/foto/257736/
  - Industrie & Technik: Laserschneider in Fabrik, https://www.pexels.com/de-de/foto/29988963/
  - Finance: Rechner und Finanzbericht (Bia Limova), https://www.pexels.com/de-de/foto/33175667/

### 6. Alle Seiten: rechte Spalte beginnt auf Höhe der Überschrift
- In zweispaltigen Bereichen (links Überschrift und Text, rechts Fakten, Linien, Listen, Karten, Fotos oder Knopf) war die rechte Spalte bisher **unten bündig oder mittig** ausgerichtet und begann dadurch tiefer als die Überschrift. Jetzt beginnen beide Spalten **oben auf gleicher Höhe**.
- Gefunden durch Vermessung aller 73 Seiten (Desktop 1440 px und 1100 px). Betroffen:
  - Startseite: «Wer ist ScaleZ» (Faktenliste), «Die Köpfe hinter ScaleZ» (Teamkarten), «Aktuelle Jobs» (Knopf)
  - Fachkräfte und Fachbereich-Seiten: Kopfzeilen mit Knopf rechts («Aktuelle Jobs», «Ablauf» u. a., Klasse `preview-head`), Fachbereiche-Übersicht, Ablauf «Team»
  - Unternehmen: «Welche Leistungen …», «In welchen Fachbereichen …», «Warum sollten Sie …»
- Handy und Tablet: Spalten stehen untereinander, keine Änderung.
- Umsetzung: `design-sand.css` Abschnitt 5 (`align-items: start` statt `end`/`center`).

### 7. Alle Seiten: dezente Trennlinie zwischen den Abschnitten
- Seit alle Abschnitte Sand sind, fehlt die Trennung durch den Farbwechsel. Zwischen zwei Abschnitten steht jetzt eine **feine 1-px-Linie in etwas dunklerem Sand** (`rgba(36,33,29,0.12)`, auf Sand ≈ `#D6D0CB`), über die volle Breite. Nicht schwarz.
- Gilt auf allen öffentlichen Seiten (205 Übergänge), auch auf den Fachbereich-Seiten, wo `styles.css` Linien bisher entfernte.
- Ausnahme: zwischen Blog-Titel und Blog-Text (gehören zusammen).
- Umsetzung: `design-sand.css` Abschnitt 6, Farbe als Variable `--abschnitt-linie` (leicht anpassbar).

### 8. Lohntabellen: einheitlich und ruhig, ohne orange Markierung
- **Vorher:** Jede Fachbereich-Seite hatte ein anderes Tabellendesign (Gitter, Zebra, Kartenzeilen, offene Liste). Zusätzlich war in jeder Tabelle die **4. Zeile fest orange markiert** (Rahmen, Balken oder volle Fläche), unabhängig vom Inhalt (z. B. «Zeichner Architektur oder Ingenieurbau»).
- **Neu, überall gleich:** weisse Karte mit runden Ecken und feinem Rand; Kopfzeile klein und grau; feine Trennlinien; Funktion links, **Lohn rechtsbündig und fett** (gleich breite Ziffern), Quelle klein und grau. Keine orange Markierung mehr; beim Überfahren wird die Zeile nur leicht sandfarben.
- **Handy:** jede Zeile als Block in der Karte: Funktion, darunter Lohn, darunter Quelle.
- Betrifft die Lohntabellen auf Fachkräfte und Unternehmen › Bauwesen, Gebäudetechnik, Industrie & Technik, Finance/Finanzwesen. Die Vergleichstabelle auf «Unternehmen › Warum wir» behält ihren Aufbau, nur die orange Markierung ist weg.
- Texte und Zahlen unverändert. Umsetzung: `design-sand.css` Abschnitt 7.

### 9. Lohntabellen als übersichtliche Lohnliste mit Balken (ersetzt die Ansicht aus Änderung 8)
- Statt einer Tabelle: eine weisse Karte in **zwei Gruppen**:
  1. **«Mindestlohn nach Gesamtarbeitsvertrag»** (GAV/LMV; bei Industrie «Mindestlöhne und Monatslöhne», weil dort auch ein Monats-Median steht): Funktion, Quelle klein darunter, Betrag rechts. Ohne Balken, weil Monats- und Jahreswerte nicht vergleichbar sind.
  2. **«Jahreslohn brutto bei 100 %»** (Finance: «Median und mittlere Spanne»): jede Zeile mit einem **Balken auf einer gemeinsamen Skala** (z. B. 60k bis 140k, feine Rasterlinien). Balken = Lohnspanne, Punkt = Einzelwert, oranger Strich = Median (mit Legende). Nach Lohn sortiert, von tief nach hoch.
- Handy: Funktion, Quelle, Betrag, darunter der Balken über die volle Breite.
- **Texte, Zahlen und Quellen unverändert**: `assets/js/lohn-balken.js` liest die bestehende Tabelle und baut daraus die Liste. Die Tabelle bleibt im HTML (Suchmaschinen; ohne JavaScript sichtbar mit dem Design aus Änderung 8).
- Eingebunden auf 7 Seiten: Fachkräfte und Unternehmen › Bauwesen, Gebäudetechnik; Fachkräfte › Industrie & Technik, Finance; Unternehmen › Finanzwesen. Design: `design-sand.css` Abschnitt 8.

### 10. Startseite neu aufgebaut: Reihenfolge, Fachkräfte/Unternehmen-Kacheln, «Unsere Bewertungen»
- **Neue Reihenfolge** (Wunsch Nutzer):
  1. Titelbild mit Jobsuche (unverändert)
  2. **Wer ist ScaleZ** (jetzt erster Block, vorher Platz 2)
  3. **Neu: Fachkräfte oder Unternehmen**: zwei grosse Bildkacheln nebeneinander (Handy: untereinander). Ganze Kachel ist ein Link: links «Alles für Fachkräfte im Überblick» → `/fachkraefte/`, rechts «Alles für Unternehmen im Überblick» → `/unternehmen/`. Foto nach unten abgedunkelt, weisse Schrift, runder Pfeil; beim Überfahren zoomt das Foto leicht und der Pfeil wird orange. Überschrift nur für Screenreader («Für Fachkräfte oder für Unternehmen»).
  4. Unsere Spezialisierungen
  5. Aktuelle Jobs
  6. So läuft es ab
  7. Zwei Wege zu ScaleZ
  8. Was wir zusagen, in Zahlen (jetzt nur noch die vier Zahlen)
  9. **Neu: Unsere Bewertungen**: eigener Bereich mit Titel, Google-Abzeichen 5,0 (von `/fachkraefte/bewertungen/`) und drei Bewertungen (Ali Aitouny, Lasse Kumm, Nicolas Weber; Texte 1:1), Knopf «Alle Bewertungen lesen». Die zwei Bewertungen standen vorher unter den Zahlen.
  10. Die Köpfe hinter ScaleZ
  11. Lohn, Bewerbung und Karriere
  12. Häufige Fragen
  13. Wir melden uns innerhalb von 48 Stunden (Kontaktformular)
- Fotos von Pexels (frei nutzbar), gespeichert als `assets/images/start-weg-{fachkraefte,unternehmen}-{800,1400}.webp`:
  - Fachkräfte: zwei Techniker mit Helm und Schutzbrille in einer Werkhalle, https://www.pexels.com/de-de/foto/32845687/ (vom Nutzer ausgewählt)
  - Unternehmen: Besprechung am Konferenztisch, https://www.pexels.com/de-de/foto/5668492/ (vom Nutzer ausgewählt)
- Umsetzung: `index.html` (Abschnitte umgestellt, zwei neu), `design-sand.css` Abschnitte 9 und 10. Bewertungstexte linksbündig (kurze Zitate im Blocksatz rissen Lücken).

### 11. Fachkräfte › Bauwesen: neues Titelbild; Startseite: neues Bauwesen-Kachelfoto
- **Titelbild Fachkräfte › Bauwesen:** Baustelle mit Kränen zwischen Bäumen (vom Nutzer gewählt, https://www.pexels.com/de-de/foto/33762933/), Dateien `hero-fk-bauwesen-kraene-{1000,2000}.webp`. Nur diese Seite; Unternehmen › Bauwesen behält das bisherige Bild.
- **Foto besser sichtbar, Titel weiter lesbar:** Der Sand-Schleier ist links hinter dem Titel weiter fast deckend (94 % → 90 % bis zur Seitenmitte), läuft dann aber auf 8 % am rechten Rand aus (vorher 97 % → 62 %). Handy: 84 % statt 96 %.
- **Startseite «Unsere Spezialisierungen», Karte Bauwesen:** neues Foto, Luftaufnahme einer Baustelle (vom Nutzer gewählt, https://www.pexels.com/de-de/foto/33987633/), ersetzt `fachbereich-foto-bauwesen-1000.webp`.
- Umsetzung: `design-sand.css` Abschnitt 11.

### 12. Startseite: «Zwei Wege» entfernt, drei Bereiche neu gestaltet, neue Titel
- **«Zwei Wege zu ScaleZ» entfernt.**
- **«So läuft es ab»:** statt vier Karten ein Zeitstrahl. Nummern 01–04 in Kreisen auf einer Linie (Schritt 1 orange), Titel und Text darunter. Auf dem Handy läuft der Zeitstrahl senkrecht links.
- **Zahlen-Bereich:** Titel neu «Unsere Zahlen sprechen für sich» (vorher «Was wir zusagen, in Zahlen»). Vier grosse Zahlen nebeneinander, getrennt durch feine Linien, die erste Zahl in Orange. Die Erklärung steht klein darunter, die Quelle unten. Auf Tablet und Handy 2 × 2.
- **Ratgeber:** Titel neu «Unser Ratgeber» (vorher «Lohn, Bewerbung und Karriere»), mit kurzer Einleitung. Links eine grosse Bildkachel mit dem Text auf dem Foto, rechts zwei Kacheln mit Foto und Text. Beim Überfahren zoomt das Foto leicht und «Weiterlesen» wird orange. Die Fotos sind von Pexels: 8112161 (Gespräch), 7859953 (Heizungstechnik), 39133847 (Bau).
- **FAQ-Titel:** «Häufig gestellte Fragen» (vorher «Häufige Fragen zu Kosten, Dauer und Diskretion»).
- Texte, Zahlen und Links sind unverändert. Umsetzung: `index.html`, `design-sand.css` Abschnitte 12–14.

### 13. Startseite «Unser Ratgeber»: zwei Fotos getauscht
- «Löhne in der Gebäudetechnik»: das neue Foto zeigt ein Team am Flipchart mit Handschlag (vom Nutzer gewählt, https://www.pexels.com/de-de/foto/7876662/).
- «Löhne auf dem Bau»: das neue Foto zeigt zwei Bauleute mit Helm beim High five (vom Nutzer gewählt, https://www.pexels.com/de-de/foto/6285145/).
- Die Dateinamen bleiben gleich: `ratgeber-gebaeudetechnik-1200.webp` und `ratgeber-bau-1200.webp`.

### 14. Startseite: Fett in «Wer ist ScaleZ», Quelle unter den Zahlen dezenter
- «Wer ist ScaleZ»: «Personalvermittlung und Headhunting-Firma» ist fett.
- «Unsere Zahlen sprechen für sich»: Die Quellenzeile unten ist klein (12 px) und in gedämpftem Grau, die Links sind schlicht unterstrichen. Der Kontrast bleibt lesbar (≥ 4,5 : 1). Umsetzung: `design-sand.css` Abschnitt 15.

### 15. Startseite: oranger Designstrich, ruhigere Hover-Effekte
- «Wer ist ScaleZ»: «Max Schönpflug und Kevin Kigle» ist kein Link mehr, also nicht mehr fett und nicht unterstrichen. Zu «Über uns» führt der Knopf «Mehr über ScaleZ» darunter. Die Namen werden nicht mehr getrennt.
- Kurzer oranger Strich links neben der Einleitung unter dem Titel bei: Unsere Spezialisierungen, Aktuelle Jobs, So läuft es ab, Unsere Bewertungen, Die Köpfe hinter ScaleZ, Unser Ratgeber. Auf dem Handy steht diese Einleitung linksbündig.
- Fachbereich-Kacheln beim Überfahren: Rand und Unterstrich bleiben orange. Die Schlagworte (Hochbau, Tiefbau …) haben nur noch einen orangen Rand und sind innen weiss statt orange gefüllt.
- Job-Karten beim Überfahren: Der orange Rand bleibt, das Leuchten ist deutlich schwächer.
- Umsetzung: `index.html` (Klasse `lede--strich`) und `design-sand.css` Abschnitt 16.

### 16. «Wer ist ScaleZ»: Namen wieder als Link zu «Über uns»
- «Max Schönpflug und Kevin Kigle» führt wieder auf «Über uns». Die Schrift ist normal (nicht fett) mit einem orangen Unterstrich.
- Beim Überfahren mit der Maus wird der Text orange, der Unterstrich dicker, und ein kleiner Pfeil → erscheint. So sieht man, dass es ein Link ist.
- Umsetzung: `index.html` (Klasse `wer-namen`) und `design-sand.css` Abschnitt 17.

### 17. «Wer ist ScaleZ»: Faktenliste rechts sauber gefluchtet
- Die schwarze Linie oben steht jetzt auf Höhe der Oberkante des Titels «Wer ist ScaleZ».
- Die letzte Linie unten steht auf Höhe der Unterkante des Knopfs «Mehr über ScaleZ». Vorher endete die Liste deutlich höher als der Text links.
- Die vier Zeilen verteilen sich gleichmässig über diese Höhe, Bezeichnung und Wert stehen auf einer Linie.
- Auf schmalen Desktops (ca. 960–1280 px) ist die Bezeichnungsspalte schmaler und der Wert etwas kleiner, damit die Fluchtung auch dort stimmt. Auf dem Handy stehen die Spalten weiter untereinander, dort ändert sich nichts.
- Umsetzung: `design-sand.css` Abschnitt 18.

### 18. Startseite: neue Reihenfolge ab «Aktuelle Jobs»
Neu: Hero mit Filter → Wer ist ScaleZ → Fachkräfte/Unternehmen-Kacheln → Unsere Spezialisierungen → Aktuelle Jobs → **Unsere Zahlen sprechen für sich → Unsere Bewertungen → Die Köpfe hinter ScaleZ → So läuft es ab → Unser Ratgeber → Wir melden uns innerhalb von 48 Stunden → Häufig gestellte Fragen**.
Vorher stand «So läuft es ab» direkt nach den Jobs, und die FAQ kam vor dem Kontaktformular. Die Inhalte selbst sind unverändert.

### 19. Startseite «So läuft es ab»: nach oben verschoben, Unterzeile, Link-Satz, schwarze Knöpfe
- Der Bereich steht jetzt direkt unter «Unsere Spezialisierungen», vor «Aktuelle Jobs».
- Unter dem Titel steht eine kleine Unterzeile: «Der Ablauf für Fachkräfte».
- Der Satz «Für Unternehmen gibt es einen eigenen Ablauf.» ist fett, orange unterstrichen und führt auf `/unternehmen/ablauf/`. Beim Überfahren wird er orange.
- Die Knöpfe «Ablauf für Fachkräfte» und «Ablauf für Unternehmen» sind beide schwarz. Beim Überfahren wird nur der Rand orange, die Schrift bleibt weiss.
- Umsetzung: `index.html` und `design-sand.css` Abschnitt 19.

### 20. Jobs-Seite (/jobs/): Titel, Fachbereich-Pillen, Branchen-Pillen
- Der Titel heisst neu «Hier findest du deinen nächsten Job.» (vorher «Finde deinen nächsten Job.»). Alles steht in Schwarz, «deinen nächsten Job» hat einen orangen Unterstrich.
- Der Knopf «Jobs anzeigen» bleibt unverändert.
- Fachbereich-Pillen: Die gewählte Pille (z. B. «Alle Fachbereiche») ist schwarz mit weisser Schrift und einem orangen Rand von 2 px, wie die schwarzen Knöpfe auf der Startseite beim Überfahren. Beim Überfahren der anderen Pillen erscheint derselbe orange Rand.
- Die Branche oben in jeder Stellenkarte steht jetzt als dunkle Pille mit weisser Schrift statt auf hellem Orange.
- Nur auf der Jobs-Seite; die Pillen im Blog bleiben unverändert. Umsetzung: `jobs/index.html` und `design-sand.css` Abschnitt 20.

### 21. Jobs-Seite: 15 Stellen pro Seite
- Die Liste zeigt pro Seite 15 Stellen. Unter der Liste gibt es «← Zurück», die Seitenzahlen und «Weiter →». Die aktuelle Seite ist schwarz, beim Überfahren erscheint ein oranger Rand.
- Beim Blättern springt die Seite zum Anfang der Liste. Oben steht z. B. «28 Stellen · Seite 1 von 2».
- Filter und Suche (Fachbereich, Stichwort, Ort) gelten weiter für alle Stellen und springen bei jeder Änderung auf Seite 1. Bei 15 oder weniger Treffern gibt es keine Seitenknöpfe.
- Die Seite steht in der Adresse (`?seite=2`), so funktionieren Neu laden und Teilen.
- Ohne JavaScript bleiben alle Stellen auf einer Seite sichtbar (für Suchmaschinen).
- Dadurch steht die Initiativbewerbung unten schneller im Blick.
- Umsetzung: `assets/js/job-search.js` (Seitenaufteilung) und `design-sand.css` Abschnitt 21.

### 22. Jobs-Seite: Stellenkarten neu gestaltet
- Klare Rangfolge in jeder Karte: Stellentitel gross, dann Ort und Pensum, dann der Lohn fett, unten Datum und «Details».
- Branche dezent: kleiner grauer Text mit orangem Punkt statt der schwarzen Pille, damit sie nicht mehr vom Titel ablenkt.
- Ort und Pensum stehen in kleinen hellen Feldern mit Symbol (Ortsmarke, Uhr).
- «Details» mit schwarzem Pfeil-Kreis. Die ganze Karte ist klickbar.
- Beim Überfahren: oranger Rand, die Karte hebt sich leicht an, der Pfeil-Kreis wird orange.
- Weisse Karte mit feinem Rand und runden Ecken, mehr Luft. Umsetzung: `design-sand.css` Abschnitt 22.

### 23. Korrektur: Seitenaufteilung der Jobs-Seite funktioniert wieder
- Seit dem neuen Kartendesign (Eintrag 22) waren ausgeblendete Stellen trotzdem sichtbar. Darum standen wieder alle 28 Stellen auf Seite 1, und auch die Fachbereich-Filter blendeten nichts mehr aus.
- Behoben: Seite 1 zeigt die Stellen 1–15, Seite 2 die Stellen 16–28 und so weiter. Die Filter blenden wieder korrekt aus.
- Geprüft auf Desktop und Handy, per Klick auf «Weiter», per Adresse `?seite=2` und mit Filtern. Umsetzung: `design-sand.css`, Regel am Ende von Abschnitt 22.

### 24. Fachkräfte › Bauwesen: Seite neu gestaltet
Im gleichen Stil wie die neue Startseite: Weiss, Sand und Schwarz, Orange nur als feiner Akzent. Gilt nur für diese Seite.
- **Hero:** Kräne-Foto (Pexels 33762933) klar und ohne hellen Schleier, nur abgedunkelt, damit die weisse Schrift lesbar bleibt. Titel neu «Bauwesen» mit der kleinen Zeile «Fachbereich für Fachkräfte» darüber. Der Text ist neu und ausführlicher: Headhunter für Hochbau, Tiefbau, Architektur und Immobilien; Kontakt schriftlich oder per Telefon; kein Bewerbungs- oder Motivationsschreiben nötig; kostenlos und vertraulich. Einziger oranger Akzent ist der Strich links am Text. Zwei schwarze Knöpfe «Kontakt» und «Offene Jobs ansehen»; beim Überfahren wird nur der Rand orange, die Schrift bleibt weiss.
- **Unsere Leistung:** sechs gleich grosse weisse Karten statt der orange gefüllten Kachel. Orange nur noch in der kleinen Nummer (01–06), beim Überfahren ein oranger Rand.
- **Karriere:** Die vier Schritte stehen jetzt auf einem Zeitstrahl wie «So läuft es ab» auf der Startseite. Die Weiterbildungen erscheinen als drei weisse Karten.
- **Arbeitsmarkt:** Links eine dunkle Karte mit der Kennzahl «Rang 2 von 32» (Fachkräftemangel-Index), rechts der Text mit dem ersten Satz als Einstieg. Die Zeitungsoptik ist entfernt.
- **Aktuelle Jobs:** drei Karten im Stil der Jobs-Seite (Branche dezent, Titel, Details, Lohn, Pfeil-Kreis). Die ganze Karte ist klickbar.
- **Ablauf:** Zeitstrahl wie auf der Startseite statt der orangen Pfeilbänder.
- **Bewertungen:** drei gleich hohe weisse Karten mit Sternen, Zitat und Name statt schräger Sprechblasen.
- **FAQ:** ruhige Zeilen mit feinen Linien und einem Plus-Zeichen statt oranger Kreise; offen wird das Plus zum schwarzen Minus.
- Die Einleitungen unter den Titeln haben den orangen Strich wie auf der Startseite. Die Knöpfe neben den Titeln sind schwarz mit orangem Rand beim Überfahren.
- Texte in Leistung, Karriere, Arbeitsmarkt, Jobs, Ablauf, Bewertungen und FAQ sind unverändert, ebenso die Kundenhinweise «VOR LIVEGANG». Umsetzung: `fachkraefte/fachbereiche/bauwesen/index.html` und `design-sand.css` Abschnitt 23.

### 25. Gebäudetechnik, Industrie & Technik und Finance im neuen Bauwesen-Design
Die drei anderen Fachkräfte-Fachbereiche haben jetzt dasselbe Design wie Bauwesen (Eintrag 24). Die Gestaltung in `design-sand.css` Abschnitt 23 gilt deshalb für alle vier Seiten (Klasse `fk-fb-neu` am `<main>`).
- **Hero:** Foto abgedunkelt statt hellem Schleier. Titel ist der Fachbereich («Gebäudetechnik», «Industrie & Technik», «Finance») mit der Zeile «Fachbereich für Fachkräfte» darüber. Der Text ist ausführlicher und gleich aufgebaut wie bei Bauwesen (wer wir sind, schriftlich oder per Telefon, kein Bewerbungs- oder Motivationsschreiben, kostenlos und vertraulich). Zwei schwarze Knöpfe «Kontakt» und «Offene Jobs ansehen». Bei Gebäudetechnik ist die leere Bildidee-Fläche entfernt, der Hinweis im HTML-Kommentar bleibt.
- **Leistung, Karriere, Ablauf, Bewertungen, FAQ:** wie bei Bauwesen.
- **Arbeitsmarkt:** links die dunkle Karte mit der Kernaussage und Quelle, rechts der Text.
- **Aktuelle Jobs:** Gebäudetechnik zeigt drei Job-Karten. Bei Industrie & Technik und Finance steht ein ruhiger Hinweis mit gestricheltem Rahmen, dass gerade keine offenen Mandate da sind.
- Texte der Bereiche, Quellen und alle Kundenhinweise im HTML sind unverändert.

### 26. Fachkräfte-Fachbereiche: neue Reihenfolge und «Warum ScaleZ» linksbündig
Gilt für Bauwesen, Gebäudetechnik, Industrie & Technik und Finance.
- **Neue Reihenfolge nach dem Hero:** Berufe, Unsere Leistung, Lohn, Warum ScaleZ. Danach wie bisher Karriere, Arbeitsmarkt, Aktuelle Jobs, Ablauf, Bewertungen, FAQ, Ratgeber, Abschluss.
- **Warum ScaleZ neu gestaltet:** Der Titel steht jetzt links wie bei allen anderen Bereichen, mit orangem Strich an der Einleitung. Links ist ein grosses Porträt von Kevin Kigle mit Namensschild, rechts die drei Punkte als nummerierte Liste mit feinen Linien, darunter «Termin buchen». Vorher war der Bereich auf jeder Seite anders: zentriert mit rundem Porträt (Bauwesen, Industrie & Technik) oder als Panel mit kleinem Bild (Gebäudetechnik, Finance).
- Texte unverändert. Umsetzung: die vier `index.html` und `design-sand.css` Abschnitt 23c.

### 27. Fachkräfte-Fachbereiche: Reihenfolge erneut angepasst
Gilt für alle vier Fachbereiche. Neue Reihenfolge: Hero, Berufe, Arbeitsmarkt, Unsere Leistung, Lohn, Karriere, Aktuelle Jobs, Warum ScaleZ, Ablauf, Bewertungen, FAQ, Ratgeber, Abschluss. Inhalte und Design unverändert.

### 28. Fachkräfte-Fachbereiche: Lohn mit offiziellen Zahlen neu aufgebaut
Gilt für alle vier Fachbereiche. Die alte Lohntabelle mischte Werte aus ScaleZ-Mandaten, Jobportalen (jobs.ch, lohncheck.ch) und privaten Salärstudien (Careerplus, Robert Half). Sie ist ersetzt durch nur offizielle Zahlen mit Quelle.
- **Mindestlöhne 2026** (oben, als Kacheln, Monatslohn, 13 Monatslöhne):
  - Bauwesen: LMV Bauhauptgewerbe, Lohntabelle 2026 (Lohnklasse Q CHF 5'830–5'988, Vorarbeiter V CHF 6'179–6'702, je nach Lohnzone) und Baukadervertrag ab 1.3.2026 (Polier und Werkmeister CHF 6'333–6'847).
  - Gebäudetechnik: GAV Gebäudetechnik (Installateur EFZ ab Lehrabschluss CHF 4'600, ab 5. Jahr CHF 5'300) und GAV Elektrobranche (Elektroinstallateur EFZ nach EFZ CHF 4'500, nach einem Jahr CHF 5'000).
  - Industrie & Technik: GAV MEM, Zusatzvereinbarung 2026 (Region A CHF 4'163, mit Berufslehre CHF 4'463; Region B CHF 3'892, mit Berufslehre CHF 4'192).
  - Finance: kein GAV mit Mindestlohn, darum keine Kacheln.
  Alle Werte sind mit den Original-PDFs der Sozialpartner abgeglichen und verlinkt.
- **Marktlöhne nach Funktion:** Bundesamt für Statistik, Statistischer Lohnrechner Salarium (Lohnstrukturerhebung 2024). Für jede Zeile gilt dasselbe Profil (Grossregion Zürich, 35 Jahre, 5 Dienstjahre, Firma ab 50 Mitarbeitenden, 40 Stunden, Mann, mit 13. Monatslohn, ohne Bonus). Pro Zeile sind Ausbildung, Stellung und Branche angegeben. Gezeigt werden Median und mittlere Hälfte (25 bis 75 Prozent) als Jahreslohn (Monatswert × 12, auf CHF 100 gerundet). Die Spannen sind dadurch eng und vergleichbar.
- **Geordnet nach Berufsklasse:** Mit Lehre (EFZ), Mit Weiterbildung (HF, eidg. Fachausweis), Mit Studium (FH), Kader und Leitung. Innerhalb einer Klasse nach Median.
- Wo das BFS keine Unterscheidung kennt (gleiche Berufsgruppe, Ausbildung und Branche), sind Funktionen zusammengefasst, z. B. «Polier und Bauführung Hochbau» oder «Gebäudetechnikplanung und Elektroplanung». Eigene Schätzungen gibt es keine.
- **Design:** ruhige weisse Karten, Spannen als feine graue Balken mit schwarzem Median-Punkt, Quelle und Profil klein darunter. Die schrägen Zettel «Was bewegt deinen Lohn am stärksten?» und «Wie hilft dir ScaleZ beim Lohn?» sind ersetzt durch eine helle Karte links und eine dunkle Karte rechts mit dem Knopf «Termin buchen».
- Texte: Die Einleitungen passen jetzt zu den neuen Zahlen. Bei Finance stützt sich der Satz zum Fachausweis jetzt auf die BFS-Werte (rund CHF 19'700 pro Jahr mehr als mit Lehre allein) statt auf Careerplus.
- Für Quentin: Der Hinweis «VOR LIVEGANG DRINGEND (Kundenabstimmung A1)» zum Baukadervertrag bleibt stehen, ist mit der neuen Kachel aber erledigt. Die Kommentare zur LMV-Tabelle «liefert der Kunde» und zum nicht benannten Inserat sind mit den alten Zeilen entfallen. `lohn-balken.js` wird auf diesen Seiten nicht mehr gebraucht, ist aber noch eingebunden und harmlos.

### 29. Fachkräfte-Fachbereiche: Lohn-Reihenfolge und Karriere als klare Wege
Gilt für alle vier Fachbereiche.
- **Lohn:** «Mindestlohn nach Gesamtarbeitsvertrag 2026» steht jetzt unter «Marktlohn nach Funktion». Beide haben eine richtige Überschrift mit einer Zeile Erklärung («Das verdienen Fachleute heute …» und «Das muss dir dein Arbeitgeber mindestens bezahlen, wenn ein GAV gilt.»). Die Quellenangabe zu den Marktlöhnen steht direkt unter der Marktlohn-Übersicht.
- **Karriere neu:** Statt einer Zeitleiste, die mehrere Berufe vermischte, zeigt jede Seite drei klare Wege. Jeder Weg hat vier Stufen: Einstieg (Lehre), Praxis, Weiterbildung und Ziel. Das Ziel ist dunkel hervorgehoben.
  - Bauwesen: Auf der Baustelle (Maurer EFZ → Vorarbeiter → Polier → Bauführung), Im Planungsbüro (Zeichner EFZ → Projektzeichner → Techniker HF oder FH → Projektleitung), In der Immobilienbranche (Kaufmann EFZ → Sachbearbeitung → Bewirtschafter → Leitung Bewirtschaftung).
  - Gebäudetechnik: Heizung, Lüftung, Sanitär · Elektro · Planung.
  - Industrie & Technik: Anlage und Service · Automation · Konstruktion und Entwicklung.
  - Finance: Rechnungswesen · Treuhand · Steuern.
- **Neu «Gut zu wissen»** mit drei kurzen Punkten, z. B. Berufsmaturität für die Fachhochschule und die Bundesbeiträge (bis zur Hälfte der Kurskosten für Kurse auf eine eidgenössische Prüfung).
- Die bisherigen Karten «Welche Weiterbildungen lohnen sich?» sind in die Wege eingeflossen.
- Für Quentin: Bei Bauwesen stand bisher «Beide Wege stehen dir auch ohne Matura offen». Der Hinweis «VOR LIVEGANG DRINGEND (Kundenabstimmung A3)» bleibt stehen. Der neue Text sagt jetzt korrekt, dass es für die Fachhochschule in der Regel eine Berufsmaturität braucht.

### 30. Fachkräfte-Fachbereiche: Berufe vollständig nach Sparten
Gilt für alle vier Fachbereiche. Die acht nummerierten Bildkarten sind ersetzt durch vier Sparten-Karten mit allen wichtigen Berufen.
- **Bauwesen:** Hochbau, Tiefbau, Planung und Architektur, Immobilien (29 Berufe).
- **Gebäudetechnik:** Heizung, Lüftung, Klima, Sanitär · Elektro · Gebäudeautomation und Sicherheit · Planung und Verkauf (28 Berufe).
- **Industrie & Technik:** Automation und Elektrotechnik · Mechanik und Produktion · Konstruktion und Entwicklung · Service und Inbetriebnahme (26 Berufe).
- **Finance:** Rechnungswesen · Treuhand · Steuern und Revision · Controlling und Führung (19 Berufe).
- **Roter Faden:** In jeder Sparte stehen die Berufe als Leiter von der Lehre bis zur Führung. Jeder Beruf hat eine Marke (EFZ, Erfahrung, Fachausweis, HF, FH, Diplom, Kader), die oben in einer Legende erklärt ist. Die Stufen sind dieselben wie bei Lohn und Karriere.
- **Geprüft:** Alle Abschlüsse sind mit berufsberatung.ch (SDBB) und den Branchenverbänden abgeglichen. Dabei korrigiert, auch in Karriere und FAQ:
  - Bauvorarbeiter hat heute einen eidg. Fachausweis.
  - Der Bauführer ist neu ein eidg. Diplom (Bauführer im Bauhauptgewerbe) statt Techniker HF.
  - Die HF-Titel heissen heute Gebäudetechniker HF, Systemtechniker HF, Elektrotechniker HF und Maschinenbautechniker HF. Prozesstechniker HF ersetzt Betriebstechnik.
  - Elektroprojektleiter wird ohne Bindestrich geschrieben.
  - Die KV-Branche heisst «Treuhand und Immobilien».
- Für Quentin: Der Kommentar «Kundenabstimmung C2» zur Marke «Tiefbau» ist mit den alten Karten entfallen. Die Bilder `berufe-*-800.webp` werden auf Bauwesen nicht mehr verwendet.

### 31. Fachkräfte-Fachbereiche: FAQ-Löhne mit offiziellen Zahlen
Die Lohnfragen in den FAQ nannten Zahlen von lohncheck.ch, jobs.ch, Careerplus, Robert Half und aus einzelnen Mandaten. Diese Zahlen passten nicht zur neuen Lohnübersicht. Jetzt stammen sie aus derselben Quelle wie die Übersicht: dem Lohnrechner Salarium des Bundesamts für Statistik (Region Zürich, 35 Jahre, 5 Dienstjahre) und den Gesamtarbeitsverträgen 2026.
- **Bauwesen:** Bauführer, Polier (jetzt mit Mindestlohn nach Baukadervertrag) und Architekt.
- **Gebäudetechnik:** Elektroinstallateur.
- **Industrie & Technik:** Konstrukteur, SPS-Programmierer und MEM-Mindestlohn. Der MEM-Mindestlohn stimmt jetzt mit dem GAV-Block überein.
- **Finance:** Buchhalter, Nutzen des Fachausweises, Controller und Treuhänder.
- Geändert sind sowohl der sichtbare Text als auch die Daten für Suchmaschinen.

### 32. Bauwesen: Berufe nach Kundenvorgabe und mit Bildern
Die Berufe im Bauwesen zeigen jetzt die Stellen, die ScaleZ wirklich besetzt. Im Hochbau und Tiefbau beginnt die Liste erst beim Polier.
- **Hochbau:** Polier, Bauführer, Baumeister, Bauleiter, Bauingenieur, Projektleiter, Gesamtprojektleiter, Bauherrenvertreter sowie Abteilungsleiter, Leiter Bau und Bereichsleiter.
- **Tiefbau:** Polier, Bauführer, Bauleiter, Bauingenieur, Projektingenieur, Projektleiter, Gesamtprojektleiter sowie Abteilungsleiter, Leiter Bau und Bereichsleiter. «Verkehr und Infrastruktur» ist gestrichen.
- **Planung und Architektur:** wie bisher, dazu einzeln Projektleitung, Gesamtprojektleitung und neu Bauherrenvertretung.
- **Immobilien:** beginnt beim Immobilienbewirtschafter. Kaufmann und Sachbearbeitung sind gestrichen.
- **Neue Marke «HF oder FH»** für die Bauleitung, weil man sie über beide Wege erreicht.
- **Reihenfolge:** Innerhalb jeder Sparte zuerst Fachausweis und Diplom, dann HF und FH, zuletzt Kader.
- **Bilder:** Jede Sparte hat oben ein passendes Foto mit dunklem Verlauf und weisser Schrift. Hochbau zeigt einen Rohbau mit Kran, Tiefbau einen Vermesser vor dem Bagger, Planung einen Architekturentwurf und Immobilien Schlüssel mit Hausmodellen. Die Fotos sind die bisherigen Berufe-Bilder (`berufe-*-800.webp`).
- Die Einleitung lautet neu «Vom Polier bis zur Bereichsleitung» und nennt auch Bauherren.

### 33. Bauwesen: neue Fotos für die Berufe-Sparten
Die vier Sparten-Karten haben neue Fotos, die der Kunde ausgewählt hat. Alle stammen von Pexels (frei nutzbar, keine Namensnennung nötig).
- Hochbau: Bauarbeiter am Gerüst (Pexels 37352217).
- Tiefbau: Brückenbau aus der Luft (Pexels 11701517).
- Planung und Architektur: moderne Wohnüberbauung (Pexels 33320791).
- Immobilien: Schlüssel mit Hausmodellen (Pexels 31424880).
- Die Fotos liegen als `assets/images/berufe-sparte-{hochbau,tiefbau,architektur,immobilien}-1200.webp` im Projekt, je 35 bis 130 KB.
- Der dunkle Verlauf ist oben heller, damit die Fotos besser wirken. Hinter der Schrift bleibt er dunkel, auf dem Handy etwas kräftiger.

### 34. Bauwesen: Berufe mit Führungsstufen nach Kundenvorgabe
- **Hochbau:** Bauingenieur entfernt, er steht bei Planung und Architektur.
- **Führungsstufen:** Hochbau, Tiefbau sowie Planung und Architektur enden jetzt gleich: Teamleiter, Abteilungsleiter, Bereichsleiter, Leiter Hochbau, Leiter Tiefbau oder Leiter Architektur. Diese Stufen ersetzen die bisherige Sammelzeile «Abteilungsleiter, Leiter Bau und Bereichsleiter».
- **Planung und Architektur:** Bauherrenvertretung entfernt.
- **Immobilien:** Teamleiter ergänzt.
- Die Anzahl auf den Karten ist angepasst: 11, 11, 13 und 6 Berufe.

### 35. Bauwesen: Projektleitung ohne Kader-Marke, Führung zusammengefasst
- Projektleiter, Gesamtprojektleiter und Bauherrenvertreter sind keine Kaderstellen. Sie tragen jetzt die Marke «HF oder FH» statt «Kader». Das gilt auch für Projektleitung und Gesamtprojektleitung bei Planung und Architektur.
- Teamleiter, Abteilungsleiter und Bereichsleiter stehen in einer Zeile: «Team-, Abteilungs- und Bereichsleiter». Das gilt für Hochbau, Tiefbau sowie Planung und Architektur. Danach folgt jeweils der Leiter Hochbau, Leiter Tiefbau oder Leiter Architektur.
- Neue Anzahl auf den Karten: 9, 9, 11 und 6 Berufe.

### 36. Bauwesen: Berufe weiter zusammengefasst
- **Hochbau und Tiefbau:** Bauführer und Bauleiter stehen in einer Zeile, zum Beispiel «Bauführer und Bauleiter Hochbau». Die Marke lautet «Diplom, HF oder FH». Der Bauführer hat ein eidg. Diplom, der Bauleiter kommt über eine Höhere Fachschule oder ein Studium.
- **Planung und Architektur:** Die beiden Zeichner sind zusammengefasst zu «Zeichner Architektur / Ingenieurbau» (EFZ). Der Architekt heisst jetzt «Architekt (Entwurf und Ausführung)».
- Neue Anzahl auf den Karten: 8, 8, 10 und 6 Berufe.

### 37. Schwarze Knöpfe: einheitlicher Hover auf der ganzen Webseite
Bisher wurde bei den meisten schwarzen Knöpfen beim Drüberfahren mit der Maus die Schrift orange. Jetzt verhalten sich alle schwarzen Knöpfe gleich: Nur der Rand wird orange, Hintergrund und Schrift bleiben schwarz und weiss. Das gilt auch für Icons im Knopf und für die Tastatur-Bedienung (Fokus).
- Betroffen sind zum Beispiel «Mehr über ScaleZ», «Jetzt bewerben», «Termin buchen» (schwarze Variante), «Profil senden», die Hero-Knöpfe der Fachbereiche und die Pfeile bei den Bewertungen.
- Orange Knöpfe und die hellen Knöpfe im Seitenwechsler der Jobs bleiben unverändert.
- Technisch: eine Regel am Ende von `assets/css/design-sand.css` (Abschnitt 24). Die internen Modul-Bibliotheken laden diese Datei nicht und sind nicht betroffen.

### 38. Bauwesen: neue Reihenfolge und Leistung neu gestaltet
Gilt nur für die Seite Fachkräfte › Fachbereiche › Bauwesen.
- **Reihenfolge:** Hero, Unsere Leistung, Berufe, Karriere, Lohn, Arbeitsmarkt, Aktuelle Jobs, Warum ScaleZ, Ablauf, Bewertungen, FAQ, Ratgeber, Abschluss.
- **Berufe:** Die Frage «Welche Jobs im Bauwesen besetzen wir?» am Anfang des Einleitungstexts ist fett.
- **Unsere Leistung, komplett neu:**
  - Die Einleitung beginnt fett mit «Was macht ScaleZ für dich?».
  - Drei grosse Kernaussagen in weissen Karten: «CHF 0» (die Firma bezahlt), «1 Lebenslauf» (keine Bewerbung nötig) und «100 % diskret».
  - Darunter ein schwarzer Vergleich: links grau «Allein suchen» mit ✕, rechts «Mit ScaleZ» mit orangem Häkchen. Er hat sechs Zeilen: Bewerbung, verdeckte Stellen, Infos zu Chef und Team, Feedback, Verhandlung und Diskretion. Die Inhalte stammen aus den bisherigen sechs Kacheln.
  - Unten steht ein kurzer Satz und der Knopf «Termin buchen».
  - Auf dem Handy steht pro Zeile zuerst «Allein suchen», dann «Mit ScaleZ». Der Knopf ist dort so breit wie die Karte.
- Technisch: neue Klassen `.fk-leistung…`, CSS in `assets/css/design-sand.css` Abschnitt 25. Die anderen drei Fachbereiche haben die alte Leistung und Reihenfolge behalten.

### 39. Neue Leistung und Reihenfolge auf allen Fachbereichen
Gebäudetechnik, Industrie & Technik und Finance haben jetzt denselben Aufbau wie Bauwesen (siehe Eintrag 38).
- **Reihenfolge:** Hero, Unsere Leistung, Berufe, Karriere, Lohn, Arbeitsmarkt, Aktuelle Jobs, Warum ScaleZ, Ablauf, Bewertungen, FAQ, Ratgeber, Abschluss.
- **Unsere Leistung:** drei Kernaussagen, der Vergleich «Allein suchen» gegen «Mit ScaleZ» und der Knopf «Termin buchen». Im Punkt zu den verdeckten Stellen wird jeweils die eigene Branche genannt.
- **Berufe:** Die Frage «Welche Jobs … besetzen wir?» ist auch hier fett.

### 40. Fachbereiche: neue Reihenfolge, Arbeitsmarkt und Schluss-Band neu
Gilt für alle vier Fachbereiche.
- **Reihenfolge:** Hero, Ablauf, Berufe, Karriere, Lohn, Arbeitsmarkt, Aktuelle Jobs, Warum ScaleZ, Bewertungen, Unsere Leistung, Ratgeber, «Bereit für deinen nächsten Schritt», FAQ.
- **Arbeitsmarkt, neu gestaltet:**
  - Die Frage ist fett, zum Beispiel «Wie gut sind deine Chancen im Bauwesen?».
  - Die Antwort steht gross in einer schwarzen Karte: «Sehr gut.», «Gut.» oder bei Finance «Es kommt darauf an.».
  - Rechts zeigt eine Rangleiste alle 32 Berufsgruppen des Fachkräftemangel-Index Schweiz 2025. Die Gruppe der Seite ist orange: Bauwesen Rang 2, Gebäudetechnik Rang 3 und 4, Industrie Rang 3. Die Balkenhöhe ist nur Illustration, entscheidend ist der Rang.
  - Bei Finance gibt es keinen Rang. Stattdessen stehen dort «Weniger gefragt» und «Weiter gefragt» nebeneinander.
  - Darunter zwei bis drei kurze Punkte «Was heisst das für dich» und die Quelle.
  - Die Texte sind die bisherigen, nur gekürzt und neu geordnet. Die VOR-LIVEGANG-Kommentare A5 und A6 im Bauwesen bleiben erhalten.
- **«Bereit für deinen nächsten Schritt», neu gestaltet:** Statt einer bildschirmfüllenden Fläche gibt es ein kompaktes schwarzes Band mit kleinem Foto von Kevin, Titel, kurzem Text und den Knöpfen «Termin buchen» und «Lebenslauf hochladen». Auf dem Handy stehen die Elemente untereinander.
- Technisch: neue Klassen `.fk-markt…` und `.fk-schritt…`, CSS in `assets/css/design-sand.css` Abschnitt 26 und 27.

### 41. Autorenzeile: neues Foto von Kevin Kigle
In der Zeile «Autor: Kevin Kigle» war ein kleiner Ausschnitt aus dem Foto vor der Brennerei zu sehen. Jetzt steht dort ein schärferer Ausschnitt aus dem Frontal-Foto von Kevin (`team-kevin-frontal-720.webp`), gespeichert als `assets/images/autor-kevin-frontal-320.webp` in doppelter Auflösung für scharfe Bildschirme.
- Gilt auf allen 12 Fachkräfte-Seiten mit Autorenzeile, auch in den Daten für Suchmaschinen.
- Das Telefon-Foto bleibt im Band «Bereit für deinen nächsten Schritt».
- Die alte Datei `autor-kevin-160.webp` wird nicht mehr verwendet.

### 42. Fachbereiche: Reihenfolge angepasst, Autorenfoto enger
Gilt für alle vier Fachbereiche.
- **Reihenfolge:** Hero, Berufe, Karriere, Lohn, Arbeitsmarkt, Ratgeber, Aktuelle Jobs, Warum ScaleZ, Bewertungen, Ablauf, Unsere Leistung, «Bereit für deinen nächsten Schritt», FAQ. Der Ablauf steht jetzt direkt über «Unsere Leistung», der Ratgeber direkt unter dem Arbeitsmarkt.
- **Autorenfoto:** Kevins Foto in der Autorenzeile ist enger auf sein Gesicht zugeschnitten. Wie bei einem Porträt sind Kopf und Gesicht mittig, oben bleibt etwas Luft, unten ist der Kragen angeschnitten. So ist das Gesicht auch im kleinen Kreis gut erkennbar. Das gilt für alle Seiten mit Autorenzeile, weil alle dieselbe Datei verwenden.

### 43. «Warum ScaleZ»: richtiges Foto von Kevin
Im Bereich «Warum ScaleZ» stand unter «Kevin Kigle» ein Porträt im Anzug. Laut Kunde ist das nicht Kevin. Jetzt steht dort das Frontal-Foto von Kevin im schwarzen Pullover (`team-kevin-frontal-720.webp`, auf dem Handy die 480er-Version).
- Gilt für die vier Fachbereiche und die Seite Fachkräfte › Ablauf.

### 44. Über uns: richtiges Foto von Kevin im Team
Im Team-Bereich auf «Über uns» stand unter Kevin Kigle noch das Anzug-Porträt. Jetzt steht dort das Frontal-Foto von Kevin, quadratisch zugeschnitten wie das Foto von Max (`assets/images/kevin-kigle-frontal-quadrat-720.webp`). Das Anzug-Porträt `kevin-kigle-portrait-gross-900.webp` wird auf keiner Seite des neuen Designs mehr verwendet.

### 45. Autorenfoto von Kevin: wieder weiter gefasst
Der enge Zuschnitt aus Eintrag 42 war zu nah und wurde dabei vergrössert, dadurch wirkte er unscharf. Jetzt ist es ein klassischer Porträt-Ausschnitt: ganzer Kopf mit etwas Luft darüber, Schultern und Kragen sichtbar, Gesicht mittig. Das Bild wird nur verkleinert, nie vergrössert, und bleibt dadurch scharf. Gilt für alle Autorenzeilen mit Kevin (`autor-kevin-frontal-320.webp`).

### 46. Autorenfoto von Kevin: ruhiger Sand-Hintergrund
Im kleinen Foto der Autorenzeile ist Kevin freigestellt. Der Bürohintergrund ist durch eine einheitliche, dunklere Sandfarbe (#cfc6ba) ersetzt, damit das Gesicht besser zur Geltung kommt. Die Freistellung ist mit der Bilderkennung von macOS gemacht, Haare und Kragen sind sauber.
- Nur dieses Bild ist geändert (`autor-kevin-frontal-320.webp`). Die anderen Fotos von Kevin behalten ihren Hintergrund.

### 47. Berufe: Legende der Abschlüsse ruhiger und unten
Gilt für alle vier Fachbereiche.
- Die Leiste mit den Erklärungen stand über den Karten. Jetzt steht sie als eigenes, helles Feld ganz unten unter allen Sparten, mit dem Titel «Abschlüsse».
- Sie erklärt nur noch die fünf Abschlüsse: EFZ (Lehre), Fachausweis und Diplom (eidgenössisch), HF (Höhere Fachschule) und FH (Fachhochschule oder Uni). «Erfahrung», «HF oder FH» und «Kader» erklären sich selbst und sind aus der Legende entfernt. Die Marken an den Berufen bleiben unverändert.
- Auf dem Handy stehen die Einträge untereinander.

### 48. Lohn: leichte orange Akzente und neue Tipp-Karte
Gilt für alle vier Fachbereiche.
- **Marktlohn nach Funktion:** Es gibt jetzt ganz leichte orange Akzente:
  - Der Median-Punkt ist orange, auch in der Legende.
  - Vor jeder Lohnklasse («Mit Lehre», «Mit Weiterbildung» usw.) steht ein kurzer oranger Strich, unter dem Titel ein feiner oranger Strich.
  - Beim Drüberfahren mit der Maus bekommt eine Zeile einen kaum sichtbaren Orange-Ton.
  - Zahlen, Balken und Texte sind unverändert.
- **«Was bewegt deinen Lohn am stärksten?» und «Wie hilft dir ScaleZ beim Lohn?»:**
  - Statt zwei ungleicher Kästen (hell und schwarz) gibt es eine weisse Karte mit zwei gleich gebauten Spalten.
  - Jede Spalte hat eine kleine orange Überzeile («01 · Gut zu wissen», «02 · Unsere Hilfe»), einen Titel und einen Text.
  - Darunter liegt über die ganze Breite ein heller Fuss mit dem Satz «Wir sagen dir, was für dich realistisch ist.» und dem Knopf «Termin buchen».
  - Auf dem Handy stehen die Spalten untereinander, und der Knopf ist breit.
  - Die Texte sind unverändert.

### 49. Ratgeber verfeinert, ✕ und ✓ in der Leistung gleich
Gilt für alle vier Fachbereiche.
- **Ratgeber:** Die Idee bleibt, nur die Optik ist ruhiger und stimmiger.
  - Die Einleitung hat jetzt den orangen Strich wie alle anderen Bereiche: «**Weiterlesen.** Artikel aus unserem Ratgeber, passend zu deinem Fachbereich.»
  - Die drei Spalten sind gleich breit, die Trennlinien stehen genau in der Mitte.
  - Die grossen Ziffern 01–03 sind heller und werden beim Drüberfahren orange.
  - Die Texte sind linksbündig, es gibt keine Lücken mehr durch Blocksatz.
  - Unten in jeder Spalte steht «Artikel lesen →».
  - Auf dem Handy trennen feine Linien die Artikel.
- **Unsere Leistung:** Die ✕ bei «Allein suchen» und die ✓ bei «Mit ScaleZ» sind jetzt identisch: gleich grosser oranger Kreis, weisses Zeichen, gleiche Grösse.
- **Autorenzeile:** Sie ist auf dem Handy linksbündig, ohne Lücken im Text.

### 50. Berufe: Sparten-Bilder laden auch in der GitHub-Vorschau
Auf modern99.github.io/scalez-2 fehlten die Hintergrundbilder von Hochbau, Tiefbau, Planung und Architektur sowie Immobilien. Die Karten waren dort nur schwarz. Der Grund: Der Bildpfad stand im HTML und zeigte aus dem Unterordner «scalez-2» hinaus. Jetzt stehen die Pfade in `design-sand.css`, wie bei den anderen Hintergrundbildern. So laden sie lokal, in der GitHub-Vorschau und später auf der echten Domain. Die Optik ist unverändert.

### 51. Gebäudetechnik: Berufe neu sortiert, Bild für Gebäudeautomation
Nur auf der Seite Gebäudetechnik, nach Vorgabe der Geschäftsleitung.
- **Heizung, Lüftung, Klima, Sanitär (8):** Installateur Heizung, Lüftung, Klima, Sanitär (ersetzt Heizungs- und Sanitärinstallateur; Lüftungsanlagenbauer und Kältesystem-Monteur entfallen), Bauleitender Monteur, Chefmonteur Heizung, Lüftung, Klima, Sanitär, Servicetechniker HLK, Sanitär und Wärmepumpen, Energieberater Gebäude, Projektleiter Gebäudetechnik, Leitung Montage und Service, Team-, Abteilungs- und Bereichsleiter.
- **Elektro (9):** Montage-Elektriker, Elektroinstallateur, Elektroplaner, Servicetechniker Elektro, Bauleitender Monteur Elektro, Chefmonteur Elektro, Projektleiter Elektro, Elektroprojektleiter Installation und Sicherheit, Team-, Abteilungs- und Bereichsleiter. Telematiker, Sicherheitsexperte und Abteilungsleitung Elektro entfallen.
- **Gebäudeautomation und Sicherheit (7):** Gebäudetechnikplaner Heizung, Lüftung, Klima oder Sanitär, Servicetechniker Inbetriebnahme und Brandmeldeanlagen, Gebäudetechniker HF, Projektleiter Planung Gebäudetechnik, Projektleiter Gebäudeautomation, Team-, Abteilungs- und Bereichsleiter, Leiter Gebäudeautomation. Diese Karte hat jetzt ein Hintergrundbild (Pexels 19701594, vernetzte Smart-Home-Geräte).
- **Verkauf (6):** Heisst nicht mehr «Planung und Verkauf». Ingenieur Gebäudetechnik entfällt. Die Planungsberufe sind in die passenden Sparten verteilt (Elektroplaner → Elektro, Energieberater → HLKS, Gebäudetechniker HF und Projektleitung Planung → Gebäudeautomation). Neuer Karriereweg im Verkauf: Technischer Innendienst, Technischer Berater Aussendienst, Verkaufsingenieur, Key Account Manager, Team-, Abteilungs- und Bereichsleiter, Verkaufsleiter.
- Die Einleitung sagt jetzt «Vom Installateur bis zur Bereichsleitung» und nennt die vierte Sparte «Verkauf».

### 52. Gebäudetechnik: Bilder für alle Sparten und neues Hauptbild
- **Berufe:** Alle vier Karten haben jetzt ein Hintergrundbild wie bei Bauwesen.
  - Heizung, Lüftung, Klima, Sanitär: Monteur an einer Heizung (Pexels 7859953)
  - Elektro: Elektroverteilung (Pexels 257736)
  - Gebäudeautomation und Sicherheit: vernetzte Smart-Home-Geräte (Pexels 18136105). Es ersetzt das Bild aus Eintrag 51.
  - Verkauf: Handschlag nach einem Gespräch am Tisch (Pexels 7691709). Dieses Bild hat Claude selbst ausgewählt.
- **Hauptbild oben:** Gebäudetechnik zeigt jetzt einen Technikraum in einer Tiefgarage mit Lüftungskanälen und Klimagerät (Pexels 31462219). Es ersetzt die Klimageräte. Die alten Bilddateien bleiben im Ordner, werden aber nicht mehr verwendet.

### 53. Gebäudetechnik: Projektleiter zusammengefasst, Verkauf-Bild ausgerichtet
- **Elektro (jetzt 8):** «Projektleiter Elektro / Elektroprojektleiter Installation und Sicherheit» ist eine Zeile. Die Karte ist jetzt gleich lang wie Heizung, Lüftung, Klima, Sanitär.
- **Gebäudeautomation und Sicherheit (jetzt 6):** «Projektleiter Gebäudeautomation / Gebäudetechnik» ist eine Zeile mit «Fachausweis, HF oder FH». Die Karte ist gleich lang wie Verkauf.
- **Verkauf:** Das Bild ist so verschoben, dass der Handschlag in der Mitte des Kopfs steht und die Frau im Hintergrund kaum zu sehen ist. Auf dem Handy ist es dafür etwas näher herangezoomt.

### 54. Industrie und Technik sowie Finance: Berufe wie Bauwesen und Gebäudetechnik
Jetzt sehen alle vier Fachbereiche bei Berufe gleich aus.
- **Bilder:** Jede Sparte hat ein Hintergrundbild im Kopf der Karte. Claude hat sie selbst auf Pexels ausgewählt:
  - Industrie und Technik: Automation (Roboterarm, Pexels 16544056), Mechanik und Produktion (Fräsmaschine, 8865189), Konstruktion und Entwicklung (Konstrukteur am CAD, 19895882), Service und Inbetriebnahme (Techniker an einer Anlage, 38291059)
  - Finance: Rechnungswesen (Belege und Rechner, 7680736), Treuhand (Beratung am Tisch, 8112178), Steuern und Revision (Unterlagen und Rechner, 8297030), Controlling und Führung (Auswertung am Laptop, 7109314)
- **Gleich lange Listen:** Wie bei den anderen Seiten ist pro Reihe die Anzahl gleich (Industrie 7/7/7/7, Finance 6/6/6/6).
  - Jede Sparte hat neu «Team-, Abteilungs- und Bereichsleiter» als Kaderstufe.
  - Industrie: «Automatiker / Automatikmonteur» und «Systemtechniker HF / Elektrotechniker HF» sind je eine Zeile. Die Projektleitungen sind nicht mehr «Kader», sondern «HF oder FH», wie bei Bauwesen festgelegt.
  - Finance: Controlling beginnt neu mit «Junior Controller».
- Die Einleitung von Industrie und Technik sagt jetzt «Von der Lehre bis zur Bereichsleitung».

### 55. Keine Übersichtsseite «Alle Fachbereiche» mehr
Für Fachkräfte und für Unternehmen gibt es keine eigene Seite mehr, die alle Fachbereiche zeigt.
- **Menü:** Unter «Fachbereiche» steht nur noch die Liste der vier Bereiche. Der Eintrag «Alle Fachbereiche» ganz unten ist weg, auf allen 71 Seiten mit diesem Menü.
- **Brotkrümel:** Auf den acht Fachbereich-Seiten heisst er jetzt «Start / Fachkräfte / Bauwesen» bzw. «Start / Unternehmen / …», ohne «Fachbereiche» dazwischen. Die Angaben für Google (BreadcrumbList) sind gleich angepasst.
- **Knöpfe:** «Alle Fachbereiche im Überblick» auf der Startseite und auf «Für Fachkräfte» ist entfernt, ebenso der Knopf «Fachbereiche» auf «Für Unternehmen». Die Karten der vier Bereiche bleiben.
- Auf «Leistungen» für Unternehmen ist «Fachbereichen» im Einleitungstext kein Link mehr.
- **Alte Adressen:** `/fachkraefte/fachbereiche/` leitet jetzt auf «Für Fachkräfte» weiter, `/unternehmen/fachbereiche/` auf «Für Unternehmen». So führen alte Links und Lesezeichen nicht ins Leere. Die Seiten sind für Google auf noindex gesetzt.
- Die Modul-Bibliotheken sind unverändert.

### 56. Fachkräfte › Ablauf mit ScaleZ: komplett neu
Die Seite ist neu aufgebaut, mit den gleichen Bausteinen wie die Fachbereich-Seiten (roter Faden: oranger Strich vor jeder Einleitung, gleicher Hero, gleiches Abschluss-Band).
1. **Hero mit Bild:** Zwei Fachkräfte an einer Anlage, abgedunkelt, weisse Schrift. Titel «So läuft dein Jobwechsel mit ScaleZ.», längere Einleitung, Knöpfe «Termin buchen» und «Lebenslauf hochladen».
2. **Auf einen Blick:** Vier weisse Kacheln: 5 Schritte, CHF 0, 100 % diskret, 2 Arbeitstage bis zur Antwort.
3. **Fünf Schritte:** Links Titel, Einleitung und Foto von Kevin am Telefon. Das Foto bleibt beim Scrollen stehen und ist auf dem Handy ausgeblendet. Rechts ein Zeitstrahl: Eine orange Linie verbindet die nummerierten Schritte. Jeder Schritt ist eine Karte mit «Das machen wir» und «Das machst du».
4. **Kosten und Diskretion:** Zwei gleich gebaute dunkle Karten, «Nichts.» und «Nein.», mit je zwei Punkten und orangem ✓.
5. **Wer dich begleitet:** Text links, Porträts von Kevin und Max rechts.
6. **FAQ:** Gleiche vier Fragen. Der Knopf «Alle Fragen für Fachkräfte» ist jetzt ein Link in der Einleitung. Die Autorenzeile ist auf den 16.12.2026 datiert.
7. **Abschluss:** Das gleiche kompakte Band wie auf den Fachbereich-Seiten: «Starte mit Schritt 1.»
- **Texte:** Sie stammen aus der bisherigen Seite. Ergänzt sind nur Sätze, die schon anderswo auf der Website stehen (z. B. «auch Stellen, die nie ausgeschrieben werden», «kein Motivationsschreiben nötig»).
- **Entfernt:** Die Animationen der alten Module sind weg (Treppe, Vollbild-Abschluss).

### 57. Ablauf: neue Reihenfolge und Überschriften als Fragen
- **Neue Reihenfolge:** Hero, Fünf Schritte, Auf einen Blick, Kosten und Diskretion, Wer dich begleitet, «Starte mit Schritt 1.», FAQ.
- **Fünf Schritte:** Die Überschrift heisst jetzt «Wie läuft ein Jobwechsel bei ScaleZ ab?». Die Einleitung beginnt mit «**In fünf Schritten zu deinem neuen Job.**»
- **Auf einen Blick:** Die Überschrift heisst jetzt «Was erwartet dich bei ScaleZ?». Die Einleitung beginnt mit «**Das Wichtigste auf einen Blick.**»

### 58. Ablauf: neues Bild ganz oben
Das Hauptbild der Seite «Ablauf mit ScaleZ» ist jetzt das von der Geschäftsleitung gewählte Foto: Menschen in Bewegung, verwischt (Pexels 33289065). Es ersetzt die zwei Fachkräfte an der Anlage. Wie bei den Fachbereichen ist es abgedunkelt, die Schrift ist weiss. Dateien: `hero-fk-ablauf-2000.webp` und `-1000.webp`.

### 59. Startseite: neues grosses Anfangsbild
- **Bild:** Ganz oben auf der Startseite steht jetzt das gleiche Bild wie auf «Ablauf mit ScaleZ»: Menschen in Bewegung, verwischt (Pexels 33289065). Es ersetzt das Foto von Kevin und Max hinter der Jobsuche.
- **Technik:** Die Dateinamen (`assets/legacy/startseite/images/hero-team-*.webp`) bleiben gleich, weil das Skript der Startseite sie so lädt. Nur der Inhalt ist neu. Die Bildbeschreibung für Screenreader lautet jetzt «Menschen unterwegs in einem Bürogebäude».
- **Zurück zum Teamfoto:** Die bisherigen Dateien liegen in `docs/backup/startseite/hero-kevin-max/`. Zurückkopieren genügt.

### 60. Startseite: Bild voll im Hintergrund, neuer Titel
- **Bild:** Das Anfangsbild läuft nicht mehr nach links in den Sand aus, Unschärfe-Maske und heller Verlauf sind weg. Das Foto füllt jetzt den ganzen oberen Bereich, auch auf dem Handy. Es ist gleichmässig abgedunkelt (links etwas stärker), damit die Schrift gut lesbar ist.
- **Schrift:** Der Titel ist weiss, «DIE LEUTE,» bleibt orange. Die Suchkarte bleibt weiss.
- **Titel:** «Wir finden die Leute, die keiner findet.» wird zu «**Wir kennen die Leute, die keiner findet.**», damit «finden» nicht zweimal vorkommt.
- **Zurücknehmen:** Abschnitt 36 in `design-sand.css` löschen.

### 61. Startseite: Anfangsbereich neu angeordnet
- **Aufbau Desktop:** Die Suchkarte (Job finden / Fachkräfte finden) steht jetzt rechts. Der Titel steht unten links und ist grösser. Darüber sitzt ein kurzer oranger Strich, wie bei den anderen Seiten (roter Faden).
- **Suchkarte:** Sie ist jetzt dunkel und leicht durchsichtig (Glas-Effekt) und passt so zum abgedunkelten Bild. Oben links trägt sie einen orangen Strich, aktiv ist ein weisser Schalter. Die Felder sind dunkel mit weisser Schrift, beim Darüberfahren bekommen sie einen orangen Rand. Der Knopf «Jobs anzeigen» bzw. «Fachkräfte anfragen» bleibt orange, «Lebenslauf senden» ist orange unterstrichen.
- **Auswahllisten (Branche, Umkreis):** Sie sind ebenfalls dunkel. Auf dem Desktop öffnen sie sich links neben der Karte, damit sie nicht aus dem Bildschirm ragen.
- **Handy:** Titel oben, Karte darunter, im gleichen dunklen Stil.
- **Zurücknehmen:** Abschnitt 37 in `design-sand.css` löschen.

### 62. Startseite: Titel und Suchkarte in der Mitte des Bildes
- Titel und Suchkarte sitzen auf dem Desktop jetzt vertikal mittig im Anfangsbild statt unten am Rand. Titel und Karte stehen auf gleicher Höhe zueinander. Handy unverändert.
- **Zurücknehmen:** Block «37b» in `design-sand.css` löschen.

### 63. Startseite: orange Striche auf einer Flucht
- Der orange Strich über dem Titel und der orange Strich oben an der Suchkarte stehen jetzt exakt auf derselben Höhe. Titel und Karte beginnen oben bündig, beide zusammen bleiben mittig im Bild. Geprüft bei 1024, 1280, 1440 und 1920 px Breite: kein Pixel Versatz. Handy unverändert.
- **Zurücknehmen:** Block «37c» in `design-sand.css` löschen.

### 64. Ratgeber für Fachkräfte: komplett neu gestaltet
Seite `/fachkraefte/ratgeber/`, gleiche Bausteine wie die neue Ablauf-Seite. Der rote Faden ist ein kurzer oranger Strich vor jeder Dachzeile und oben an jeder Karte.
- **Hero:** Neues Foto (Handschlag am Schreibtisch, Pexels 5673488), abgedunkelt, weisse Schrift. Dachzeile «Ratgeber für Fachkräfte», Titel «Lohn, Bewerbung, Kündigung und Karriere.». Das Laufband ist weg, stattdessen drei Haken: Kostenlose Vorlagen, Ohne Anmeldung, Schweizer Recht und Löhne.
- **Schnell finden:** Titel «Wobei können wir dir helfen?». Vier nummerierte Kacheln (01–04), die ganze Kachel ist klickbar. Beim Darüberfahren erscheinen ein oranger Rand und ein leichtes Anheben.
- **Vorlagen:** Titel «Welche Vorlagen gibt es kostenlos?», Dachzeile «Erst geben, dann fragen». Drei weisse Karten mit grosser Nummer, Format-Pille (Word/PDF) und «Download folgt».
- **Kündigung:** Neu eine dunkle Sektion. Links stehen Titel «Welche Kündigungsfrist habe ich?», Erklärung und Quellen. Rechts steht die Tabelle neu gestaltet: Jede Frist hat einen orangen Balken, der ihre Länge zeigt (7 Tage bis 3 Monate). Darunter folgt ein Link zur Vorlage Kündigungsschreiben.
- **Alle Beiträge:** Titel «Welche Ratgeber gibt es zu Lohn und Karriere?». Die Kategorien sind Pillen mit Anzahl. Pro Kategorie gibt es eine Zeile: links der Name mit Anzahl (bleibt beim Scrollen stehen), rechts die Karten. Drei Beiträge haben ein Bild (Gebäudetechnik, Bau, Lohnverhandlung). Jede Karte zeigt «Artikel folgt», denn die Artikel gibt es noch nicht.
- **Termin:** Dunkle Leiste «Lieber direkt fragen? 15 Minuten, kostenlos und unverbindlich» mit Knopf «Termin buchen». Danach folgen Autorenzeile (Datum 16.12.2026) und Abschluss mit Kevin, unverändert.
- **Unverändert:** Alle Texte, Quellen und Sprungmarken (z. B. `#vorlagen`, `#beitrag-loehne-bau`) bleiben gleich, die Startseite verlinkt darauf.
- **Zurücknehmen:** Abschnitt 38 in `design-sand.css` löschen, `fachkraefte/ratgeber/index.html` aus Git zurückholen.

### 65. Ratgeber: Bild beim Bewerbungsgespräch, Abschluss wie auf den anderen Seiten
- **Bild:** Der Beitrag «Das Bewerbungsgespräch» hat jetzt auch ein Bild (Gesprächssituation mit Notizblock, Pexels 7176026). So sehen beide Bewerbungs-Karten gleich aus.
- **«Lieber direkt fragen?» entfernt:** Die dunkle Leiste unter den Beiträgen ist weg, damit es nicht doppelt wird.
- **Abschluss:** «Bereit für den nächsten Schritt?» nutzt jetzt den gleichen Block wie Ablauf und Fachbereiche: eine dunkle Karte mit Kevin, Text und den Knöpfen «Termin buchen» und «Lebenslauf hochladen». Der alte, bildschirmhohe Kontakt-Block ist ersetzt.
- **Reihenfolge:** Wobei können wir dir helfen? → Welche Vorlagen gibt es kostenlos? → Welche Kündigungsfrist habe ich? → Welche Ratgeber gibt es zu Lohn und Karriere? → Bereit für den nächsten Schritt?

### 66. Bewertungen für Fachkräfte: komplett neu gestaltet
Seite `/fachkraefte/bewertungen/`, gleiche Bausteine wie Ablauf und Ratgeber (oranger Strich vor jeder Dachzeile und oben an jeder Karte).
- **Hero:** Neues Foto (drei lachende Kolleginnen im Büro, Pexels 6457579), abgedunkelt. Titel «Was Fachkräfte über ScaleZ sagen.», Knöpfe «Bewertungen lesen» und «Termin buchen». Rechts steht die Google-Note 5,0 als Glaskarte mit orangen Sternen und dem Link zu Google. Das Laufband ist weg.
- **Auf einen Blick (neu):** Titel «Wie zufrieden sind Fachkräfte mit ScaleZ?» mit vier Kacheln: 5,0 Gesamtnote, 12 Bewertungen mit fünf Sternen, Texte 1:1 von Google, jede Bewertung bekommt eine Antwort.
- **Bewertungen:** Die Karten liegen jetzt alle sichtbar in einem Raster mit drei Spalten, statt im seitlichen Slider. Die erste Bewertung (Ali Aitouny) ist gross und dunkel mit orangem Anführungszeichen. Jede Karte hat orange Sterne, ein oranges Initial und den Vermerk «Google-Bewertung». Bei gekürzten Texten steht «Ganz auf Google lesen». Alle Texte bleiben 1:1.
- **Wie kommen die Bewertungen zustande?:** Links stehen Erklärung, drei Haken und die Knöpfe «Eigene Bewertung schreiben» und «Mehr zum Ablauf». Rechts sind die Fotos von Kevin und Max, denn Max wird in vielen Bewertungen genannt.
- **Abschluss:** «Willst du die nächste Geschichte sein?» bleibt als Titel, im gleichen Block wie auf Ablauf, Ratgeber und Fachbereichen: dunkle Karte mit Kevin, «Termin buchen» und «Lebenslauf hochladen».
- **Zurücknehmen:** Abschnitt 39 in `design-sand.css` löschen, `fachkraefte/bewertungen/index.html` aus Git zurückholen.

### 67. Bewertungen: neues Hero-Bild, 13 Bewertungen, Volltext Fabi Sch
- **Hero-Bild:** Neues Foto mit einem Team, das am Besprechungstisch jubelt (Pexels 7988237). Es ist abgedunkelt, Schrift weiss.
- **Anzahl:** Die Kachel heisst jetzt «13 Bewertungen auf Google, alle mit fünf Sternen». Vorher stand «12 Bewertungen auf dieser Seite».
- **Fabi Sch:** Die Bewertung steht jetzt im ganzen Wortlaut, in drei Absätzen. «Ganz auf Google lesen» entfällt bei dieser Karte.
- **Offen:** Auf der Seite stehen weiterhin 12 Bewertungen. Der Text der 13. Bewertung fehlt noch.

### 68. Bewertungen: 13. Bewertung (SPF) ergänzt
- Neue Karte für SPF: fünf Sterne, ohne Text, mit dem Hinweis «Fünf Sterne, ohne Text.». Damit stehen alle 13 Google-Bewertungen auf der Seite.

### 69. Bewertungen: anderes Hero-Bild
- Das Hero-Bild ist jetzt ein Team mit Daumen hoch am Laptop (Pexels 3931870). Es ist abgedunkelt, Schrift weiss. Der Bildausschnitt sitzt so, dass die Gesichter sichtbar sind.

### 70. FAQ für Fachkräfte: komplett neu gestaltet
Seite `/fachkraefte/faq/`, gleiche Bausteine wie Ablauf, Ratgeber und Bewertungen. Der rote Faden ist ein kurzer oranger Strich vor jeder Dachzeile, an jeder Kachel und unter jedem Thema.
- **Hero:** Neues Foto (Berater mit Headset am Telefon, Pexels 8867431), abgedunkelt. Dachzeile «FAQ für Fachkräfte», Titel «Häufige Fragen von Fachkräften.», Knöpfe «Zu den Fragen» und «Termin buchen». Statt des Laufbands stehen drei Haken da: 16 Antworten, die fünf Themen, Quellen zu Recht und Lohn.
- **Übersicht «Welche Fragen hast du?»:** Fünf nummerierte Kacheln (Kosten, Diskretion, Ablauf, Lohn, Kündigung) mit kurzer Beschreibung und Anzahl Fragen. Ein Klick springt zum Thema. Auf dem Handy sind es kompakte Zeilen.
- **Alle Fragen:** Links steht die Themen-Navigation, sie bleibt beim Scrollen stehen. Darunter steht eine dunkle Karte «Frage nicht dabei? Termin buchen». Rechts folgen die fünf Themen nacheinander, jedes mit Nummer, Titel, Anzahl Fragen und einer Linie mit orangem Anfang.
- **Fragen:** Jede Frage ist eine weisse Zeile mit Plus-Kreis. Geöffnet wird der Kreis orange (×), und links erscheint ein oranger Strich. Es ist immer nur eine Antwort pro Thema offen. «Mehr zum Ablauf» und «Löhne nach Fachbereich» (als Pillen) bleiben.
- **Entfernt:** Die Zeile «Deine Frage war nicht dabei?» unter den Fragen, weil der Abschluss das übernimmt.
- **Abschluss:** «Noch Fragen? Frag uns direkt.» im gleichen Block wie auf den anderen Seiten: dunkle Karte mit Kevin, «Termin buchen» und «Lebenslauf hochladen».
- **Unverändert:** Alle Fragen und Antworten (1:1, auch im JSON-LD), Quellen, Sprungmarken (`#fragen-kosten` usw.).
- **Zurücknehmen:** Abschnitt 40 in `design-sand.css` löschen, `fachkraefte/faq/index.html` aus Git zurückholen.

### 71. Fachkräfte-Übersicht: komplett neu gestaltet
Seite `/fachkraefte/`, die Einstiegsseite für Fachkräfte. Sie fügt die besten Bausteine der neuen Seiten zusammen (Ablauf, Ratgeber, Bewertungen, FAQ). Der rote Faden ist ein oranger Strich vor jeder Dachzeile und an jeder Karte. Die Reihenfolge folgt der Logik der Seite: Was wir tun → In welchen Feldern → Wie es abläuft → Welche Jobs offen sind → Alles rund um den Wechsel → Fragen → Gespräch.
- **Hero:** Neues Foto (Handschlag im Büro, Pexels 5439381), abgedunkelt. Dachzeile «ScaleZ für Fachkräfte», Titel «Dein Headhunter für den nächsten Schritt.», Knöpfe «Lebenslauf hochladen» und «Offene Jobs ansehen». Statt des Laufbands stehen drei Haken: Kostenlos für dich, Dein Chef erfährt nichts, Rückmeldung innert 2 Arbeitstagen.
- **Was macht ScaleZ für dich?:** Vier weisse Kacheln wie auf der Ablauf-Seite (Gratis, 2 Tage, 4 Fachbereiche, 5 Schritte).
- **Wähle dein Feld. Wir kennen es.:** Vier Bildkarten mit den Fotos der Fachbereich-Seiten. Jede zeigt Schwerpunkte als Pillen, Name, Kurztext und Link. Beim Darüberfahren hebt sich die Karte an und das Bild zoomt leicht.
- **Wie läuft ein Jobwechsel bei ScaleZ ab? (neu):** Die fünf Schritte als Zeitstrahl mit oranger Linie (auf dem Handy senkrecht) und der Knopf «Ganzen Ablauf ansehen». Die Texte sind Kurzfassungen der Ablauf-Seite.
- **Aktuelle Jobs:** Inhalt unverändert (automatisch eingefügt). Neu stehen ein oranger Strich vor dem Titel und die Stellen als weisse Karten mit orangem Pfeil.
- **Alles, was du für deinen Jobwechsel brauchst.:** Acht nummerierte Kacheln wie «Schnell finden» im Ratgeber. Korrektur: «Lebenslauf hochladen» führt jetzt auf die Bewerben-Seite statt auf Kontakt.
- **FAQ:** Links Titel und Knopf «Alle Fragen und Antworten», rechts die vier Fragen im Stil der neuen FAQ-Seite. Die Texte sind unverändert.
- **Abschluss:** «Lieber gleich mit einem Menschen reden?» im gleichen Block wie auf allen anderen Seiten.
- **Zurücknehmen:** Abschnitt 41 in `design-sand.css` löschen, `fachkraefte/index.html` aus Git zurückholen.

### 72. Fachkräfte-Übersicht: neue Reihenfolge, einheitliche Tafeln, dezentere Haken
- **Reihenfolge:** Hero → Was macht ScaleZ für dich? → Alles, was du für deinen Jobwechsel brauchst → Fachbereiche → Ablauf → Aktuelle Jobs → «Lieber gleich mit einem Menschen reden?» → Häufige Fragen (jetzt ganz unten, mit Autorenzeile).
- **Leistung und Wechsel einheitlich:** Beide Bereiche stehen direkt untereinander, ohne Trennlinie dazwischen. Beide sind jetzt je eine weisse Tafel mit Zellen und feinen Trennlinien, statt vieler Einzelkarten. Oben stehen die vier Zahlen, darunter die acht Links. Beim Darüberfahren wird die Link-Zelle leicht sandfarben und der Pfeil orange. Auf dem Handy stehen die Zellen untereinander in derselben Tafel.
- **Haken im Hero dezenter:** Die drei Haken (Kostenlos für dich, Dein Chef erfährt nichts, Rückmeldung innert 2 Arbeitstagen) sind kleiner. Der Kreis ist nur noch blass orange mit feiner Kontur statt voll orange, der Text etwas leiser. Unten hat der Hero mehr Luft.

### 73. Unternehmen › Leistungen: komplett neu gestaltet
Seite `/unternehmen/leistungen/`. Sie hat jetzt denselben Stil wie die neuen Fachkräfte-Seiten: Hero mit Bild, orange Striche vor jeder Dachzeile, weisse Tafeln und derselbe Abschluss. Alle Texte sind 1:1 übernommen (Ansprache «Sie»), ebenso das JSON-LD. Neu formuliert sind nur die Dachzeilen, die drei Haken im Hero, die Bezeichnungen auf den Modell-Karten und ein Satz im Abschluss (aus dem Text zur Markteinschätzung).
- **Hero:** Neues Foto (Beratungsgespräch im Büro, Pexels 8730006), abgedunkelt. Dachzeile «Leistungen für Unternehmen», gleicher Titel und Text. Knöpfe «Kostenlose Markteinschätzung» und «Modelle vergleichen» (springt zur Tabelle). Dazu drei dezente Haken: Nur Festanstellungen, 1 bis 3 geprüfte Kandidaten, Bewilligt vom AWA Kanton Zürich. Das Laufband entfällt.
- **Das Wichtigste in Kürze:** Die fünf Punkte stehen nummeriert in einer weissen Tafel.
- **Welche Modelle bietet ScaleZ an?:** Zwei Karten nebeneinander: links «Suchmandat» dunkel als Schwerpunkt, rechts «Vermittlung auf Erfolgsbasis» weiss. Darunter «Welches Modell passt zu Ihrer Stelle?», rechts die beiden Kriterien mit orangem Rand.
- **Die beiden Modelle auf einen Blick:** Die Tabelle steht in einer weissen Tafel, die Spalte Suchmandat ist leicht getönt und hat einen orangen Strich. Auf dem Handy wird jede Zeile ein Block mit beiden Modellen untereinander, ohne seitliches Scrollen.
- **Was ist in jeder Suche enthalten?:** Die sechs Leistungen stehen als Zeitstrahl mit oranger Linie wie beim Ablauf für Fachkräfte. Links ist ein Foto von Max, das beim Scrollen stehen bleibt.
- **Kostenlose Markteinschätzung:** Dunkler Bereich mit Knopf «Markteinschätzung anfordern», rechts die drei Lohnreports als Zeilen mit orangem Pfeil.
- **Kosten und Bewilligung:** Zwei weisse Karten nebeneinander.
- **Abschluss:** «Kostenlose Markteinschätzung anfordern» mit Max, gleicher Block wie auf allen neuen Seiten. Er steht jetzt vor den Fragen.
- **FAQ:** Ganz unten, im Stil der FAQ-Seite (links Titel, rechts die drei Fragen). Die Texte sind unverändert.
- **Zurücknehmen:** Abschnitt 42 in `design-sand.css` löschen, `unternehmen/leistungen/index.html` aus Git zurückholen, `hero-un-leistungen-*.webp` löschen.

### 74. Unternehmen › Leistungen: weniger Text oben, Entscheidungshilfe, Tabelle und Bild überarbeitet
- **Hero:** Nur noch Titel, Knöpfe und die drei Haken. Die beiden Einleitungstexte stehen jetzt in «Das Wichtigste in Kürze».
- **Das Wichtigste in Kürze:** Links stehen Titel und Einleitung (der Satz «Keine Temporärstellen …» mit orangem Rand hervorgehoben), rechts die fünf Punkte untereinander in einer Tafel.
- **Welches Modell passt zu Ihrer Stelle?:** Nicht mehr in einer weissen Box. Oben stehen Titel und Text nebeneinander, darunter zwei Karten im Stil der Modellkarten: «Suchmandat» dunkel, «Erfolgsbasis» weiss, mit den Kriterien (Wortlaut unverändert).
- **Die beiden Modelle auf einen Blick:** Neue Tabelle. Die Merkmale stehen links auf Sand, die Spalte Suchmandat ist dunkel wie die Modellkarte und die Spalte Erfolgsbasis weiss. Beide Spalten sind gleich breit und haben oben die Kurzbezeichnungen («Unser Schwerpunkt», «Nur bei Erfolg»). Auf dem Handy steht je Merkmal ein Block, Suchmandat darin als dunkles Feld.
- **Was ist in jeder Suche enthalten?:** Der Titel steht über die volle Breite. Das Foto von Max ist enger zugeschnitten (weniger Decke, Max im Mittelpunkt), grösser und steht mittig neben dem Zeitstrahl.

### 75. Unternehmen › Leistungen: Fluchtung im «Wichtigsten in Kürze», Empfehlung nach unten
- **Das Wichtigste in Kürze:** Die rechte Tafel mit den fünf Punkten beginnt genau auf Höhe des orangen Strichs der Dachzeile und endet genau mit dem letzten Text links. Der Einleitungstext ist etwas grösser, die Zeilen der Tafel sind kompakter.
- **Welches Modell passt zu Ihrer Stelle?:** Oben steht nur noch der Titel, darunter die beiden Karten. Der Text «Für die meisten Positionen empfehlen wir das Suchmandat …» steht jetzt ganz unten unter den Karten, mit orangem Strich links.

### 76. Unternehmen › Fachbereiche (Bauwesen, Gebäudetechnik, Industrie & Technik, Finanzwesen): komplett neu gestaltet
Die vier Fachbereich-Seiten für Unternehmen haben jetzt denselben Aufbau und Stil wie die Fachkräfte-Fachbereiche und die neue Leistungen-Seite, in der Ansprache «Sie». Der rote Faden: Wen wir für Sie finden → Wie wir arbeiten → Offene Mandate → Löhne → Weiterlesen → Gespräch. Laufband und Vollbild-Abschluss entfallen.
- **Hero:** Foto des Fachbereichs (Baukräne, Klimageräte, Schaltanlage, Handelsbildschirm), abgedunkelt. Dachzeile «Fachbereich für Unternehmen», Titel und Text wie bisher. Knöpfe «Kostenlose Markteinschätzung» und «Offene Mandate ansehen». Drei dezente Haken: Nur Festanstellungen, 1 bis 3 geprüfte Kandidaten, Markteinschätzung in 48 Stunden.
- **Welche Fachkräfte finden wir für Sie? (neu auf diesen Seiten):** Die vier Sparten mit Bild und allen Berufen, 1:1 von der Fachkräfte-Seite des gleichen Fachbereichs (gleiche Fakten), mit Abschluss-Legende.
- **Wie arbeitet ScaleZ für Sie? (neu):** Eine weisse Tafel mit vier Zahlen (Festanstellung, 1 bis 3 Kandidaten, 3 Monate Suchfrist mit Rückerstattung, 48 Stunden bis zur Markteinschätzung). Die Fakten stammen von der Seite Leistungen. Dazu die Knöpfe «Leistungen ansehen» und «Ablauf ansehen».
- **Offene Mandate:** Einheitlicher Titel «Welche Stellen besetzen wir aktuell …?». Die Stellen stehen als weisse Zeilen mit Branche, Ort, Pensum, Lohn und orangem Pfeil. Wo es keine Stellen gibt (Industrie & Technik, Finanzwesen), steht statt des Platzhalters ein Hinweis: «Aktuell sind keine Mandate aus diesem Fachbereich ausgeschrieben. Viele Stellen besetzen wir, bevor sie online gehen.»
- **Löhne:** Einheitlicher Titel «Welche Löhne sind … üblich?». Die Tabelle steht in einer weissen Tafel, Beträge und Quellen sind unverändert. Auf dem Handy wird jede Zeile ein Block. Die Lohnreports sind Karten mit Pfeil, dazu der Knopf «Kostenlose Markteinschätzung anfordern». **Industrie & Technik** hatte nur einen Platzhalter und zeigt jetzt die Marktlöhne (BFS Salarium) von der Fachkräfte-Seite Industrie & Technik.
- **Weiterlesen:** Die drei Ratgeber-Beiträge stehen als Karten. Die Kurztexte sind auf Unternehmen umformuliert (vorher «du»), zum Beispiel «was das für Ihre Rekrutierung bedeutet».
- **Abschluss:** Gleicher Block wie auf allen neuen Seiten, mit Max. Titel und Text wie bisher, Knöpfe «Kostenlose Markteinschätzung» und «Alle offenen Stellen».
- **Zurücknehmen:** Abschnitt 43 in `design-sand.css` löschen, die vier `unternehmen/fachbereiche/*/index.html` aus Git zurückholen.

### 77. Unternehmen › Fachbereiche: Lohntabellen neu als Lohnübersicht mit Balken
Auf Bauwesen, Gebäudetechnik und Finanzwesen ersetzt eine Lohnübersicht die Tabelle. Sie hat dieselbe Bildsprache wie die Lohnbalken auf den Fachkräfte-Seiten und auf Industrie & Technik.
- **Gruppen nach Quelle:** «Mindestlohn nach Gesamtarbeitsvertrag» (GAV/LMV), «Aus unseren Mandaten» (mit orangem Rahmen hervorgehoben) und «Marktdaten» (Lohnstudien, Portale). Jede Gruppe hat einen kurzen Erklärsatz.
- **Jede Zeile:** Funktion, darunter klein die Quelle (unverändert), daneben ein Balken für die Lohnspanne auf einer gemeinsamen Achse (z. B. 50k bis 130k) und rechts der Betrag. Wo ein Median angegeben ist (Finanzwesen), markiert ihn ein oranger Punkt. «ab»-Werte laufen nach rechts aus. Monatslöhne (LMV) stehen ohne Balken. Beim Darüberfahren wird der Balken orange.
- **Handy:** Name, Quelle, Balken und Betrag stehen untereinander, ohne seitliches Scrollen.
- Beträge, Quellen und Hinweistexte sind 1:1 übernommen.

### 78. Unternehmen › Ablauf: komplett neu gestaltet
Die Seite `/unternehmen/ablauf/` hat jetzt den Stil der Leistungen-Seite und des Ablaufs für Fachkräfte. Alle Texte und das JSON-LD sind 1:1 übernommen. Neu sind nur die Dachzeilen, die Haken im Hero, die Kurzbezeichnungen der drei Karten und der Satz im Abschluss (aus Schritt 1).
- **Hero:** Neues Foto (Team im Büro, Pexels 3184291), abgedunkelt. Er zeigt nur Titel, Knöpfe («Kostenlose Markteinschätzung», «Zu den neun Schritten») und drei dezente Haken. Die Einleitung steht jetzt im «Wichtigsten in Kürze».
- **Das Wichtigste in Kürze:** Links stehen Titel und Einleitung, rechts die fünf Punkte in einer Tafel (wie Leistungen).
- **Der Ablauf auf einen Blick:** Die sechs Phasen stehen als Zeitstrahl mit oranger Linie, je mit Zeitpunkt, Phase und «Ihr Ergebnis». Auf dem Handy steht der Zeitstrahl senkrecht.
- **Wie arbeitet ein Headhunter im Suchmandat?:** Die neun Schritte sind Karten am orangen Zeitstrahl. Die sechs Kanäle in Schritt 3 stehen als hervorgehobene Kästchen. Links stehen das Foto von Max und der Knopf «Weitere Fragen?», die beim Scrollen stehen bleiben.
- **Wichtig zu wissen:** Drei weisse Karten mit orangem Strich (Ihr Beitrag, Ohne Ergebnis, Erfolgsbasis). Der Sprunglink #erfolgsbasis funktioniert weiter.
- **Abschluss und FAQ:** Der Abschluss «Starten wir mit dem Erstgespräch?» ist derselbe Block wie überall, darunter die Fragen ganz unten (wie Leistungen).
- **Zurücknehmen:** Abschnitt 44 in `design-sand.css` löschen, HTML aus Git zurückholen, `hero-un-ablauf-*.webp` löschen.

### 79. Unternehmen › FAQ: komplett neu gestaltet
Die Seite `/unternehmen/faq/` hat jetzt denselben Aufbau wie die FAQ für Fachkräfte, in der Ansprache «Sie». Alle 11 Fragen und Antworten sind 1:1 übernommen, ebenso das JSON-LD.
- **Hero:** Neues Foto (Team am Tisch, Pexels 3184338), abgedunkelt. Titel «Noch Fragen? Hier die Antworten.», der Text wie bisher, die Knöpfe «Zu den Fragen» und «Kostenlose Markteinschätzung». Die drei bisherigen Laufband-Versprechen stehen jetzt als dezente Haken da (11 Antworten, Referenzen vor dem ersten Gespräch, Geld zurück).
- **Welche Fragen haben Sie?:** Vier Themen-Kacheln (Kosten, Bewertungen und Marktlage, Zusammenarbeit, ScaleZ) mit Kurzbeschreibung und Anzahl Fragen. Sie springen zum Thema.
- **Alle Fragen:** Links steht die Themen-Navigation (bleibt beim Scrollen stehen), rechts die Fragen je Thema als aufklappbare weisse Zeilen. Die Sprungmarken `#fragen-…` sind unverändert.
- **Abschluss:** «Starten wir mit dem Erstgespräch?» mit Max, gleicher Block wie überall.
- **Zurücknehmen:** Abschnitt 45 in `design-sand.css` löschen, HTML aus Git zurückholen, `hero-un-faq-*.webp` löschen.

### 80. Unternehmen › Warum wir: komplett neu gestaltet
Die Seite `/unternehmen/warum-wir/` hat jetzt den Stil der Leistungen-Seite. Alle Texte, Bewertungen und das JSON-LD sind 1:1 übernommen. Der Platzhalter für das Zitat von Max bleibt (offen vor Livegang).
- **Hero:** Neues Foto (Übergabe am Tisch, Pexels 5673502), abgedunkelt. Er zeigt nur Titel, Knöpfe («Kostenlose Markteinschätzung», «Zum Vergleich») und drei dezente Haken. Die Einleitung steht im «Wichtigsten in Kürze».
- **Das Wichtigste in Kürze:** Links stehen Titel und Einleitung, rechts die fünf Punkte (wie Leistungen).
- **Warum reichen Stelleninserate oft nicht aus?:** Eine dunkle Sektion. Links steht die Erklärung, rechts die Kernaussage mit orangem Strich und der Zitat-Platzhalter.
- **Was unterscheidet ScaleZ …?:** Sieben weisse Karten mit Nummer und orangem Strich. Die achte Karte ist dunkel und trägt den Knopf «Kostenlose Markteinschätzung anfordern».
- **Vergleich:** Gleiche Tabelle wie auf Leistungen. ScaleZ steht jetzt zuerst und ist dunkel, die anderen Personalberatungen weiss.
- **Bewertungen:** Drei Karten mit Sternen, die erste dunkel.
- **Abschluss und FAQ:** Der Abschluss mit Max ist derselbe Block wie überall. Die drei Fragen stehen ganz unten.
- **Zurücknehmen:** Abschnitt 46 in `design-sand.css` löschen, HTML aus Git zurückholen, `hero-un-warum-*.webp` löschen.

### 81. Unternehmen › Übersicht: komplett neu gestaltet
Die Einstiegsseite `/unternehmen/` hat jetzt den Stil der übrigen Unternehmens-Seiten. Alle Texte, der Titel (H1) und das JSON-LD sind 1:1 übernommen.
- **Hero:** Neues Foto (Händedruck, Pexels 3184465), abgedunkelt. Er zeigt Titel, beide Knöpfe und das bisherige Laufband als drei dezente Haken. Die Einleitung steht im «Wichtigsten in Kürze».
- **Das Wichtigste in Kürze:** Links stehen Titel und Einleitung, rechts die fünf Punkte (statt der grossen Ziffern-Kacheln).
- **Fachbereiche:** Steht jetzt weiter oben, als vier Bildkarten mit denselben Fotos wie die Fachbereichsseiten, Beispielberuf und orangem Pfeil.
- **Leistungen:** Links Text und Knopf, rechts die sechs Bestandteile jeder Suche als nummerierte Tafel.
- **Warum ScaleZ:** Eine dunkle Sektion. Die zwei Aussagen stehen mit orangem Strich, die Versprechen sind orange hervorgehoben.
- **Ablauf:** Drei weisse Karten (Neun Schritte, Suchfrist, Rückerstattung), der Knopf «Ablauf mit uns» oben rechts.
- **Abschluss und FAQ:** «Haben Sie weitere Fragen?» mit Max, gleicher Block wie überall. Die vier Fragen stehen ganz unten.
- **Zurücknehmen:** Abschnitt 47 in `design-sand.css` löschen, HTML aus Git zurückholen, `hero-un-uebersicht-*.webp` löschen.

### 82. Unternehmen › Fachbereiche: Lohntabellen genau wie bei den Fachkräften
Die Lohnübersicht auf allen vier Unternehmens-Fachbereichsseiten (Bauwesen, Gebäudetechnik, Industrie & Technik, Finanzwesen) ist jetzt derselbe Baustein wie auf «Für Fachkräfte › Fachbereiche › Bauwesen». Aufbau und Zahlen sind identisch mit der jeweiligen Fachkräfte-Seite.
- **Oben «Marktlohn nach Funktion»:** Die Berufe sind nach Ausbildung gruppiert (Lehre, Weiterbildung, Studium, Kader). Jede Zeile hat einen Balken für die mittlere Hälfte, einen Punkt für den Median und rechts den Betrag.
- **Zahlen:** Die Marktlöhne kommen vom Bundesamt für Statistik (Salarium, gleiche Modellrechnung wie bei den Fachkräften), die Quellenzeile steht darunter.
- **Darunter immer «Mindestlohn nach Gesamtarbeitsvertrag 2026»** mit den offiziellen GAV-Werten (LMV und Baukader, GAV Gebäudetechnik und Elektro, GAV MEM). In Sie-Form: «Das müssen Sie mindestens bezahlen, wenn ein GAV gilt.» Im Finanzwesen steht im gleichen Kasten, dass es keinen GAV mit Mindestlohn gibt.
- **Entfernt:** Die bisherigen Werte «Aus unseren Mandaten» und die Werte aus Lohnportalen und Studien (verschiedene Quellen, nicht vergleichbar). Sie sind im Git-Verlauf.
- **Einleitung:** Der Satz unter dem Titel ist auf allen vier Seiten gleich.
- **Handy:** «Immobilienbewirtschaftung» wird sauber getrennt (auch auf der Fachkräfte-Seite).
- **Zurücknehmen:** HTML der vier Seiten aus Git zurückholen.

### 83. Über uns: komplett neu gestaltet
Die Seite `/ueber-uns/` hat jetzt dieselbe Linie wie die übrigen neuen Seiten. Alle Texte sind 1:1 übernommen. Die Fotos kommen aus dem Bestand.
- **Hero (dunkel):** Links «Jung. Hungrig. Verdammt gut.», die zweite Zeile in Orange, darunter die Einleitung mit orangem Strich und die Knöpfe «Das Team kennenlernen» und «Kontakt». Rechts stehen Max und Kevin als zwei versetzte Porträts.
- **Unsere Haltung:** Der Satz «Wir sind kein Konzern …» steht gross als eigene Aussage.
- **Wofür wir stehen.:** Die vier Werte (Klartext, Tempo, Augenhöhe, Qualität) sind Karten mit Nummer und orangem Strich, die letzte dunkel. Sie stehen nicht mehr klein im Hero.
- **Die Köpfe dahinter.:** Max und Kevin haben je ein grosses Foto (Max im Büro, Kevin vor dem Büro), Rolle, Name, ein Kärtchen mit ihren Fachbereichen und ihren Text. Die Anordnung wechselt (Bild links, Bild rechts). Kevins Satz «Mit ScaleZ möchte ich das ändern und Klartext reden!» ist mit orangem Strich hervorgehoben. Die Sprungmarken #max-schoenpflug und #kevin-kigle bleiben.
- **Abschluss:** Derselbe Block mit Max wie überall, Titel, Text und Knöpfe wie bisher.
- **Zurücknehmen:** Abschnitt 48 in `design-sand.css` löschen, HTML aus Git zurückholen.

### 84. Über uns: Team-Fotos angepasst (Wunsch Max)
- **Max:** Dasselbe Foto im Büro, aber anders zugeschnitten. Max steht jetzt mittiger im Bild, mit weniger Luft über dem Kopf.
- **Kevin:** Statt des Fotos vor dem Haus steht jetzt das Foto mit Bürohintergrund.
- **Fachbereich-Kärtchen** unter den Namen entfernt.
- **Hero:** Damit kein Foto doppelt vorkommt, zeigt der Hero jetzt die beiden Anzug-Porträts von Max und Kevin. Sie passen gut zum dunklen Hintergrund.

### 85. Blog-Übersicht: neu gestaltet, 15 Beiträge pro Seite
Die Seite `/blog/` hat jetzt dieselbe Linie wie die übrigen neuen Seiten. Alle Beiträge und Texte sind unverändert, die Suche funktioniert wie bisher.
- **Hero:** Neues Foto (Laptop und Notizbuch, Pexels 4065876), abgedunkelt. Darüber stehen der Titel «Der ScaleZ Blog. Headhunting und Karriere.» mit der zweiten Zeile in Orange, die Einleitung mit orangem Strich und die Suchleiste (weiss, rund) mit «Titel und Text / Nur Titel / Nur Text».
- **Alle Beiträge.:** Dachzeile und sichtbarer Titel, daneben die Themen als weisse Chips. Auf dem Handy lassen sich die Chips seitlich wischen statt sechs Zeilen zu füllen.
- **Karten:** Weiss mit orangem Strich, die Kategorie als orange Dachzeile, Titel und Text. Unten stehen Datum und «Lesen» mit orangem Pfeilkreis. Die ganze Karte ist klickbar und hebt sich beim Darüberfahren leicht an.
- **Seiten wie bei den Jobs:** 15 Beiträge pro Seite, darunter «← Zurück · 1 · 2 · Weiter →». Die Anzeige oben sagt z. B. «17 Beiträge · Seite 1 von 2». Ein Thema oder eine Suche springt auf Seite 1. Ohne JavaScript sind alle Beiträge sichtbar.
- **Abschluss:** Derselbe Block wie überall, mit Kevin. Titel, Text und Knöpfe sind wie bisher.
- **Zurücknehmen:** Abschnitt 49 in `design-sand.css` löschen, `blog/index.html` und `assets/js/blog.js` aus Git zurückholen, `hero-blog-*.webp` löschen.

### 86. Blog: Artikelseiten im gleichen Stil, Seitenwahl abgesichert
**Seitenwahl (15 Beiträge pro Seite):** Lokal zeigte die Übersicht schon 15 Beiträge auf Seite 1 und 2 auf Seite 2. Die GitHub-Vorschau zeigt den Stand erst nach dem nächsten Push. Damit kein Browser die alte Skriptdatei aus dem Zwischenspeicher nimmt, wird `blog.js` jetzt mit Versionsnummer geladen (`blog.js?v=20261216-1`).

**Alle 17 Artikelseiten** (`/blog/<beitrag>/`) passen jetzt zur Übersicht und zu den übrigen neuen Seiten. Texte, Tabellen, Quellen und JSON-LD sind unverändert.
- **Hero dunkel mit dem Blog-Bild:** Oben steht die Kategorie als Dachzeile mit orangem Strich, daneben das Fachbereich-Kärtchen. Darunter folgen der grosse weisse Titel, die Einleitung mit orangem Strich und Autor mit Foto, Datum und Lesezeit.
- **Text als weisse Tafel auf Sand:** Jede Zwischenüberschrift hat einen kurzen orangen Strich. Listen haben orange Punkte, Links eine orange Unterstreichung. Der Text ist linksbündig statt im Blocksatz.
- **Kästen und Tabellen** («Auf einen Blick», «Untergrenze»): sandfarben mit orangem Strich links, Tabellen mit klarer Kopfzeile.
- **Inhaltsverzeichnis:** Weisse Karte mit Nummern 01, 02 … in Orange, die beim Scrollen stehen bleibt.
- **Autorbox** am Textende als sandfarbene Karte.
- **Weitere Beiträge:** Gleiche Karten wie auf der Übersicht (oranger Strich, Datum, «Lesen» mit Pfeil).
- **Abschluss:** Derselbe Block wie überall, mit derselben Person wie bisher (Max oder Kevin).
- **Zurücknehmen:** Abschnitt 50 in `design-sand.css` löschen, HTML der Beiträge aus Git zurückholen.

### 87. Steuerrechner-Seite und Rechner neu gestaltet
`/fachkraefte/steuerrechner/` hat jetzt den gleichen Stil wie die übrigen neuen Seiten. Alle Texte, Zahlen, Quellen und FAQ-Antworten sind unverändert.
- **Neue Reihenfolge (Wunsch Max):** Rechner → Das Wichtigste in Kürze → Wie viel bleibt von meinem Bruttolohn? → Kantone → Quellensteuer → Job in einem anderen Kanton → So rechnen wir → «Willst du wissen, was dir ein Wechsel netto bringt?» → FAQ.
- **Hero:** Dunkel mit orangem Schimmer, Titel gross, rechts drei Schritte «Bruttolohn eintragen · Wohnort und Alter wählen · Sofort sehen, was dir bleibt».
- **Rechner:** Weisse Tafel mit orangem Strich oben. Links stehen die Angaben mit dem kurzen Hinweis «Graue Werte sind ein Beispiel», rechts das Ergebnis. Oben steht der Nettolohn gross auf dunklem Feld, darunter die Abzüge Zeile für Zeile.
- **Beispielwerte:** Leere Felder zeigen grau CHF 100'000, Zürich und 35 - 44 Jahre. Der Rechner rechnet damit sofort ein Beispiel und markiert es mit «Beispiel». Sobald man eigene Zahlen eingibt, gilt die eigene Rechnung. Rechenweg und Tarifdaten sind unverändert (`assets/js/steuerrechner.js`).
- **Lohnabzüge:** Statt der Tabelle steht eine Tafel mit den Sätzen als orange Marken.
- **Kantone:** Statt der Tabelle steht ein Balkenvergleich, Zug orange (am tiefsten) und Neuenburg dunkel (am höchsten).
- **Quellensteuer:** Als dunkle Sektion.
- **Anderer Kanton:** Drei nummerierte Karten.
- **So rechnen wir:** Eine Tafel, links der Begriff, rechts die Erklärung. Haftungshinweis und Quellen stehen klein in einem Kasten darunter.
- **Abschluss und FAQ:** Wie auf den anderen Seiten.
- **Zurücknehmen:** Abschnitt 51 in `design-sand.css` löschen, HTML und `steuerrechner.js` aus Git zurückholen.

### 88. Steuerrechner: heller Hero, alle Deutschschweizer Kantone, Feinschliff
- **Hero hell statt schwarz:** Sandfarbener Hintergrund mit leichtem orangem Schimmer, Titel dunkel mit orangem Teil, die drei Schritte als weisse Kärtchen. Der Nettobetrag im Rechner steht auf Orange statt Schwarz (beim Beispiel heller).
- **Kantone:** Neu stehen alle 19 Kantone der Deutschschweiz in der Liste, mit Betrag und Prozent vom Lohn. Die Werte sind gleich gerechnet wie der Rechner oben (Quellensteuertarif 2026 der ESTV, Tarif A0, ledig, ohne Kinder, ohne Kirchensteuer, CHF 100'000). Sie ersetzen die 9 Kantonshauptorte aus dem Steuerjahr 2024. Einleitung und Quellenhinweis sind entsprechend angepasst: Zug zahlt weniger als einen Drittel von Solothurn.
- **Job in einem anderen Kanton:** Der Satz «Ein neuer Job allein ändert deine Steuern nicht …» steht jetzt unter den drei Kacheln Pendeln, Umziehen, Gesamtpaket.
- **So rechnen wir:** «Schweizer Pass oder» und «Bewilligung C» stehen auf zwei Zeilen.

### 89. Steuerrechner: Hero mit Bild, Farben wieder wie überall
- **Bild im Hero:** Taschenrechner mit Notizblock (Pexels 36488453, `assets/images/hero-steuerrechner-1000/2000.webp`), abgedunkelt wie die Hero-Bilder der anderen Seiten. Titel weiss mit orangem Teil, rechts die drei Schritte als dunkle, halbtransparente Kärtchen.
- **Rechner** steht direkt unter dem Bild und ragt nach oben in den Hero hinein.
- **Farben zurückgenommen:** Der helle Sand-Hero, das dunklere Orange im Titel und das orange Nettofeld aus Nr. 88 sind entfernt. Es gelten wieder das Orange und der Sand der übrigen Seiten, der Nettobetrag steht auf Dunkel.
- Kantonsliste, Wechsel-Text unter den Kacheln und der Zeilenumbruch bei «Bewilligung C» bleiben wie in Nr. 88.

### 90. Steuerrechner: neues Bild, Schritte im Rechner, Hinweise unten
- **Bild im Hero:** Mann rechnet am Schreibtisch (Pexels 8297126, `assets/images/hero-steuerrechner-buero-1000/2000.webp`). Das Taschenrechner-Bild aus Nr. 89 ist entfernt.
- **Drei Schritte** («Bruttolohn eintragen · Wohnort und Alter wählen · Sofort sehen, was dir bleibt») stehen nicht mehr rechts im Hero, sondern klein im Rechner unter «Ja, wenn du Mitglied einer Landeskirche bist», mit kleinen orangen Nummern.
- **Beispiel-Hinweis** steht jetzt ganz unten im Ergebnis, zusammen mit «Schätzung nach dem Quellensteuertarif 2026 …». Beide sind kleiner, durch eine feine Linie abgetrennt, und das Kärtchen «Beispiel» ist weiss mit orangem Rand.

### 91. Kontaktseite neu gestaltet
`/kontakt/` hat jetzt den gleichen Stil wie die übrigen neuen Seiten. Beide Formulare, alle Felder, Pflichtangaben und die Versandlogik sind unverändert.
- **Hero mit Bild:** Mann mit Headset am Telefon, abgedunkelt. «Let's Talk» weiss mit orangem «Talk», Einleitung unverändert. Neu sind zwei Knöpfe direkt im Hero: Telefon (orange) und E-Mail (weiss umrandet).
- **«Lieber direkt?»** (links, bleibt beim Scrollen stehen): Telefon, E-Mail, Standort, LinkedIn und Google als eine weisse Liste mit orangen Symbolen und orangen Pfeilkreisen. Auf dem Handy steht sie unter dem Formular.
- **Formular:** Weisse Tafel mit orangem Strich oben. Der Umschalter «Ich bin Fachkraft / Ich suche Fachkräfte» ist eine Pille, die Schritt-Nummern sind orange, die Felder haben weiche Ecken und einen orangen Fokus. Der Senden-Knopf ist orange.
- **Technisch:** Die Hero-Bilder von Kontakt und Steuerrechner stehen jetzt in `design-sand.css` statt im HTML, damit der Bildpfad überall stimmt.
- **Zurücknehmen:** Abschnitt 52 in `design-sand.css` löschen, HTML aus Git zurückholen.

### 92. Kontakt: eigenes Hero-Bild
- Das Bild oben zeigt jetzt ein Team mit Headsets an Bildschirmen (Pexels 5453808, `assets/images/hero-kontakt-team-1000/2000.webp`), abgedunkelt wie die übrigen Hero-Bilder. Es ersetzt das Bild der Fachkräfte-FAQ, das nur vorübergehend genutzt wurde.

### 93. Kontaktformulare neu geordnet (Kontaktseite und Startseite)
**«Ich bin Fachkraft»**
- **1 Deine Kontaktdaten:** Name * | Position (optional, **neues Feld** `position`), darunter Telefon * | E-Mail *.
- **2 Dein Profil:** Lebenslauf * links | Weitere Unterlagen (optional) rechts, darunter «Was suchst du?» (optional). Das Feld «Dein Fachbereich» ist entfernt.

**«Ich suche Fachkräfte»**
- **2 Die Stelle:** «Welche Position suchen Sie?» * steht jetzt oben links, daneben Fachbereich der Stelle (optional). Darunter Stellenbeschrieb (optional) | Wann besetzt (optional). Neu ist ganz unten das Textfeld «Weitere Infos» (optional, **neues Feld** `weitere_infos`).

**Für beide Formulare**
- «(optional)» steht jetzt grau und in normaler Schrift hinter der Beschriftung statt fett schwarz.
- Das Formular am Ende der Startseite ist identisch aufgebaut und hat jetzt auch den neuen Look (orange Linie oben, orange Nummern, weiche Felder, oranger Senden-Knopf).
- **Für Quentin:** Das Backend `/api/contact` muss die neuen Felder `position` (Fachkraft) und `weitere_infos` (Unternehmen) übernehmen. Das Feld `fachbereich` kommt bei Fachkräften nicht mehr.

### 94. Kontaktformulare schlanker (Kontaktseite und Startseite)
- Weniger Innenabstand in der Formular-Tafel, niedrigere Felder, kleinere Abstände zwischen Feldern und Abschnitten, kleinere Hinweistexte und ein kleinerer Umschalter.
- Die Lücke vor «Felder mit * sind Pflicht» beim Fachkraft-Formular ist weg. Beide Formulare bleiben auf dem Desktop gleich hoch (Wunsch Q vom 09.12.), das Feld «Was suchst du?» füllt den Platz.
- Felder, Reihenfolge und Texte sind unverändert.

### 95. Job-Detailseiten neu gestaltet (alle 28 Stellen unter /jobs/<stelle>/)
Texte, Eckdaten, Links und strukturierte Daten (JobPosting) sind unverändert. Geändert ist nur der Aufbau.
- **Hero mit Bild des Fachbereichs:** Kräne bei Bauwesen, Klimageräte bei Gebäudetechnik. Darin stehen «Alle Jobs», die Dachzeile mit Fachbereich und orangem Strich, der grosse weisse Titel mit (m/w/d), die Eckpunkte als dunkle Pillen und der Kurztext mit orangem Strich.
- **Inhalt in zwei Spalten:**
  - Links stehen Aufgaben, Profil und Angebot als weisse Karten mit orangem Strich und orangen Symbolen. «So geht es weiter» ist eine dunkle Karte.
  - Rechts stehen die Eckdaten als Tafel mit orangem Strich oben und orangem Knopf «Jetzt bewerben». Die Tafel bleibt beim Scrollen stehen. Auf dem Handy steht sie direkt unter dem Hero, damit «Jetzt bewerben» früh sichtbar ist.
- **Abschluss:** Derselbe Block wie überall, mit Kevin. Titel, Text und Knöpfe sind wie bisher.
- **Hinweis für Quentin:** Die Seiten wurden laut Kommentar mit `tools/jobs_erzeugen.py` erzeugt. Dieses Werkzeug liegt nicht im Projekt. Wird es neu ausgeführt, muss die Vorlage gleich angepasst werden, sonst geht das neue Design verloren.
- **Zurücknehmen:** Abschnitt 53 in `design-sand.css` löschen, HTML aus Git zurückholen.

### 96. Seite «Bewerben» (/fachkraefte/bewerben/) neu gestaltet
- **Fehler behoben:** Das Formular am Seitenende war unsichtbar, es fehlte der Umschalter, an dem die Anzeige hing. Statt des Formulars erschien eine grosse leere Fläche. Jetzt steht es direkt unter dem Hero und ist immer sichtbar.
- **Hero mit Bild** (Händedruck über Unterlagen): Titel weiss mit orangem Teil, Einleitung und Knöpfe unverändert.
- **Formular:** Gleicher Aufbau und Look wie das Fachkraft-Formular auf /kontakt/: Name * | Position (optional), Telefon | E-Mail *, Lebenslauf | Weitere Unterlagen, «Was suchst du?». Links stehen die drei Punkte aus dem früheren Laufband als Haken. Telefon und Lebenslauf bleiben hier freiwillig, wie es die FAQ dieser Seite sagt («Kann ich mich auch ohne Lebenslauf melden? Ja»). Das Pflichtfeld «Dein Fachbereich» ist weg, wie auf /kontakt/.
- **Nach deiner Bewerbung:** Vier Karten mit Nummer und orangem Strich.
- **Kosten und Diskretion:** Dunkle Sektion mit zwei Karten.
- **Abschluss «Lieber erst reden?»:** Wie überall, mit Kevin. Die FAQ steht ganz unten.
- **Zurücknehmen:** Abschnitt 54 in `design-sand.css` löschen, HTML aus Git zurückholen.

### 97. Danke-Seite (/kontakt/danke/) neu gestaltet
- **Hero mit dem Kontakt-Bild:** Ein oranger Haken, «Nachricht gesendet. Wir melden uns!» und die Knöpfe zur Startseite und zur Jobbörse.
- **Dankestext ersetzt den Platzhalter.** Es ist ein **Vorschlag**, bitte mit dem Kunden bestätigen: «Danke für deine Nachricht. Ein Berater von ScaleZ in Zürich meldet sich persönlich bei dir, in der Regel innert 2 Arbeitstagen.» Er stützt sich auf Aussagen, die schon auf der Website stehen.
- **Neu «Bis dahin»:** Drei Karten zu Offene Stellen, Steuerrechner und Blog.

### 98. «Jetzt bewerben» füllt die Stelle aus, Steuerrechner-Karte auf 2026
- **Job-Detailseiten:** «Jetzt bewerben» und «Lebenslauf hochladen» führen jetzt direkt zum Formular auf /fachkraefte/bewerben/ (Anker `#bewerbung`), nicht an den Seitenanfang. Der Stellentitel geht im Link mit (`?stelle=Projektleiter%20Gebäudeautomation`). Das neue Skript `assets/js/stelle-vorauswahl.js` trägt ihn ins Feld «Position» ein, mit dem Hinweis «Übernommen aus der Stellenanzeige. Du kannst es ändern.» Ohne JavaScript bleibt das Feld leer, das Formular funktioniert trotzdem. Es gilt für alle 28 Stellen.
- **Steuerrechner, «Das Wichtigste in Kürze», Karte «Kantone»:** Sie nannte noch Werte aus dem Steuerjahr 2024 (Zug CHF 5'630, Neuenburg CHF 18'210). Jetzt stehen dort die Werte aus dem Quellensteuertarif 2026, gleich wie in der Kantonsliste und im Rechner: Zug rund CHF 4'430, Solothurn rund CHF 14'800.

### 99. Steuerrechner: alle Zahlen geprüft, Luzern korrigiert
- **Geprüft am 16.12.2026:** Jede Zahl auf der Seite wurde mit dem Rechner und den Quellen abgeglichen: AHV/IV/EO 5,3 %, ALV 1,1 % bis CHF 148'200, BVG-Werte, Kantonsliste, Karte «Kantone», CHF 6'400 Sozialabzüge bei CHF 100'000. Alles entspricht dem Stand 2026.
- **Fehler korrigiert:** In der Kantonsliste stand Luzern mit CHF 11'280. Laut Rechner (Quellensteuertarif 2026) sind es CHF 12'070 (12,07 %). Luzern steht jetzt zwischen Thurgau und Appenzell Ausserrhoden. Die übrigen 18 Kantone stimmen mit dem Rechner überein.
- **Wichtig für Quentin, Umstellung auf 2027 im Januar:** Ab 1.1.2027 gelten neue Werte. Die ESTV veröffentlicht die Quellensteuertarife 2027 seit dem 3.12.2026 gestaffelt nach Kanton, Zürich ist laut ESTV-Mitteilungen bis 14.12. noch nicht dabei. Sobald alle Kantone da sind:
  1. Tarifdateien nach `assets/data/steuerrechner/2027/` legen und in `assets/js/steuerrechner.js` `JAHR = 2027` setzen.
  2. BVG-Werte anpassen (Bundesrat 2.10.2026, laut Fachseiten, bitte auf Fedlex bestätigen): Eintrittsschwelle 23'040 (bisher 22'680), Koordinationsabzug 26'880 (26'460), oberer Grenzbetrag 92'160 (90'720), minimaler koordinierter Lohn neu 1/8 der Maximalrente.
  3. AHV/IV/EO- und ALV-Sätze für 2027 beim BSV prüfen.
  4. Kantonsliste und Karte «Kantone» neu rechnen und alle «2026» auf der Seite auf «2027» setzen.

### 100. Ein Bild pro Fachbereich, überall gleich
Jeder Fachbereich hat jetzt auf der ganzen Website dasselbe Bild:
- **Bauwesen:** Baustelle mit Kränen zwischen Bäumen (`hero-fk-bauwesen-kraene`)
- **Gebäudetechnik:** Technikraum in der Tiefgarage (`hero-gebaeudetechnik-tiefgarage`)
- **Industrie & Technik:** Techniker an der Schaltanlage (`hero-industrie-technik-schaltanlage`)
- **Finance:** Handelsbildschirm (`hero-finanzwesen-handelsbildschirm`)

**Ersetzt wurden:**
- Bei Gebäudetechnik die alten Klimageräte vor hellblauem Himmel: auf der Unternehmen-Seite «Gebäudetechnik», in der Fachbereichs-Kachel auf /unternehmen/ und auf allen 17 Job-Seiten aus der Gebäudetechnik.
- Bei Bauwesen die Kräne vor blauem Himmel: auf der Unternehmen-Seite «Bauwesen» und in der Kachel auf /unternehmen/.
- Auf der Startseite in «Unsere Spezialisierungen» die vier eigenen Fotos (Sicherungskasten, Luftbild, Taschenrechner, Laserschneider). Dort stehen jetzt dieselben vier Bilder.

**Geprüft:** Auf keiner der 73 Seiten wird noch ein altes Bild geladen, weder am Desktop noch auf dem Handy. Es fehlt kein Bild. Die alten Bilddateien liegen noch im Ordner und können später gelöscht werden. Nicht geändert sind die Bilder der Ratgeber-Artikel und der Berufe-Kacheln, weil sie zum jeweiligen Artikel oder Beruf gehören.
**Zurücknehmen:** Abschnitt 56 in `design-sand.css` löschen, `unternehmen/index.html` aus Git zurückholen.

### 101. Bewerben-Formular: gleiche Pflichtfelder wie überall
- Auf /fachkraefte/bewerben/ sind **Telefon** und **Lebenslauf** jetzt Pflicht (*). Der Zusatz «(für einen schnellen Rückruf)» beim Telefon ist weg.
- Damit ist das Fachkraft-Formular auf allen drei Seiten (Bewerben, Kontakt, Startseite) gleich: Name *, Position (optional, wird von «Jetzt bewerben» ausgefüllt), Telefon *, E-Mail *, Lebenslauf *, Weitere Unterlagen (optional), Was suchst du? (optional), Datenschutz bestätigen *.
- **FAQ angepasst**, damit sie nicht mehr widerspricht. «Kann ich mich auch ohne Lebenslauf melden?» hat jetzt die Antwort: «Für die Bewerbung brauchen wir deinen Lebenslauf. Hast du gerade keinen aktuellen, ruf uns an oder buche einen Termin. Ein erstes Gespräch geht auch ohne Unterlagen.» Die Antwort ist auf der Seite und in den strukturierten Daten (FAQPage) gleich.
### 102. (Quentin, ursprünglich Nr. 51) Admin-Bereich: klickbarer Entwurf (noch ohne Server)
- Neu unter `/admin/`: Übersicht mit vier Karten, Stellen- und Artikelübersicht mit Suche, Filter und Mehrfachauswahl, Vorlagen für Stelle und Artikel, Seite für die Steuerdaten.
- Eigene Dateien: `assets/css/admin.css`, `assets/js/admin/`. Die öffentlichen Seiten ändern sich dadurch nicht.
- Alles läuft mit Beispieldaten. Änderungen bleiben im Browserfenster.

### 103. (Quentin, ursprünglich Nr. 52) Steuerrechner: Tarife und Kurse aktualisieren sich selbst
- `tools/steuerdaten.py` holt Quellensteuertarife (ESTV) und Wechselkurse, `.github/workflows/steuerdaten.yml` startet es: Kurse an Werktagen, Tarife am 1. jedes Monats und im Januar täglich.
- `steuerrechner.js` nimmt das laufende Jahr. Fehlt der Tarif eines Kantons, rechnet es mit dem Vorjahr und sagt es im Hinweis.
- Wechselkurse kommen aus `assets/data/steuerrechner/kurse.json`, nicht mehr direkt von frankfurter.dev.

### 104. (Quentin, ursprünglich Nr. 53) Abschluss auf dem Handy zentriert
Profilbild, Titel und Text im Abschluss-Block (contact-hero-end) stehen auf dem Handy mittig, auf allen Seiten mit diesem Block. Die Knöpfe bleiben gleich. `design-sand.css`, Punkt 33.

### 105. (Quentin, ursprünglich Nr. 54) Stellen- und Artikelseite: lange Wörter brechen um
Sehr lange Wörter ohne Leerzeichen ziehen die Karten nicht mehr breiter, sie brechen auf die nächste Zeile um. Gilt am Computer und auf dem Handy. `design-sand.css`, Punkt 34.

### 106. (Quentin, ursprünglich Nr. 55) Stellen und Artikel entstehen aus einer Quelle
- Texte: `content/jobs/` und `content/blog/`. Aussehen: `vorlagen/stelle.html` und `vorlagen/artikel.html`. **Einzelne Stellen- und Artikelseiten nicht mehr von Hand ändern**, sonst überschreibt sie der nächste Lauf.
- Nach einer Änderung: `node tools/build.mjs --hier`. Für die Veröffentlichung: `node tools/build.mjs` (Ordner `dist/`).
- Menü und Fusszeile dieser Seiten kommen aus `jobs/index.html` und `blog/index.html`.
- Das Aussehen ist gleich geblieben. Nur die Tags folgen jetzt der Branche, zum Beispiel «Bau & Infrastruktur» statt «Immobilien».
- Die Angabe `directApply` ist aus den Stellen entfernt, bis das Bewerbungsformular funktioniert.

### 107. (Quentin, ursprünglich Nr. 56) Blogartikel: mittlere Autorenzeile entfernt
Der Autorenkasten direkt unter dem Artikeltext ist weg. Es bleiben die Zeile oben beim Titel und die Autorenzeile vor dem Abschluss. Geändert in `vorlagen/artikel.html`, gilt für alle 17 Artikel und die Vorschau im Admin.

### 108. Zusammenführung mit Quentins Stand (16.12.2026)
Quentin und wir haben parallel auf `design/startseite` gearbeitet. Beide Stände sind jetzt zusammengeführt. Quentins Einträge 51 bis 56 heissen hier 102 bis 107, weil die Nummern 51 bis 101 schon vergeben waren.
- **Stellen und Blog entstehen jetzt aus Quentins Quelle** (`content/` + `vorlagen/`, gebaut mit `node tools/build.mjs --hier`). Unser neues Design ist in die Vorlagen übernommen:
  - **`vorlagen/stelle.html`:** Bild-Hero je Fachbereich, Karten und Eckdaten-Tafel, oranger Knopf «Jetzt bewerben», Abschluss mit Kevin (Nr. 95), «Jetzt bewerben» und «Lebenslauf hochladen» mit `?stelle=<Titel>#bewerbung` (Nr. 98).
  - **`vorlagen/artikel.html`:** Blogartikel im neuen Stil (`.ba2`), Dachzeile «Weiterlesen», einheitlicher Abschluss. Quentins Entfernen der mittleren Autorenzeile bleibt.
  - **`tools/build.mjs`:** Die Blog-Karten haben den Fuss mit Datum und «Lesen →» wie auf der Übersicht (`blog-card--paper` entfällt). Neu dazu kommen die Felder `heroVariante` (gt oder bau) und `stelleLink` für die Stellen-Vorlage.
  - **Geprüft:** Alle 28 Stellen und 17 Artikel sind neu gebaut. Der sichtbare Inhalt ist gleich wie vor der Zusammenführung, ausser Quentins gewollten Änderungen (Autorenzeile, Fachbereich-Etiketten).
- **Steuerrechner:** Quentins automatisches Jahr (Tarife 2027 ab Januar, `sozial.json`, `stand.json`, Kurse von der eigenen Website) ist mit unserer neuen Seite verbunden. Die Umstellungsanleitung in Nr. 99 erledigt damit Quentins Skript für den Rechner. Die Kantonsliste und die Karte «Kantone» auf der Seite sind Text und müssen im Januar weiterhin von Hand nachgezogen werden.
- **CSS:** Quentins Abschnitte 33 und 34 heissen jetzt 57 und 58, der Inhalt ist unverändert.

### 109. Jobs-Übersicht (/jobs/) im Stil des Blogs neu gestaltet
- **Hero:** Bild im Hintergrund (Vorstellungsgespräch, abgedunkelt). Der Titel steht jetzt links statt zentriert: «Hier findest du **deinen nächsten Job.**», der zweite Teil orange, darunter die Einleitung mit orangem Strich. Das Bild ist dasselbe wie bei Unternehmen › Leistungen. Ein eigenes Bild kann jederzeit ersetzt werden (Abschnitt 59 in `design-sand.css`).
- **Suche:** Eine weisse, runde Leiste wie beim Blog mit Beruf/Stichwort, PLZ/Ort, Umkreis und dem orangen Knopf «Jobs anzeigen». Darunter steht «Nichts Passendes dabei? Lebenslauf senden». Auf dem Handy liegen die Felder untereinander.
- **Filter:** Die Fachbereich-Chips mit Anzahl stehen jetzt wie beim Blog rechts neben «Stellen · Alle Jobs.» über der Liste. Der aktive Chip ist schwarz. Auf dem Handy lässt sich die Reihe seitlich wischen.
- **Karten:** Weiss mit orangem Strich oben und orangem Fachbereich. Unten «Publiziert am …» und «Details» mit orangem Pfeil. Die Karte hebt sich beim Darüberfahren leicht an.
- **Abschluss:** Derselbe Block wie überall, mit Kevin: «Nichts Passendes dabei?» und der Text der Vorversion. Die Knöpfe sind «Initiativbewerbung» und «Termin buchen».
- **Unverändert:** Suche, Filter und Seitenwahl (`job-search.js`) sowie die Stellenkarten aus `tools/build.mjs`. Die Marken STELLEN:START/END bleiben, `node tools/build.mjs --vergleich` meldet alles aktuell.

### 110. Jobs-Übersicht: eigenes Bild im Hero
- Das Bild im Hero von /jobs/ ist jetzt der Händedruck über Laptop und Bewerbungsunterlagen (Pexels 5673488, Wunsch Max). Die Dateien heissen `assets/images/hero-jobs-2000.webp` und `-1000.webp`. Vorher stand dort das Bild von Unternehmen › Leistungen.

### 111. Blog: neues Bild im Hero
- Neues Bild (Pexels 9572413, Wunsch Max): ein Mann an der Schreibmaschine, von oben, abgedunkelt. Es steht im Hero der Blog-Übersicht und, wie bisher das alte Bild, im Kopf aller 17 Blogartikel. Die Dateien heissen `assets/images/hero-blog-schreibmaschine-2000.webp` und `-1000.webp`.
- Die alten Dateien `hero-blog-2000/1000.webp` werden nicht mehr verwendet und können gelöscht werden.

### 112. Jobs und Blog: Bild weiter weg statt nah gezoomt
- **Vorher:** Das Foto füllte die ganze Fläche des Heros und wurde dafür stark beschnitten. Es wirkte zu nah.
- **Desktop:** Das Foto ist jetzt ganz zu sehen, ohne Beschnitt. Es steht rechts und läuft nach links weich in eine dunkle, unscharfe Fassung desselben Bildes aus. Das Weiche liegt hinter Titel und Suche. Das scharfe Foto ist hoch aufgelöst (bis 2600 px breit), die Qualität leidet nicht.
- **Handy:** Das Foto steht in voller Breite mitten im Hero, oben und unten weich ausgeblendet.
- **Gilt für:** Jobs-Übersicht, Blog-Übersicht und den Kopf aller 17 Blogartikel.
- **Dateien:** `hero-jobs-weit-2600/1400.webp`, `hero-jobs-hoch-1000.webp`, `hero-blog-schreibmaschine-weit-2600/1400.webp`, `hero-blog-schreibmaschine-hoch-1000.webp`. Sie sind erzeugt aus den Pexels-Originalen, CSS Abschnitt 60.

### 113. Über uns › Team: Kontakt-Knöpfe unter Max und Kevin
- Unter dem Text jeder Person steht jetzt eine Reihe kleiner, weisser Knöpfe mit orangem Symbol: E-Mail, Telefon und LinkedIn. Beim Darüberfahren werden sie schwarz.
  - **Max Schönpflug:** m.schoenpflug@scale-z.ch · +41 79 704 60 00 · [LinkedIn](https://www.linkedin.com/in/max-sch%C3%B6npflug-78478a20a/)
  - **Kevin Kigle:** k.kigle@scale-z.ch · +41 76 391 03 35 · [LinkedIn](https://www.linkedin.com/in/kevin-kigle/)
- Ein Klick auf E-Mail öffnet das Mailprogramm, auf Telefon ruft das Handy direkt an, LinkedIn öffnet sich in einem neuen Tab.
- In den strukturierten Daten von Max (Person) steht das LinkedIn-Profil als `sameAs`.
- CSS: Abschnitt 61 in `design-sand.css`.

### 114. Neue Titel: Max ist Managing Partner, Kevin ist Managing Director
- Auf der ganzen Website sind die alten Titel ersetzt (76 Dateien): sichtbare Texte, Bildbeschreibungen (alt-Texte) und die Angaben für Google (`jobTitle`).
- **Max Schönpflug:** vorher «Founder», «Gründer», «Gründer und Headhunter», «Gründer & Geschäftsführer», «Founder/Gründer von ScaleZ». Jetzt «Managing Partner» bzw. «Managing Partner bei ScaleZ».
- **Kevin Kigle:** vorher «Partner», «Partner und Headhunter», «Partner bei ScaleZ». Jetzt «Managing Director» bzw. «Managing Director bei ScaleZ».
- **Betroffen sind unter anderem:** Über uns, Team auf der Startseite, Autorenzeilen der Blogartikel, Abschlussblöcke mit Kevin oder Max auf allen Seiten, Stelleninserate und die Blogsuche.
- **Quentins Bausystem:** In `tools/build.mjs` stehen die Autoren mit den neuen Titeln, die Blog- und Jobseiten sind neu erzeugt (`build --vergleich`: alle aktuell, Tests 9/9).
- **Nicht geändert:** andere Bedeutungen von «Partner», etwa «Partner-Recruiter» oder «Kunden oder Partner».

### 115. Steuerrechner › Kantone: Platz je Kanton
- Im Block «Wie stark unterscheiden sich die Steuern nach Kanton?» steht vor jedem Kanton jetzt sein Platz in einem kleinen Kreis, von 1 (Zug, tiefste Steuern, Kreis orange) bis 19 (Solothurn, höchste Steuern, Kreis schwarz).
- Unter dem Titel der Liste steht neu: «Platz 1 zahlt am wenigsten Steuern, Platz 19 am meisten.»
- Screenreader lesen «Platz 1 Zug» usw. vor.
- Grundlage ist dieselbe wie bisher: Quellensteuertarife 2026, CHF 100'000, ledig, ohne Kirchensteuer. CSS: Abschnitt 62.

### 116. Steuerrechner › Kantone: Platz in der ganzen Schweiz statt 1 bis 19
- Wunsch Max: Die Zahl im Kreis ist jetzt der Platz unter **allen 26 Kantonen** der Schweiz, nicht mehr eine Durchnummerierung der Liste. Beispiele: Zug 1, Zürich 3, Luzern 13, St. Gallen 16, Bern 22, Solothurn 23.
- Die Plätze sind mit dem Rechner der Seite für alle 26 Kantone berechnet: gleiche Grundlage wie die Liste, also Quellensteuer 2026, CHF 100'000, ledig, ohne Kirchensteuer.
- Die Kantone, die nicht in der Liste stehen, sind im Hinweis unter dem Listentitel genannt, damit klar ist, warum Nummern fehlen: Wallis 15, Tessin 17, Genf 18, Waadt 21, Freiburg 24, Jura 25, Neuenburg 26.
- Der Hinweis erinnert ausserdem daran, den eigenen Wert im Rechner zu prüfen.
- Screenreader lesen «Platz 22 von 26 Bern» vor.
- Ersetzt die Nummerierung aus Nr. 115.

### 117. Steuerrechner › Kantone: Hinweis zum Platz unter die Liste verschoben
- Wunsch Max: Der Hinweis «Die Zahl im Kreis ist der Platz unter allen 26 Kantonen der Schweiz …» steht jetzt nicht mehr oben in der Karte. Er steht unter der Liste, direkt über der Quellenangabe («Steuern von Bund, Kanton und Gemeinde …»).
- Er ist als eigener weisser Kasten mit oranger Linie links hervorgehoben, damit man ihn sieht. Der Text ist unverändert.
- CSS: Abschnitt 63.

### 118. Über uns › Hero: Foto von Max und Kevin nebeneinander
- Wunsch Max: Oben bei «Jung. Hungrig. Verdammt gut.» standen zwei alte Porträts im Anzug, je eins von Max und von Kevin. Jetzt steht dort ein Foto, auf dem beide nebeneinander im Büro stehen, in schwarzen Pullovern.
- Desktop: rechts neben dem Titel. Handy: unter den Knöpfen, in voller Breite.
- Dateien: `assets/images/team-max-kevin-1100.webp` und `-700.webp`, aus dem Foto von Max. Das Bild hat eine Beschreibung für Screenreader.
- Die alten Anzug-Porträts bleiben im Ordner, weil sie noch auf anderen Seiten verwendet werden.
- CSS: Abschnitt 64.

### 119. Startseite › «Wer ist ScaleZ» neu gestaltet
- **Vorher:** Links stand der Text, rechts eine Liste mit Linien («Was wir tun», «Fachbereiche», «Region», «Standort»). Sie wirkte wie eine Tabelle und passte nicht zum Stil der neuen Seiten.
- **Jetzt Desktop:** Links das Foto von Max und Kevin, unten im Bild ein dunkles Namensschild. Rechts stehen von oben nach unten:
  - die Dachzeile «Über ScaleZ» mit orangem Strich,
  - der Titel «Wer ist ScaleZ.»,
  - der Text (unverändert, inklusive Link auf «Über uns»),
  - die vier Fakten als weisse Karten mit oranger Linie oben (2 × 2),
  - der Knopf «Mehr über ScaleZ», jetzt orange.
- **Jetzt Handy:** Erst der Text, dann die vier Karten untereinander und der Knopf, am Schluss das Foto.
- **Inhalt:** Texte und Fakten sind gleich geblieben. Der Text in den Karten steht linksbündig statt im Blocksatz.
- **CSS:** Abschnitt 65, Klasse `.sw2`. Das Foto ist dasselbe wie oben auf «Über uns» (`team-max-kevin-*.webp`).

### 120. Startseite › «Wer ist ScaleZ»: Text links, Foto rechts, Namen ohne Link
- Wunsch Max: Auf dem Desktop steht der Text jetzt links und das Foto rechts. Auf dem Handy bleibt die Reihenfolge gleich: Text, Karten, Knopf, Foto.
- «Max Schönpflug und Kevin Kigle» im Text ist kein Link mehr und nicht mehr orange unterstrichen. Zu «Über uns» führt der Knopf «Mehr über ScaleZ».
- Das Namensschild im Foto bleibt reiner Text, ohne Knopf.

### 121. Über uns: neuer Bereich «Unsere Vision»
- Wunsch Max: ein neuer, dunkler Bereich zwischen «Wofür wir stehen» und dem Team. Er unterbricht die hellen Abschnitte und fällt dadurch auf.
- **Kopf:** Dachzeile «Unsere Vision», Titel «Recruiting, dem man wieder **vertraut.**» (letztes Wort orange). Daneben ein kurzer Text: Fachkräfte und Unternehmen sollen bei Recruiting nicht mehr an Massenmails und leere Versprechen denken, sondern an einen Menschen, der zuhört, ehrlich ist und die richtigen Leute zusammenbringt.
- **Drei Karten:** Jede Karte stellt «Heute oft» (grau) und «Unser Ziel» (weiss, orange Marke) gegenüber.
  1. **Für Fachkräfte:** Anrufe ohne Plan → ein Ansprechpartner, der den Markt kennt und sich nur meldet, wenn es passt.
  2. **Für Unternehmen:** Stapel ungelesener Dossiers → wenige, passende Kandidaten, ehrlich eingeschätzt, schnell besetzt.
  3. **Für die Branche:** Personalabteilung, Fachabteilung und Berater reden aneinander vorbei → alle am selben Tisch, mit Klartext.
- **Schlusszeile:** «Vier Fachbereiche. Die ganze Deutschschweiz. Eine Besetzung nach der anderen.»
- **Texte:** Neu geschrieben und abgeleitet aus Aussagen, die schon auf der Website stehen (Haltung, Werte, Texte von Max und Kevin im Team). Keine neuen Zahlen oder Versprechen. **Bitte von Max bestätigen.**
- **CSS:** Abschnitt 66.

### 122. Über uns › «Unsere Vision» vereinfacht
- Wunsch Max: Nr. 121 war zu unruhig, mit zu vielen Schriftgrössen und Elementen links und rechts. Jetzt liest sich alles in einer Spalte von oben nach unten.
- **Aufbau:**
  1. Dachzeile «Unsere Vision».
  2. Titel «Recruiting, dem man wieder **vertraut.**»
  3. Ein Satz: Wir wollen, dass man bei Recruiting nicht mehr an Massenmails denkt, sondern an einen Menschen, der zuhört, ehrlich ist und die richtigen Leute zusammenbringt.
  4. Drei ruhige Spalten mit oranger Linie oben, je ein kurzer Titel und ein Satz: **Für Fachkräfte**, **Für Unternehmen**, **Für alle Beteiligten**.
- **Weggefallen:** die Karten mit Nummern, «Heute oft» und «Unser Ziel», der Text oben rechts und die Schlusszeile.
- Nur noch drei Schriftgrössen: Titel, Fliesstext und Spaltentitel. Auf dem Handy stehen die drei Spalten untereinander.

### 123. Über uns: Vision unter das Team, Autorenzeile auf drei Seiten entfernt
- **Über uns:** Der Bereich «Unsere Vision» steht jetzt unter dem Team. Die Reihenfolge ist: Hero, Haltung, Werte, Team, Vision, Abschluss.
- **Autorenzeile entfernt (Wunsch Max):** Die Zeile «Autor: … · Zuletzt aktualisiert …» mit kleinem Foto am Ende des Inhalts ist auf drei Seiten weg:
  - Über uns,
  - Blog-Übersicht,
  - Steuerrechner.
- Auf diesen Seiten machte ein Autor keinen Sinn. Die Angaben für Google im Seitenkopf bleiben.
- **Nicht geändert:** Die Autorenzeile steht weiterhin auf den einzelnen Blogartikeln und auf den übrigen Fachkräfte- und Unternehmensseiten.

### 124. Über uns: Geschichte, Mission und Vision, langfristige Ausrichtung
Wunsch Max: Die Seite soll zeigen, dass ScaleZ eine klare Idee, eine langfristige Strategie und eine konkrete Zukunftsvision hat. Neue Reihenfolge: Hero, Haltung, **Geschichte**, Werte, Team, **Mission und Vision**, **Langfristige Ausrichtung**, Abschluss.
- **Unsere Geschichte** (`#geschichte`, neu): «Wie ScaleZ entstanden ist.» Ein Satz Einleitung, dann ein Zeitstrahl mit drei Schritten:
  1. **Der Auslöser:** Max erlebt die Branche von innen.
  2. **Die Gründung:** Max gründet ScaleZ in Zürich mit dem Anspruch «ein Ansprechpartner, der mitdenkt».
  3. **Heute:** Max und Kevin führen ScaleZ gemeinsam, in vier Fachbereichen und der ganzen Deutschschweiz.
  - Bewusst **ohne Jahreszahlen**, weil im Projekt kein Gründungsjahr steht. Kann ergänzt werden.
- **Mission und Vision** (`#vision`, ersetzt den bisherigen Bereich «Unsere Vision»): Titel «Recruiting, dem man wieder vertraut.» Darunter Mission und Vision als zwei Blöcke nebeneinander. Danach «Was das konkret heisst» mit den drei Spalten für Fachkräfte, Unternehmen und alle Beteiligten. Alle Blöcke haben denselben Stil.
- **Langfristige Ausrichtung** (`#ausrichtung`, neu): «Wohin wir wollen.» mit vier Grundsätzen als Karten wie bei den Werten:
  1. Tiefe statt Breite
  2. Beziehungen statt Einzelfälle
  3. Wachstum mit Haltung
  4. Wissen teilen
- **Texte:** Abgeleitet aus Aussagen, die schon auf der Website stehen (Haltung, Werte, Texte von Max und Kevin, Angebote wie Lohnvergleiche und Steuerrechner). Keine erfundenen Zahlen oder Daten. **Bitte von Max bestätigen.**
- **CSS:** Abschnitt 67.

### 125. Blog: «Passende Jobs» unter den Artikeln
- Wunsch Max: Unter einem Blogartikel stehen, wenn es passt, bis zu drei offene Stellen als Karten. Sie stehen im Abschnitt «Offene Stellen · Passende Jobs.», über «Weitere Beiträge», mit dem Knopf «Alle Jobs ansehen». So kommt man vom Blog direkt zu den Jobs.
- **So wird ausgewählt** (automatisch beim Bauen, `passendeStellen()` in `tools/build.mjs`):
  - Wörter aus dem Stellentitel, die im Artikel vorkommen, geben Punkte: im Artikeltitel 4, im Kurztext oder in der Einleitung 2, im Text 1.
  - Passt die Branche der Stelle zu den Fachbereichen des Artikels, gibt es 2 Punkte dazu.
  - Allgemeine Wörter wie «Projektleiter» oder «Elektro» zählen wenig.
  - Ab 2 Punkten erscheint eine Stelle, die besten drei werden gezeigt. Es kommen nur offene Stellen in Frage.
- **Beispiel:** Unter «Lohn Projektleiter Gebäudeautomation Schweiz 2026» stehen «Projektleiter Gebäudeautomation», «Projektleiter Heizung, Lüftung und Klima» und «Verkaufsingenieur HLK und Gebäudeautomation».
- **Wo es erscheint:** heute unter 8 von 17 Artikeln. Allgemeine Artikel ohne Fachbereich, etwa «Lohn nach Vereinbarung», zeigen keine Jobs.
- **Für Quentin:** Die Vorlage `vorlagen/artikel.html` hat einen neuen Block `{{#hatJobs}}`. Die Artikel sind neu gebaut, `--vergleich` meldet alle aktuell, die Tests laufen 9/9. Wenn sich die Stellen ändern, ändern sich die Karten beim nächsten Build automatisch.

### 126. Admin › Blog: Bilder hochladen (Titelbild und Bilder im Text)
Wunsch Max: Im Admin-Bereich sollen sich bei Blogbeiträgen Bilder hochladen lassen, die dann im Artikel erscheinen.
- **Titelbild** (neuer Bereich im Editor, zwischen «Kurztext und Einleitung» und «Bei Google»):
  - Knopf «Bild hochladen» für JPG, PNG oder WebP, bis 15 MB.
  - Danach eine grosse Vorschau, «Anderes Bild wählen» und «Bild entfernen».
  - Das Feld «Was ist auf dem Bild zu sehen?» (alt-Text) erscheint, sobald ein Bild da ist. Fehlt der Text, meldet die Prüfliste es.
- **Bild im Text** (neuer Knopf «Bild» in der Werkzeugleiste): Datei wählen, im Dialog Beschreibung und freiwillige Bildunterschrift eingeben. Das Bild kommt als eigener Block unter den Absatz, in dem der Cursor steht.
- **Im Browser verkleinert:** Jedes Bild wird auf höchstens 1600 Pixel Breite gebracht und als WebP gespeichert. Ist es kleiner als 1200 Pixel, warnt der Editor, dass es unscharf wirken kann.
- **Vorschau:** Titelbild und Bilder im Text erscheinen sofort in der Vorschau (Computer und Handy).
- **Auf der Website:** Das Titelbild steht oben in der weissen Text-Tafel des Artikels, mit runden Ecken und als `og:image` für LinkedIn und WhatsApp. Bilder im Text stehen in voller Breite, mit Bildunterschrift in Grau darunter (CSS Abschnitt 68).
- **Für Quentin, wichtig:**
  - Der Admin ist noch ein Entwurf ohne Server. Bilder liegen wie alle Admin-Daten als `data:`-Adresse im Browser (sessionStorage, Platz für ein paar Bilder).
  - Beim echten Speichern über `/api/admin/` muss der Server jedes Bild als Datei unter `assets/images/blog/` ablegen.
  - Danach im Artikel-JSON `bild` auf `assets/images/blog/<datei>.webp` setzen, dazu `bildAlt` und wenn möglich `bildBreite`/`bildHoehe`. Im Text `src` auf `/assets/images/blog/<datei>.webp` setzen.
  - `tools/build.mjs` prüft das: Ein Bild muss unter `assets/images/blog/` liegen, es muss die Datei geben, und es braucht eine Beschreibung. `data:`-Adressen lässt der Build nicht durch.
  - Die Vorlage `vorlagen/artikel.html` hat dafür die neuen Blöcke `{{#hatBild}}`. Den Ordner `assets/images/blog/` gibt es jetzt, er ist noch leer.
- Getestet mit Playwright: Upload, Bild im Text, Vorschau, Speichern und neu Laden, keine Fehler in der Konsole. Der Build mit einem Testbild läuft durch, das Testbild ist wieder entfernt. Build `--vergleich` und Tests 9/9 sind ok.

### 127. Jobs: Suche mit Enter und automatisches Scrollen zu den Treffern
- Wunsch Max: Wer im Jobs-Suchfeld zum Beispiel «Projektleiter» eingibt und Enter drückt oder auf «Jobs anzeigen» klickt, soll die Treffer sofort sehen.
- **Vorher:** Die Suche lief zwar, aber die Treffer lagen unterhalb des sichtbaren Bereichs. Die Seite blieb oben beim Bild stehen, und es sah aus, als sei nichts passiert.
- **Jetzt:** Nach Enter oder Klick gleitet die Seite sanft zur Stellenliste mit «Alle Jobs.», den Filtern und der Trefferzahl, knapp unter der Kopfleiste.
- Auf dem Handy schliesst sich dabei die Tastatur.
- Wer im Betriebssystem «weniger Bewegung» eingestellt hat, springt ohne Animation.
- Technik: `zuDenTreffern()` in `assets/js/job-search.js`, aufgerufen in `submit()`. Das gilt auch, wenn ein Ort aus den Vorschlägen gewählt wird.

### 128. Ganze Website: alle Texte einheitlich im Blocksatz
- Wunsch Max: Überall, auf jeder Seite und Unterseite, sollen die Texte im Blocksatz stehen. Das sind Absätze, Listen, Kartentexte, Teamtexte, Zeitstrahl, Mission und Vision, Heros, Blogartikel, Stellen und Steuerrechner. So entsteht ein cleanes, einheitliches Bild.
- **Vorher:** ein Mix. Die meisten Texte waren linksbündig, ein paar standen im Blocksatz, etwa der Fachkräfte-Ablauf und die Fachbereich-Heros.
- **Jetzt:** Die Prüfung über alle 73 Seiten zählt 1334 längere Texte im Blocksatz und 0 linksbündige.
  - Die automatische Silbentrennung (Deutsch) hält die Wortabstände klein.
  - Die letzte Zeile eines Absatzes bleibt linksbündig.
  - Drei bewusst zentrierte Hinweise bleiben zentriert: leere Trefferliste, sowie Hinweis und Kontakt im Seitenkasten der Stellen.
- **Hinweis:** In sehr schmalen Spalten auf dem Handy entstehen im Blocksatz gelegentlich etwas grössere Wortabstände. Das ist bei Blocksatz normal.
- **Technik:** CSS Abschnitt 69 in `design-sand.css`, in einer eigenen Cascade Layer `blocksatz`. Wichtige Angaben (`!important`) in einer Layer schlagen alle älteren `text-align: left !important` ausserhalb, ohne dass man jede Regel einzeln anfassen muss. Zurücknehmen: Abschnitt löschen.

### 129. Über uns: professionellere Hauptüberschrift
- Wunsch Max: Die Überschrift soll professioneller klingen.
- **Vorher:** «Jung. Hungrig. Verdammt gut.»
- **Jetzt:** «Spezialisiert. Persönlich. Verlässlich.» Der gleiche Dreiklang, das letzte Wort wie bisher in Orange. Die drei Wörter stehen für die Fachbereiche, den direkten Ansprechpartner und langfristige Beziehungen, passend zur neuen Mission und Ausrichtung.

### 130. Über uns: Bereich «Unsere Haltung» neu gestaltet
- Wunsch Max: Der bisherige grosse Satz («Wir sind kein Konzern und wollen keiner sein…») war zu aussagelos. Der Bereich soll neu und besser werden, gern mit einem anderen Bild.
- **Neu:**
  - Links steht ein Foto von Kevin vor einem Eingang mit Bäumen, das bisher auf der Seite nicht vorkam (`team-kevin-brennerei`). Unten links ein Namensschild «Kevin Kigle, Managing Director».
  - Rechts steht der Titel «Kein Konzern. Mit Absicht.», «Mit Absicht» ist orange unterstrichen. Darunter ein kurzer Satz und eine weisse Tafel mit dem direkten Vergleich «Grosse Agentur / ScaleZ» in vier Punkten:
    - Kontakt: Hotline und wechselnde Berater / Max oder Kevin, vom ersten Gespräch bis zum Vertrag
    - Entscheidungen: Freigaben über mehrere Stufen / Kurze Wege: Wer mit dir spricht, entscheidet auch
    - Vorgehen: Lebensläufe im Massenversand / Wenige, geprüfte Profile, nur mit deinem Okay
    - Fokus: Jede Branche, jede Stelle / Vier Fachbereiche, die wir wirklich kennen
  - Grosse Agentur ist grau mit ×, ScaleZ schwarz mit orangem ✓.
- **Handy:** Titel, dann die Punkte untereinander, das Bild darunter im Querformat.
- **Blocksatz:** Die kurzen Zellen der Vergleichstabelle bleiben linksbündig, denn im Blocksatz rissen sie grosse Lücken. Der Satz darüber steht wie alles andere im Blocksatz.
- Die Aussagen sind aus dem bisherigen Satz («schnelle Entscheidungen, persönlicher Kontakt, null Bürokratie») und aus Texten der Website abgeleitet. Bitte von Max bestätigen.
- Technik: CSS Abschnitt 70 in `design-sand.css`, und Abschnitt 69 nimmt `.uu2-vergleich` aus dem Blocksatz aus. Vorlesbar: Jede Zelle sagt «Bei grossen Agenturen:» bzw. «Bei ScaleZ:».

### 131. Über uns › Haltung: Stockfoto statt Foto von Kevin
- Wunsch Max: Im Bereich «Kein Konzern. Mit Absicht.» soll ein Bild von Pexels stehen, kein Bild von uns.
- **Neu:** Pexels-Foto 8124251, frei nutzbar nach der Pexels-Lizenz. Zwei Männer stehen locker mit Kaffee am Bürofenster und reden persönlich miteinander, das passt zu «kurze Wege, persönlicher Kontakt».
  - Auf 4:5 zugeschnitten, als `assets/images/haltung-gespraech-480/720/1100.webp` (20 bis 62 KB).
  - Das Namensschild «Kevin Kigle» ist entfernt, der Alt-Text ist angepasst.
  - Auf dem Handy wird das Bild im Querformat gezeigt.
- Das Foto `team-kevin-brennerei` wird damit auf der Website nicht mehr verwendet. Die Datei bleibt im Ordner.

### 132. Blocksatz nur für Fliesstext, Überschriften sauber umbrochen, «Unsere Zahlen» mit längeren Texten
Korrektur Max: Der Blocksatz hatte sich auch auf Titel übertragen, z.B. die Kacheln «Alles für Fachkräfte im Überblick» auf der Startseite, mit grossen Lücken. Blocksatz gehört nur zu richtigen Texten.
- **Blocksatz (CSS Abschnitt 69 neu gefasst):**
  - Im Blocksatz stehen nur Absätze, Beschreibungen und Listenpunkte, die selbst nur Text enthalten.
  - Nicht mehr im Blocksatz: Titel, Namen, Rollen, Zahlen, Löhne, Dachzeilen, Chips, Zitate in grosser Schrift, grosse Aussagesätze und Kacheln mit Links.
  - Ebenfalls nicht im Blocksatz: Häkchen- und Stichpunktlisten mit Vorteilen. Einleitungen (`.lede`) und Quellenlisten mit Links stehen dagegen im Blocksatz.
  - Eine automatische Prüfung über alle 73 Seiten (Computer und Handy) findet keine mehrzeiligen Titel oder fetten oder grossen Texte mehr im Blocksatz.
  - Die Silbentrennung ist etwas feiner eingestellt, damit weniger Lücken entstehen.
- **Startseite «Unsere Zahlen sprechen für sich»:**
  - Die vier Erklärtexte sind länger, ungefähr gleich lang und nutzen die volle Spaltenbreite. Auf dem Computer sind alle vier Spalten gleich hoch (je 5 Zeilen).
  - Die Aussagen stammen von «Warum ScaleZ», dem Ablauf und der Fachkräfte-Seite: Suchfrist ohne zusätzliches Honorar verlängerbar, nur Personen, die fachlich passen und wechseln möchten, fester Ansprechpartner, Antwort innert zwei Arbeitstagen.
  - Auf dem Handy stehen die Zahlen untereinander statt in zwei schmalen Spalten.
- **Startseite «Die Köpfe hinter ScaleZ»:** Der Titel bricht jetzt sauber um, «ScaleZ» steht auf der zweiten Zeile (vorher «Die Köpfe / hinter ScaleZ»).
- **Hero-Titel auf allen Seiten:**
  - Gezielte Umbrüche an sinnvollen Stellen, z.B. «Häufige Fragen / von Fachkräften.», «Noch Fragen? / Hier die Antworten.», «Warum Sie mit uns / zusammenarbeiten sollten.» (vorher z.B. «Häufige / Fragen von / Fachkräften.»).
  - Der farbige zweite Teil (z.B. «deinen nächsten Job.») steht immer auf eigener Zeile. Ausnahme: «Let’s Talk» auf Kontakt bleibt einzeilig.
  - «Was Fachkräfte über ScaleZ sagen.» heisst neu «Was Fachkräfte über uns sagen.», damit es auf zwei Zeilen passt.
- **Handy:**
  - Alle Hero-Titel sind gleich gross, 2.4 rem. Vorher waren es je nach Seite 35 bis 52 px, die grossen brachen in vier bis fünf Zeilen.
  - Die langen SEO-Titel der Unternehmen-Seiten sind 2 rem gross.
  - Lange Titel brechen dort ohne die zusätzlichen Computer-Umbrüche um (`br.br-gross`).
- Alle Seiten geprüft: keine Fehler, kein Überlauf, Kontrast in Ordnung. Build `--vergleich` ist aktuell.

### 133. Startseite: Knöpfe der Suchkarte zentriert, Jobs-Suche mit «Beruf oder Stichwort»
- **Startseite, Suchkarte im Hero:**
  - «Job finden», «Fachkräfte finden», «Jobs anzeigen» und «Fachkräfte anfragen» standen bisher linksbündig ohne Innenabstand. Der erste Buchstabe klebte dadurch am Rand.
  - Die Beschriftungen stehen jetzt mittig im Knopf und haben links und rechts Innenabstand.
  - Datei: `assets/css/design-sand.css`, Abschnitt 73.
- **Jobs-Seite, Suchfeld:**
  - Der Platzhalter heisst jetzt «Beruf oder Stichwort» statt «Beruf, Stichwort oder Ort».
  - Den Ort gibt man im Feld rechts daneben ein.
  - Datei: `jobs/index.html`.
- Geprüft auf Computer und Handy: keine Konsolenfehler.

### 134. Über uns komplett neu aufgebaut: vier Kapitel mit rotem Faden
- **Neue Reihenfolge.** Die Seite erzählt in vier nummerierten Kapiteln:
  - 01 Woher wir kommen (Geschichte)
  - 02 Wer dahinter steht (Team)
  - 03 Wie wir arbeiten (Haltung und Werte)
  - 04 Wohin wir wollen (Mission, Vision und Grundsätze)
  - Vorher waren Mission, Vision und «Langfristige Ausrichtung» drei getrennte Bereiche. Jetzt sind sie ein gemeinsames Kapitel.
- **Hero:**
  - Die Einleitung sagt sachlich, wer ScaleZ ist: Personalvermittlung aus Zürich, vier Fachbereiche, geführt von Max und Kevin. «Corporate-Muff» ist raus.
  - Unter Titel und Bild steht eine Kapitel-Leiste mit vier Sprungmarken.
- **Einheitliche Kapitelköpfe:**
  - Jedes Kapitel hat eine Dachzeile mit Nummer, z.B. «01 / Woher wir kommen», und eine grosse Überschrift in der Standardgrösse der Website.
  - Rechts daneben steht eine Einleitung, auf dem Handy darunter.
- **Grössere Zwischenüberschriften:**
  - «Vier Werte, an denen du uns messen kannst.» und «Vier Grundsätze für den Weg dorthin.» sind jetzt grosse, mit einer Linie abgesetzte Zwischentitel.
  - «Unsere Mission» und «Unsere Vision» sind gross statt klein.
  - Alle Titel von Schritten und Karten sind gleich gross.
- **Mehr Inhalt:**
  - Die Texte zu Geschichte, Werten, Mission, Vision und Grundsätzen sind ausführlicher.
  - Neue Einleitungen bei Geschichte, Team und «Wohin wir wollen».
- **Mission und Vision:**
  - Zwei dunkle Tafeln mit den Marken «Heute» und «Morgen».
  - Darunter stehen die vier Grundsätze in zwei ruhigen Spalten.
- **Abschluss:** «Lernen wir uns kennen.» spricht Fachkräfte und Unternehmen an, mit den Knöpfen «Lebenslauf hochladen» und «Stelle besetzen».
- **Entfallen:**
  - Die drei kurzen Spalten «Für Fachkräfte / Für Unternehmen / Für alle Beteiligten». Ihr Inhalt steckt jetzt in Mission, Vergleich und Abschluss.
  - Der Anker `#ausrichtung`. Keine Seite verlinkt darauf.
- **Dateien:** `ueber-uns/index.html` und `assets/css/design-sand.css`, Abschnitt 74.
- **Geprüft** auf Computer und Handy: keine Fehler, Kontrast in Ordnung, kein Überlauf, alle Bilder vorhanden.
- **Bitte von Max bestätigen:** die neuen und längeren Texte.

### 135. Über uns: Einleitungen neben den Kapitelüberschriften entfernt, «Wie wir arbeiten» ohne Bild neu gestaltet
- **Einleitungen entfernt.** Bei 01 (Woher wir kommen), 02 (Wer dahinter steht) und 04 (Wohin wir wollen) ist der Text rechts neben der Überschrift weg. Die Kapitelköpfe bestehen jetzt nur aus Dachzeile und Überschrift.
- **Kapitel 03 «Wie wir arbeiten» komplett neu:**
  - Neue Überschrift: «Wir sind kein Konzern und wollen auch keiner werden.»
  - Kein Bild mehr. Das Pexels-Bild bleibt in `assets/images/`, wird aber nicht mehr verwendet.
  - Statt Bild und Tabelle stehen zwei grosse Tafeln nebeneinander: links «Grosse Agentur» (weiss, gedämpft, ×), rechts «ScaleZ» (dunkel, ✓ in Orange).
  - In beiden Tafeln stehen dieselben vier Punkte auf gleicher Höhe: Kontakt, Entscheidungen, Vorgehen, Fokus.
  - Dazwischen sitzt ein oranger «vs»-Kreis.
  - Auf dem Handy stehen die beiden Tafeln untereinander, die kurzen Vergleichstexte sind linksbündig statt im Blocksatz.
  - Die vier Werte darunter bleiben wie bisher.
- **Dateien:** `ueber-uns/index.html` und `assets/css/design-sand.css`, Abschnitt 75. Im Blocksatz-Abschnitt 69 ist `.uu3-vs` ausgenommen.
- **Geprüft** auf Computer und Handy: keine Fehler, Kontrast in Ordnung, kein Überlauf.

### 136. Steuerrechner: Kantonsvergleich eins nach oben
- Der Bereich «Wie stark unterscheiden sich die Steuern nach Kanton?» steht jetzt direkt nach «Das Wichtigste in Kürze», also vor «Wie viel bleibt von meinem Bruttolohn?».
- Neue Reihenfolge: Rechner, Das Wichtigste in Kürze, Kantone, Bruttolohn, Quellensteuer, anderer Kanton, So rechnen wir, Abschluss, FAQ.
- Inhalt und Gestaltung sind unverändert.
- Datei: `fachkraefte/steuerrechner/index.html`.
- Geprüft: keine Fehler, kein Überlauf auf dem Handy.

### 137. Steuerrechner: 26 Kantonsseiten, Kantonsliste automatisch, Luzern korrigiert
- **26 neue Seiten**, eine pro Kanton, z.B. `/fachkraefte/steuerrechner/zuerich/`. Ziel: bei Suchen wie «Steuern Kanton Zürich» oder «Netto 100'000 Zug» bei Google und in KI-Antworten erscheinen.
- **Inhalt jeder Seite:**
  - Hero mit der Antwort in einem Satz (netto bei CHF 100'000, Steuern, Platz unter 26 Kantonen) und drei Kennzahlen.
  - Lohntabelle CHF 60'000 bis 200'000: Sozialabzüge, Steuern, netto pro Jahr und Monat.
  - Familie: Steuern und Netto für ledig, alleinerziehend, verheiratet mit einem Einkommen, mit zwei Kindern, beide berufstätig.
  - Vergleich mit den Nachbarkantonen als Balken, der Kanton der Seite in Orange.
  - Offene Stellen im Kanton. Gibt es keine, dann aus den Nachbarkantonen.
  - Vier häufige Fragen, auch als FAQ-Daten für Google.
  - Links auf alle anderen Kantone und der gleiche Abschluss mit Kevin wie auf der Steuerrechner-Seite.
- **Immer aktuell:**
  - Die Seiten erzeugt `tools/build.mjs` aus `vorlagen/steuer-kanton.html` und den Tarifdaten.
  - Gerechnet wird mit dem neuen `lib/steuer.mjs`, das genau wie der Rechner im Browser rechnet. Ein neuer Test prüft das.
  - Neue Tarife (z.B. 2027) und neue Stellen fliessen beim nächsten Build automatisch ein.
- **Kantonsliste auf der Steuerrechner-Seite:**
  - Wird jetzt ebenfalls vom Build erzeugt, zwischen den Markierungen `KANTON-LISTE`.
  - Jeder Kanton ist ein Link auf seine Seite.
- **Fehler korrigiert:**
  - Luzern stand mit CHF 12'070 (Platz 13) in der Liste. Das war der Wert **mit** Kirchensteuer.
  - Ohne Kirchensteuer, wie die Liste beschriftet ist, zeigt der Rechner CHF 11'280, also Platz 11.
  - Damit ist die Korrektur aus Eintrag 99 rückgängig gemacht. Glarus und Thurgau rücken auf Platz 12 und 13.
- **Stellenseiten:** Der Link «Nettolohn berechnen» heisst jetzt «Netto im Kanton …» und führt auf die Seite des Kantons der Stelle.
- **Handy:**
  - Die Tabellen erscheinen als Karten, ohne seitliches Scrollen.
  - Startseite: «Fachkräfte finden» passte auf sehr schmalen Handys (320 px) nicht in den Umschalter. Die Schrift ist dort jetzt etwas kleiner.
- **Dateien:**
  - `lib/steuer.mjs`, `vorlagen/steuer-kanton.html`, `tools/build.mjs`, `tools/test_build.mjs`, `vorlagen/stelle.html`
  - `assets/css/design-sand.css`, Abschnitte 73b, 76 und 76b
  - die 26 Kantonsseiten und `fachkraefte/steuerrechner/index.html`
- **Geprüft:**
  - 26 Kantonsseiten, die Steuerrechner-Seite und die Startseite: keine Fehler, kein Überlauf, alle Bilder da.
  - Tests 10/10.

### 138. Auffindbarkeit bei Google und KI: robots.txt, sitemap.xml, llms.txt, Firmendaten
- **`robots.txt`:**
  - Erlaubt allen Suchmaschinen und ausdrücklich den KI-Crawlern alle öffentlichen Seiten: ChatGPT (GPTBot, OAI-SearchBot), Claude, Perplexity, Google, Apple, Bing.
  - Gesperrt sind nur `/admin/` und die Modul-Bibliotheken.
  - Verweist auf die Sitemap.
- **`sitemap.xml`:**
  - Liste aller öffentlichen Seiten für Google und Bing: 25 Seiten, 26 Kantonsseiten, offene Stellen und Blogartikel, zusammen 90 Adressen.
  - Erzeugt vom Build, also immer aktuell. Abgelaufene Stellen und noindex-Seiten fehlen bewusst.
- **`llms.txt`:**
  - Kurzbeschreibung von ScaleZ für KI-Systeme: wer, wo, welche Fachbereiche, Kontakt, Arbeitsweise.
  - Dazu die wichtigsten Seiten mit einem Satz Erklärung, alle Kantonsseiten mit Kennzahlen und die neusten Artikel.
  - Erzeugt vom Build.
- **Firmendaten für Google und KI (Startseite, strukturierte Daten):** Neu sind Rechtsform «ScaleZ GmbH», eine Beschreibung, das LinkedIn-Firmenprofil, die Fachgebiete und Max und Kevin als Personen mit ihren LinkedIn-Profilen.
- **Titel gekürzt:**
  - «Leistungen» (81 Zeichen) und «Warum wir» (74 Zeichen) waren zu lang, Google schneidet nach etwa 60 Zeichen ab.
  - Die Beschreibungen von «Leistungen» und «Blog» sind auf unter 160 Zeichen gekürzt.
- **Wichtig für den Livegang (Quentin):** In `_headers` steht für alle Seiten `X-Robots-Tag: noindex`, das gilt für die Netlify-Vorschau. Diese Zeile muss beim Umzug auf www.scale-z.ch weg, sonst nimmt Google keine Seite auf.

### 139. Stellen verlängern sich automatisch alle 60 Tage
- **Neu:**
  - Ist bei einer Stelle «Automatisch verlängern» eingeschaltet, wird sie alle 60 Tage neu veröffentlicht.
  - Am Ablauftag bekommt sie ein neues Publikationsdatum und eine neue Frist 60 Tage später.
  - Sie rutscht in der Stellenliste wieder nach oben, und Google bekommt das neue Datum (`datePosted`, `validThrough`).
- **Wie es funktioniert:**
  - Der Build rechnet das neue Datum beim Bauen aus (`verlaengert` in `lib/job-schema.mjs`). Die Datei der Stelle in `content/jobs/` bleibt unverändert.
  - Ausprobiert für den 1. März 2027: Alle 22 Stellen sind noch online, der Polier Hochbau zum Beispiel mit «Publiziert 19.02.2027», Frist 20.04.2027.
- **Eingeschaltet** bei allen 22 Stellen, die heute offen sind.
  - Die 6 abgelaufenen bzw. besetzten Stellen bleiben aus, sonst kämen sie wieder auf die Website.
  - Ausschalten geht pro Stelle im Admin.
- **Täglicher Build:**
  - Neu ist `.github/workflows/taeglich-bauen.yml`. Diese Automatik stösst jeden Morgen um ca. 05:15 einen Netlify-Build an. Erst damit rollen die Daten weiter, und abgelaufene Stellen ohne Automatik verschwinden pünktlich.
  - **Einmal einrichten (Quentin):** Build-Hook in Netlify anlegen und als GitHub-Secret `NETLIFY_BUILD_HOOK` speichern. Die Anleitung steht oben in der Datei. Die Automatik läuft nur auf dem Standard-Branch (main).
- **Admin:** Die Texte zur Automatik beschreiben jetzt die neue Regel. Vorher stand dort: «30 Tage dazu, alle 60 Tage nachfragen».
- **Wichtig:** Besetzte Stellen im Admin offline nehmen oder die Automatik ausschalten. Sonst bleiben sie für immer online, und Google wertet dauerhaft wiederkehrende Stellen, die es nicht mehr gibt, negativ.
- **Tests:** neuer Test für die Verlängerung, 11/11 bestanden.

### 140. Regionen-Seiten und vier Antwortartikel für Google und KI
- **Regionen-Seiten:**
  - Neu sind `/regionen/` als Übersicht und eine Seite pro Region: Zürich, Basel, Bern, Aargau, Solothurn, Zug und Luzern.
  - Ziel: bei Suchen wie «Headhunter Zürich» oder «Personalvermittlung Basel» bei Google und in KI-Antworten erscheinen.
- **Inhalt jeder Region:**
  - Hero mit einer Antwort in einem Satz und den offenen Stellen.
  - Ein kurzer Text zum Arbeitsmarkt der Region. Er enthält nur allgemein Bekanntes, keine eigenen Zahlen.
  - Die vier Fachbereiche als Karten.
  - Offene Stellen der Region, sonst aus den Nachbarkantonen.
  - Netto bei CHF 100'000 in den Kantonen der Region mit Link zur Kantonsseite.
  - Vier Fragen und Antworten. Die Aussagen sind wortgleich zur Unternehmens-FAQ: Honorar als Prozentsatz, erste Profile ab Woche 2, 23 Tage.
  - Links auf die anderen Regionen und ein Abschluss mit Max.
- **Strukturierte Daten:** WebPage, Brotkrumen, Service mit Einzugsgebiet (Kanton) und FAQPage.
- **Immer aktuell:** Die Seiten erzeugt `tools/build.mjs` aus `vorlagen/region.html` und `vorlagen/regionen.html`. Die Regionen und ihre Texte stehen in `REGIONEN` in `tools/build.mjs`.
- **Verlinkt:**
  - Unternehmens-FAQ («In welchen Regionen sucht ihr?»): jede Region ist ein Link.
  - Die Kantonsseiten der 8 betroffenen Kantone zeigen «Personalvermittlung in der Region …».
  - Die Regionen stehen auch in Sitemap und `llms.txt`.
- **Vier neue Blogartikel**, jeweils mit der Antwort direkt in der Einleitung:
  - «Was kostet ein Headhunter in der Schweiz?» (Max, Für Unternehmen). **Bitte prüfen:** Der Artikel nennt «marktüblich etwa 20 bis 30 Prozent» des Bruttojahreslohns. Das ist eine allgemeine Marktspanne, keine ScaleZ-Zahl. Die Konditionen von ScaleZ sind wie in der FAQ beschrieben, ohne Prozentzahl.
  - «Lohnt sich ein Headhunter für Fachkräfte?» (Kevin, Headhunting)
  - «Wie finde ich einen guten Personalvermittler?» (Max, Für Unternehmen)
  - «Headhunter, Personalvermittler oder Temporärbüro: Was ist der Unterschied?» (Kevin, Headhunting)
- **CSS:** Abschnitt 77, vier Karten pro Reihe für Fachbereiche und Regionen.
- **Test repariert:**
  - Der Test «Abgelaufene verschwinden» übernahm seit Eintrag 139 die eingeschaltete Automatik einer echten Stelle. Die Automatik ist im Test jetzt ausgeschaltet.
  - Die Testkopie enthält jetzt auch `unternehmen/`.
  - Tests 11/11.
- **Geprüft:** Regionen, Übersicht, Artikel, Blog und Unternehmens-FAQ: keine Fehler, kein Überlauf, alle Bilder da, Kontrast in Ordnung.

### 141. «Wo wir vermitteln»: im Menü, auf beiden Ablauf-Seiten und in beiden FAQ
- **Menü:** In «Für Fachkräfte» und «Für Unternehmen» steht direkt unter «Ablauf mit ScaleZ» der neue Punkt «Wo wir vermitteln». Er führt zur Übersicht `/regionen/`. Geändert ist die Kopfzeile auf allen 109 Seiten.
- **Ablauf-Seiten:** Auf «Ablauf mit ScaleZ» für Fachkräfte und für Unternehmen gibt es einen kurzen Überblick «Wo wir Fachkräfte vermitteln». Er besteht aus einem Satz, den sieben Regionen als Links und dem Knopf «Alle Regionen ansehen».
  - Für Fachkräfte steht er nach «Was erwartet dich bei ScaleZ?».
  - Für Unternehmen steht er vor dem Abschluss mit Max.
- **FAQ für Fachkräfte:** Neue Frage «In welchen Regionen vermittelt ihr Stellen?» im Block «Ablauf», mit Knopf «Wo wir vermitteln». Der Block hat jetzt 5 Fragen, die Frage steht auch in den FAQ-Daten für Google.
- **FAQ für Unternehmen:** Die bestehende Frage «In welchen Regionen sucht ihr?» hat zusätzlich den Knopf «Wo wir vermitteln».
- **CSS:** Abschnitt 78.
- **Geprüft:** Ablauf-Seiten, beide FAQ, Regionen, Jobs, ein Artikel und eine Kantonsseite: keine Fehler, kein Überlauf, Kontrast in Ordnung. Tests 11/11.

### 142. «Wo wir vermitteln» wieder aus dem Menü, dafür mehr Regionen auf den Ablauf-Seiten
- **Menü:** Der Punkt «Wo wir vermitteln» aus Eintrag 141 ist aus «Für Fachkräfte» und «Für Unternehmen» wieder entfernt, auf allen 109 Seiten. Wunsch von Max: Das Menü bleibt wie vorher.
- **Ablauf-Seiten** (Fachkräfte und Unternehmen), Abschnitt «Wo wir Fachkräfte vermitteln»:
  - Neben den 7 Regionen mit eigener Seite (weisse Punkte mit Link) stehen jetzt auch St. Gallen, Thurgau, Schaffhausen, Appenzell, Graubünden, Glarus, Schwyz, Uri, Obwalden und Nidwalden.
  - Diese Regionen haben noch keine eigene Seite. Sie erscheinen deshalb als Punkte mit Rand, ohne Fläche und ohne Link (CSS Abschnitt 78b).
  - Darunter steht wie bisher der Knopf «Alle Regionen ansehen».
- **Unverändert:** Die Fragen mit Knopf in beiden FAQ bleiben.
- **Geprüft:**
  - Alle 102 öffentlichen Seiten sind von der Startseite aus mit höchstens zwei Klicks erreichbar.
  - Keine Fehler, kein Überlauf.

### 143. «Wo wir Fachkräfte vermitteln» neu gestaltet (beide Ablauf-Seiten)
- **Vorher:** eine Reihe runder Knöpfe mit Regionsnamen. Gefiel nicht und passte nicht zum Rest der Seite.
- **Jetzt** wie die übrigen Abschnitte aufgebaut:
  - **Links:** Titel, für Unternehmen mit der Überschrift «Regionen» darüber, dann die Einleitung mit dem orangen Strich und der Knopf «Alle Regionen ansehen».
  - **Rechts:** eine weisse Karte mit dem orangen Strich oben, wie die übrigen Karten der Seite.
    - Darin die 7 Regionen mit eigener Seite als Zeilen: Name, Zahl der offenen Stellen und oranger Pfeil.
    - Darunter «Ausserdem: St. Gallen, Thurgau, Schaffhausen, Appenzell, Graubünden, Glarus, Schwyz, Uri, Obwalden und Nidwalden».
  - **Handy:** Text und Karte stehen untereinander.
- **Immer aktuell:** Die Zeilen mit der Zahl der offenen Stellen erzeugt `tools/build.mjs`, zwischen den Markierungen `WO-REGIONEN` auf beiden Ablauf-Seiten.
- **CSS:** Abschnitt 78 ersetzt, 78b entfällt.
- **Geprüft:** keine Fehler, kein Überlauf. Tests 11/11.

### 144. Alle 21 Blogartikel überarbeitet: Kurz gesagt, Fragen, Quellen, Knöpfe, Bilder
- **Neu in jedem Artikel** (Vorlage `vorlagen/artikel.html`, Daten in `content/blog/<slug>.json`):
  - **Kasten «Kurz gesagt»** oben (Feld `kurz`): 3 bis 4 Kernaussagen, sandfarben mit orangem Strich links.
  - **«Häufige Fragen»** unten (Feld `fragen`): 3 Fragen zum Aufklappen, gleiche Optik wie die FAQ-Seiten. Geht zusätzlich als FAQPage-Daten an Google.
  - **«Wie geht es weiter?»** (Feld `weiter`): 3 Knöpfe, z.B. «Lebenslauf senden», «Offene Stellen ansehen», «Netto vom Brutto berechnen».
  - **«Quellen»** (Feld `quellen`): nummerierte Liste mit Herausgeber (BFS, SECO, ch.ch, Fedlex, EIT.swiss, UZH, SRF usw.). Alte Quellenabschnitte im Text sind dorthin verschoben.
  - **Titelbild** von Pexels (freie Lizenz), 16:9, als `assets/images/blog/<slug>-1600.webp` und `-800.webp`. Auch die Blog-Karten zeigen das Bild.
  - Inhaltsverzeichnis führt «Häufige Fragen» und «Quellen» mit.
- **Texte:**
  - Die 11 kurzen Artikel (unter 250 Wörter) auf rund 600 bis 680 Wörter ausgebaut, die übrigen gezielt ergänzt. Alle Originalabsätze bleiben stehen.
  - Ergänzt wurde nur, was sich belegen lässt (OR, Gleichstellungsgesetz, BFS-Lohnstrukturerhebung, SECO, GAV-Lohnvereinbarung, LMV, Fachkräftemangel-Index 2026) oder allgemein gültige Praxistipps.
  - Eigene ScaleZ-Zahl, wo sie passt: Wer über ScaleZ wechselt, verdient im Schnitt mehr als vorher, Bauwesen 12 %, Gebäudetechnik 11 %, Finanzwesen 14 %, Industrie & Technik 9 %. Steht auch in `llms.txt`.
  - 2 bis 8 interne Links pro Artikel (Jobs, Bewerben, Steuerrechner, Fachbereiche, Regionen, andere Artikel).
  - Schweizer Schreibweise: «…» statt „…“, keine Gedankenstriche.
- **Korrekturen an bestehenden Aussagen:**
  - «Was kostet ein Headhunter»: «marktüblich 20 bis 30 Prozent» ersetzt durch die belegte Spanne von Germany Trade & Invest (10 bis 25 %, Führungskräfte 20 bis 35 %).
  - «Fachkräftemangel 2026»: Titel, Auszug und Einleitung auf den neuen Index vom 26.11.2026 (national 2 statt 4 Mangelberufe, Deutschschweiz 6). «Pflege» als ScaleZ-Bereich entfernt.
  - «Löhne Elektrobranche»: Lehre Elektroinstallateur EFZ dauert 4 Jahre, nicht 3.
  - «Realitätscheck Baulohn»: «fast 24'000» → «rund 24'000» (Differenz laut BFS CHF 408), «Median ist ein Durchschnittswert» → «Mittelwert: die eine Hälfte verdient mehr, die andere weniger».
  - «Lohnjahr 2025»: «am Bau bleibt real fast nichts» stimmt nicht (Teuerung 0,2 %), neu «gut 1 Prozent, deutlich weniger als die 1,6 Prozent».
  - Bei «12 Jahre Erfahrung» und «Lohn nach Vereinbarung» den ersten Absatz gestrichen, der die Einleitung wörtlich wiederholte.
  - Titel mit fehlendem Doppelpunkt korrigiert (GAV, Lohnverhandlung, Tiefbau, Fachkräftemangel).
- **Bitte noch prüfen (nicht belegt, stehen gelassen):**
  - «Arbeitslosenquote»: «22'896 Langzeitarbeitslose, +31,8 %» (SECO-Monatsbericht Juni nicht abrufbar; Mai: 22'847).
  - «Löhne Elektrobranche»: Kasten «rund 90'000 scheiden aus, etwa 75'000 rücken nach», CHF 5'182 Elektrokontrolleur, 5 bis 10 % Zuschlag Zürich/Zug/Genf, CHF 300 bis 800 für Spezialisierungen.
  - «Gebäudeautomation» und «Tiefbau»: einzelne Inserate und Portalzahlen (Indeed, jobs.ch, jobup.ch) sind nicht mehr abrufbar.
  - «Es hat gematcht»: «Viele Firmen besetzen Stellen diskret» ist Erfahrungswert.
  - LMV-Details stammen aus einer Unia-Publikation, nicht aus dem Vertragstext.
- **Bilder (Pexels-ID):** es-hat-gematcht 9870144, was-kostet 7731402, guten-personalvermittler 5439436, headhunter-unterschied 17797264, lohnt-sich 7256456, die-frage 5439141, drei-zeichen 5439368, immer-schneller 8636626, warum-sollten 5336956, gav 442160, loehne-elektro 27928760, gebaeudeautomation 39174676, tiefbau 8961146, fachkraeftemangel 30719069, 12-jahre 5439157, lohn-nach-vereinbarung 6368831, gehalt-verhandeln 18848926, realitaetscheck-baulohn 15406034, lohnjahr-2025 7054416, arbeitslosenquote 16368435, benzin 4212617. Fotoseite jeweils `https://www.pexels.com/de-de/foto/<ID>/`.
- **Technik:** `tools/build.mjs` prüft die neuen Felder, schreibt `image`, `abstract`, `citation` und FAQPage ins Schema. CSS Abschnitt 79. Die Testkopie nimmt `assets/images/blog` mit.
- **Geprüft:** alle 21 Artikel und die Blog-Übersicht auf Desktop und Handy: keine Konsolenfehler, keine fehlenden Bilder, kein Überlauf, keine Kontrastprobleme. Tests 11/11.

### 145. 31 neue Blogartikel: Löhne nach Beruf, Themen für Fachkräfte und Unternehmen, ScaleZ-Lohnreport
- **Warum:** Fragen wie «Was verdient ein Polier in der Schweiz?» werden bei Google und ChatGPT oft gestellt. Bisher gab es dazu nur drei Lohnartikel und keinen einzigen zu Finance oder Industrie.
- **Gleicher Aufbau wie die überarbeiteten Artikel (Eintrag 144):** Titelbild, «Kurz gesagt», Text mit Zwischentiteln als Fragen, «Häufige Fragen», drei Knöpfe, Quellenliste. Alle vom 17.12.2026, Autor Max.
- **Löhne nach Beruf (19, Kategorie «Löhne nach Beruf»):**
  - Bauwesen: Bauleiter/Bauführer, Polier, Projektleiter Hochbau, Baukalkulator, Zeichner EFZ.
  - Gebäudetechnik: Sanitärinstallateur, Heizungsinstallateur, Gebäudetechnikplaner, Projektleiter HLKS, Servicetechniker Gebäudetechnik.
  - Industrie: Polymechaniker, Automatiker, Konstrukteur, Instandhaltung, Produktionsleiter.
  - Finanzwesen: Buchhalter, Controller, Treuhänder, Lohnbuchhalter.
  - Zahlen nur aus Quellen: Mindestlöhne aus LMV, Baukadervertrag, GAV Gebäudetechnik und GAV MEM, Medianlöhne aus der BFS-Lohnstrukturerhebung 2024, dazu Lohnspannen aus echten offenen ScaleZ-Stellen. Das BFS weist keine Löhne pro Beruf aus; die Artikel sagen offen, dass es Branchenwerte sind.
- **Themen für Fachkräfte (6):** In die Schweiz aus Deutschland/Österreich, Grenzgänger, Weiterbildung und Lohn, Arbeitszeugnis verstehen, Kündigen und Gegenangebot, Teilzeit in Bau und Technik.
- **Themen für Unternehmen (5):** Kosten einer Fehlbesetzung (klar als Beispielrechnung), Stelleninserat schreiben, Gegenangebot verhindern, Fachkräfte aus der EU anstellen, Lohnband im Inserat.
- **ScaleZ-Lohnreport (`scalez-lohnreport-2026`):** Eure vier Zahlen (Bau 12 %, Gebäudetechnik 11 %, Finance 14 %, Industrie 9 %) im Vergleich zur Lohnrunde 2026 (UBS 1,1 %, BFS GAV-Abschlüsse 0,5 %). Steht in der Übersicht ganz oben. Keine weiteren ScaleZ-Daten erfunden.
- **Für einen richtigen jährlichen Lohnreport bräuchte es von ScaleZ:** Zeitraum, Anzahl Vermittlungen (gesamt und pro Bereich), Median und Spanne, Definition des Lohns (Brutto inkl. 13. Monatslohn? Bonus? Pensum auf 100 %), Aufteilung nach Region, Erfahrung und Funktion, Anteil Wechsel ohne Lohnplus.
- **Handy:** Breite Tabellen in Artikeln lassen sich seitlich wischen und sind etwas kleiner gesetzt (CSS Abschnitt 79), statt rechts abgeschnitten zu werden.
- **Bitte prüfen:**
  - Nicht in jeder Quelle direkt belegt: Rücknahme einer eigenen Kündigung nur mit Einverständnis; Zuordnung Beruf zu BFS-Kaderstufe (Industrie, Finance); Kostenannahmen im Fehlbesetzungs-Beispiel (20 % Honorar, 60 Stunden à CHF 90, halbe Leistung).
  - Die Seiten von Fedlex liessen sich nicht laden; OR-Artikel sind über SECO, ch.ch und Gerichtsurteile belegt.
- **Bilder (Pexels-ID):** fachkraefte-aus-eu-anstellen 36733330, gegenangebot-kandidat-verhindern 7794003, grenzgaenger-schweiz-bau-technik 2763390, lohn-automatiker-schweiz 16544056, lohn-baukalkulator-schweiz 5915147, lohn-bauleiter-schweiz 18283538, lohn-buchhalter-schweiz 8296970, lohn-controller-schweiz 6120175, lohn-gebaeudetechnikplaner-schweiz 5324974, lohn-heizungsinstallateur-schweiz 38067300, lohn-servicetechniker-gebaeudetechnik-schweiz 7859953, lohn-instandhaltung-schweiz 16045333, lohn-konstrukteur-schweiz 19895882, lohn-lohnbuchhalter-schweiz 8296981, lohn-polymechaniker-schweiz 10406128, lohn-projektleiter-hlks-schweiz 6285146, lohn-projektleiter-hochbau-schweiz 7108781, lohn-sanitaerinstallateur-schweiz 6419128, lohn-treuhaender-schweiz 8441820, lohn-zeichner-efz-schweiz 4491459, lohnband-im-inserat 36733359, scalez-lohnreport-2026 36733334, teilzeit-bau-technik 3862135, lohn-produktionsleiter-schweiz 35383623, arbeiten-in-der-schweiz-aus-deutschland 8581413, arbeitszeugnis-schweiz-verstehen 7877194, kosten-fehlbesetzung 33175669, lohn-polier-schweiz 5511075, richtig-kuendigen-gegenangebot 8730998, stelleninserat-schreiben-fachkraefte 5439455, weiterbildung-bau-technik-lohn 39562206.
- **Geprüft:** alle 52 Artikel und die Blog-Übersicht auf Desktop und Handy: keine Konsolenfehler, keine fehlenden Bilder, kein Überlauf, keine Kontrastprobleme. Tests 11/11.

### 146. Stelle «Polier Hochbau» (Wallisellen): Fachausweis statt Diplom
- In den Anforderungen stand «Polier:in Hochbau mit eidg. Diplom». Die Berufsprüfung für Poliere schliesst mit dem **eidg. Fachausweis** ab (ein eidg. Diplom gibt es erst bei Bauführer:in oder Baumeister:in HFP). Korrigiert in `content/jobs/polier-hochbau.json`, Seite neu gebaut.
- **Geprüft:** keine Fehler auf der Stellenseite.

### 147. Ablauf und Fachbereiche: sechs Bereiche ruhiger und klarer gestaltet (Wunsch Max/Kevin «cleaner»)
Die Texte sind unverändert, ausser wo unten genannt. Es gibt keine neuen Farben. In schmalen Spalten steht der Text jetzt linksbündig statt im Blocksatz, weil der Blocksatz dort grosse Wortlücken riss.
- **Fachkräfte › Ablauf, «Wie läuft ein Jobwechsel bei ScaleZ ab?»**
  - Vorher: Karten an einer orangen Zeitleiste, Pillen und in jeder Karte die Köpfe «Das machen wir / Das machst du».
  - Jetzt: eine weisse Tafel mit einer Zeile pro Schritt (Nummer und Titel, Das machen wir, Das machst du). Die Spaltenköpfe stehen nur einmal oben, die Dauer steht als graue Zeile unter dem Titel.
  - Kevins Foto ist jetzt eine kleine Karte neben dem Titel.
- **Unternehmen › Ablauf, «Wie arbeitet ein Headhunter im Suchmandat?»**
  - Gleicher Aufbau mit zwei Spalten: Nummer und Titel, daneben der Text.
  - Das grosse Foto von Max mit viel Leerraum daneben ist jetzt eine kleine Karte oben rechts. Der Kontaktlink «Weitere Fragen? Kontaktieren Sie uns hier.» steht darin.
  - In Schritt 3 stehen die sechs Kanäle als ruhige Liste in zwei Spalten statt in orange umrandeten Kästen.
- **Fachkräfte › Fachbereiche › Karriere (alle vier):**
  - Vorher: vier Kästen pro Weg mit Pfeilen und einer dunklen Zielkarte.
  - Jetzt: eine weisse Tafel mit einer Zeile pro Weg. Die vier Stufen hängen an einer feinen Linie mit Punkten, das Ziel hat einen orangen Punkt.
  - «Gut zu wissen» bildet den hellen Fuss der Tafel. Auf dem Handy stehen die Stufen untereinander an einer senkrechten Linie.
- **Fachkräfte › Fachbereiche › Lohn:**
  - «Mindestlohn nach Gesamtarbeitsvertrag» ist jetzt eine Liste mit feinen Linien wie der Marktlohn darüber (Funktion links, Betrag rechts), statt grauer Kacheln.
  - «Gut zu wissen» und «Unsere Hilfe»: Die Nummern «01 ·» und «02 ·» sind weg, die Dachzeilen sind grau.
  - «Unsere Hilfe» steht auf hellem Sand, und der Knopf «Termin buchen» sitzt direkt darunter. Der separate Fussbalken mit dem Satz «Wir sagen dir, was für dich realistisch ist.» ist entfallen.
- **Unternehmen › Fachbereiche › Lohn:** Der Mindestlohn ist gleich wie bei den Fachkräften gestaltet (gemeinsame Gestaltung).
- **Fachkräfte › Fachbereiche › Warum ScaleZ (alle vier):**
  - Foto und die drei Punkte bilden jetzt eine gemeinsame weisse Karte: links Kevins Foto randlos mit dem Namen unten im Bild, rechts die Punkte und der Knopf.
  - Die Unterzeile «Warum gerade wir?» ist entfernt, weil sie nur den Titel wiederholte.
- **Technisch:**
  - CSS-Abschnitte 23c, 23d und 23f in `assets/css/design-sand.css` wurden ersetzt, Abschnitt 80 ist neu (Ablauf).
  - Die neuen Bereiche sind in der Blocksatz-Regel (Abschnitt 69) ausgenommen.
  - Die alten Regeln für `.fka2-schritt` und `.ua2-schritte` greifen nicht mehr und könnten später gelöscht werden.
- **Geprüft:**
  - Beide Ablauf-Seiten und alle acht Fachbereich-Seiten auf Desktop und Handy: keine Konsolenfehler, keine fehlenden Bilder, kein Überlauf, keine Kontrastprobleme.
  - Tests 11/11.

### 148. Ablauf Unternehmen, Mindestlohn und Karriere: von Grund auf neu (Wunsch Max «stylischer, dass man Bock bekommt»)
Die Inhalte sind unverändert, die Gestaltung ist neu. Neue Farben gibt es nicht: Dunkel ist das Schwarz der Website, Orange die Akzentfarbe.
- **Unternehmen › Ablauf, «Wie arbeitet ein Headhunter im Suchmandat?»**
  - Oben stehen Titel und eine neue Einleitung: «Neun Schritte in drei Phasen … Mit dem wöchentlichen Reporting wissen Sie immer, wo Ihre Suche steht.»
  - Links läuft eine Navigation mit allen neun Schritten mit, gegliedert in drei Phasen. Der Schritt, den man gerade liest, wird markiert (`assets/js/ablauf-navi.js`), und ein Klick springt zum Schritt. Darunter steht Max als Ansprechpartner.
  - Rechts stehen die Schritte als weisse Karten mit grosser oranger Nummer und einer Zeitangabe. Die Zeitangaben stammen aus «Der Ablauf auf einen Blick» weiter oben: Vor dem Start, Woche 1, ab Woche 2, laufend, meist innert 23 Tagen, Monat 1 und 3.
  - Die drei Phasen heissen «Vorbereiten» (Schritte 1–2), «Suchen und prüfen» (3–5) und «Entscheiden und starten» (6–9).
  - In Schritt 3 stehen die Kanäle als helle Kacheln. Der letzte Schritt mit Nachbetreuung und Garantie ist dunkel.
  - Auf dem Handy entfällt die Navigation, und Max steht oben.
- **Mindestlohn nach Gesamtarbeitsvertrag (alle acht Fachbereichsseiten, Fachkräfte und Unternehmen):**
  - Der Mindestlohn ist jetzt eine dunkle Karte unter der weissen Marktlohn-Tafel.
  - Die Beträge stehen gross in Kacheln mit feinen hellen Trennlinien, jeweils mit einem kurzen orangen Strich davor. Die Funktion steht klein darüber.
  - Die Quellen stehen unten in der Karte. Im Finanzwesen (Unternehmen) zeigt die dunkle Karte nur den Hinweis, dass es keinen GAV gibt.
- **Fachkräfte › Fachbereiche › Karriere (alle vier):**
  - Oben ist ein Umschalter für die drei Wege (`assets/js/karriere-wege.js`). Er lässt sich auch mit der Tastatur bedienen (Pfeiltasten).
  - Der gewählte Weg erscheint als aufsteigende Treppe aus vier Stufen: Einstieg, Praxis, Weiterbildung, Ziel. Jede Stufe steht höher als die vorige, das Ziel ist die höchste, dunkle Stufe. Jede Stufe trägt eine grosse, blasse Nummer.
  - Beim Umschalten steigen die Stufen nacheinander auf. Wer am Gerät «weniger Bewegung» eingestellt hat, sieht keine Animation.
  - «Gut zu wissen» steht als drei helle Kacheln darunter.
  - Ohne JavaScript stehen alle drei Wege untereinander.
  - Auf dem Handy stehen die Stufen untereinander und rücken leicht nach rechts ein, wie eine Treppe.
- **Technisch:**
  - In `design-sand.css` sind Abschnitt 23f (Karriere) und der Mindestlohn-Teil in 23d ersetzt, Abschnitt 81 ist neu.
  - Die Regeln des Zwischenstands aus Eintrag 147 für den Unternehmensablauf sind entfernt.
- **Geprüft:**
  - Beide Ablauf-Seiten und alle acht Fachbereichsseiten auf Desktop und Handy: keine Konsolenfehler, keine fehlenden Bilder, kein Überlauf, keine Kontrastprobleme.
  - Umschalter (Klick und Tastatur) und Navigation per Testskript geprüft.
  - Tests 11/11.

### 149. Feinschliff Ablauf, Mindestlohn, Karriere und Leistungen (Wünsche Max)
- **Unternehmen › Ablauf, Schritt 3 (Kanäle):** Statt kleiner Kacheln steht jetzt eine Liste in normaler Textgrösse. Der Kanal steht links, die Erklärung rechts, getrennt durch feine Linien, damit Schritt 3 als eine Einheit wirkt.
- **Fachkräfte › Ablauf:** Neue Reihenfolge:
  1. «Was erwartet dich bei ScaleZ?» direkt unter dem Seitenkopf
  2. «Wie läuft ein Jobwechsel bei ScaleZ ab?»
  3. Kosten und Diskretion
  4. «Wer dich begleitet»
  5. «Wo wir Fachkräfte vermitteln» (vorher weiter oben)
- **Mindestlohn (alle acht Fachbereichsseiten):**
  - Die Funktionen (z.B. «Gelernter Bau-Facharbeiter (LMV Lohnklasse Q)») stehen weiss und fett als Überschrift jeder Kachel.
  - Die Quellenzeile ist bewusst leise: kleiner, grau, normal statt fett, nur dünn unterstrichen.
- **Karriere (alle vier Fachbereiche für Fachkräfte):**
  - Die Einstiegsstufe ist als Beispiel erkennbar: gestrichelter Rand, die Bezeichnung «Einstieg, zum Beispiel» und der Zusatz «+ oder eine andere Lehre (EFZ)».
  - Unter dem Umschalter steht neu: «Ein typischer Weg als Beispiel. Einsteigen kannst du mit vielen verschiedenen Lehren (EFZ), nicht nur mit der genannten.»
  - «Gut zu wissen» ist jetzt eine weisse Leiste direkt unter der Treppe. Sie hat drei Spalten, jede mit einem fetten Stichwort und dem bisherigen Text. Die Stichwörter sind neu, z.B. «Bund zahlt bis zur Hälfte», «Fachhochschule mit Berufsmaturität».
  - Korrektur Finance: «Die Zahlen dazu findest du oben bei Lohn» heisst jetzt «weiter unten bei Lohn», weil der Lohnbereich unter der Karriere steht.
- **Unternehmen › Leistungen, «Welches Modell passt zu Ihrer Stelle?»:**
  - Statt zweier Kärtchen, die wie Knöpfe wirkten, gibt es eine weisse Tafel mit «Suchmandat, wenn …» und «Erfolgsbasis, wenn …». Die Kriterien stehen als Häkchenliste, der Wortlaut ist wie vorher, nur in einzelne Punkte aufgeteilt.
  - Darunter steht «Unsere Empfehlung» mit dem Knopf «Erstgespräch vereinbaren» als heller Fuss der Tafel. Er ersetzt den Textlink «Erstgespräch».
- **Unternehmen › Leistungen, «Was ist in jeder Suche enthalten?»:**
  - Statt des Zeitstrahls mit orangen Kreisen und dem grossen Foto stehen oben Titel und Einleitung, daneben Max als kleine Karte.
  - Darunter sind die sechs Leistungen eine weisse Tafel mit sechs Feldern (3 × 2) mit Nummer, Titel und Text. Die Texte sind unverändert.
- **Technisch:** CSS-Abschnitte 23d, 23f und 81 sind angepasst, Abschnitt 82 ist neu (Leistungen).
- **Geprüft:**
  - Ablauf beider Seiten, alle acht Fachbereichsseiten und die Leistungsseite auf Desktop und Handy: keine Konsolenfehler, keine fehlenden Bilder, kein Überlauf, keine Kontrastprobleme.
  - Tests 11/11.

### 150. «Warum reichen Stelleninserate oft nicht aus?» neu, Platzhalter entfernt, Porträt von Max korrigiert
- **Unternehmen › Warum wir, «Warum reichen Stelleninserate oft nicht aus?»:**
  - Der graue Platzhalter für ein Zitat von Max ist entfernt. Auf der ganzen Website gibt es jetzt keinen sichtbaren Platzhalter mehr, die internen Modulbibliotheken ausgenommen.
  - Statt der dunklen Sektion stehen jetzt auf Sand links Titel und Einleitung, der Wortlaut ist wie vorher.
  - Rechts steht eine Karte mit einer Gegenüberstellung. Oben hell und zurückhaltend «Stelleninserat: Erreicht nur Menschen, die gerade aktiv suchen.» Unten dunkel «Direktansprache durch ScaleZ» mit dem bisherigen Satz und den drei Beispielen aus der Einleitung (Projektleiter Gebäudeautomation, Bauherrenvertreterin, CFO) als Chips.
  - Es gibt keine neuen Aussagen.
- **Kleines Porträt von Max** (Unternehmen › Ablauf neben der Navigation, Unternehmen › Leistungen bei «Was ist in jeder Suche enthalten?»): Statt des Ganzkörperfotos aus dem Büro, bei dem das Gesicht im Kreis klein und am Rand war, steht jetzt dasselbe Porträt wie in der Autorenzeile unten auf den Seiten (`autor-max-160.webp`), mit dem Gesicht mittig.
- **Technisch:** Abschnitt 83 in `design-sand.css` ist neu, die alten Regeln `.uw2-inserate` sind entfernt.
- **Geprüft:**
  - Warum wir, Leistungen und Ablauf (Unternehmen) auf Desktop und Handy: keine Konsolenfehler, keine fehlenden Bilder, kein Überlauf, keine Kontrastprobleme.
  - Tests 11/11.

### 151. «Warum wir» (Unternehmen): Direktansprache, Unterschiede und Vergleich überarbeitet
- **«Warum reichen Stelleninserate oft nicht aus?»**
  - Die Karte rechts beginnt jetzt auf genau derselben Höhe wie die Dachzeile links (vorher etwas höher), so dass beide Spalten oben bündig sind.
  - Die Karte ist verständlicher formuliert.
    - Oben: «Mit einem Stelleninserat: Sie warten auf Bewerbungen. Es melden sich nur Menschen, die gerade aktiv suchen.»
    - Unten, dunkel: «Mit ScaleZ: Wir warten nicht auf Bewerbungen, sondern gehen auf die Fachkräfte zu.» Danach folgen drei nummerierte Schritte: finden (auch wenn sie nicht suchen), persönlich ansprechen, zeigen, warum sich der Wechsel lohnt.
  - Die Rollen-Chips sind weg, die Beispiele stehen weiterhin in der Einleitung links.
- **«Was unterscheidet ScaleZ von einer grossen Personalberatung?»**
  - Statt acht gleich grosser Karten mit Blocksatz gibt es eine weisse Tafel mit sieben Zeilen: links die Nummer und der Titel gross, rechts der Erklärtext kleiner und grau, damit er nicht im Vordergrund steht.
  - Der Knopf «Kostenlose Markteinschätzung anfordern» steht im hellen Fuss der Tafel.
  - Die Texte sind unverändert.
- **«ScaleZ und klassische Personalberatung im Vergleich»**
  - Statt zweier getrennter Blöcke (schwarz und weiss) und Merkmalen in Grossbuchstaben gibt es eine einzige weisse Tabelle.
  - Die Spalte ScaleZ ist hell hinterlegt, mit orangem Haken und fettem Text. Die Spalte «Andere Personalberatungen» ist grau mit Strich.
  - Auf dem Handy wird jede Zeile zum Block: das Merkmal als Titel, darunter «ScaleZ» und «Andere Personalberatungen» jeweils mit kleiner Bezeichnung.
  - Die Inhalte sind unverändert.
- **Technisch:** CSS-Abschnitt 84 ist neu, die alten Regeln `.uw2-karte` sind entfernt, und die Vergleichsregeln in Abschnitt 83 sind angepasst.
- **Geprüft:** «Warum wir» auf Desktop und Handy: keine Konsolenfehler, keine fehlenden Bilder, kein Überlauf, keine Kontrastprobleme. Tests 11/11.

### 152. «Was unterscheidet ScaleZ von einer grossen Personalberatung?» nochmals neu gestaltet
- Aufbau wie gewünscht: links die Punkte, rechts die kleinen Texte.
- Jede Zeile ist jetzt zweigeteilt wie ein Datenblatt.
  - Links, auf hellem Sand: eine grosse, feine Nummer in Orange (01 bis 07) mit dem Titel darunter, immer vertikal mittig.
  - Rechts, auf Weiss: der Erklärtext, klein und grau, ebenfalls mittig.
  - Eine feine senkrechte Linie trennt die Spalten, waagrechte Linien trennen die Zeilen.
- Der Knopf «Kostenlose Markteinschätzung anfordern» bleibt im Fuss der Tafel. Die Texte sind unverändert.
- Auf dem Handy stehen Nummer, Titel und Text untereinander, alle bündig auf derselben Linie.
- Geprüft auf Desktop und Handy: keine Konsolenfehler, keine fehlenden Bilder, kein Überlauf, keine Kontrastprobleme. Tests 11/11.

### 153. «Was unterscheidet ScaleZ von einer grossen Personalberatung?» im Stil des Ablaufs
- Die Tafel aus Eintrag 152 ist ersetzt. Der Bereich hat jetzt genau denselben Aufbau wie «Wie arbeitet ein Headhunter im Suchmandat?» auf Unternehmen › Ablauf, damit die Seiten zusammenpassen.
  - **Links, mitlaufend:** die Liste «Sieben Unterschiede» mit den sieben Titeln als Sprunglinks. Der Punkt, der gerade gelesen wird, ist orange markiert. Darunter steht die Karte von Max mit Kontaktlink.
  - **Rechts:** je Unterschied eine weisse Karte mit grosser oranger Nummer, Titel und Text.
  - **Zum Schluss:** eine dunkle Karte mit «Wissen, worauf Sie sich einlassen, bevor Sie etwas unterschreiben.» und dem Knopf «Kostenlose Markteinschätzung anfordern».
- **Handy:** Wie beim Ablauf ist die Liste ausgeblendet. Max steht oben, darunter folgen die Karten.
- Die Texte sind unverändert.
- **Technisch:**
  - Bausteine `.ab4` aus Abschnitt 81, dazu der neue CSS-Abschnitt 85 für die Abschlusskarte. Die Regeln aus Eintrag 151/152 (`.uw3-punkt`, `.uw3-tafel`) sind entfernt.
  - `ablauf-navi.js` arbeitet jetzt mit jeder Liste `.ab4-nav`. Mit `data-lesemarke="0.4"` wird bei kurzen Karten früher markiert, auf dem Ablauf bleibt alles wie bisher.
- **Geprüft:**
  - Markierung auf «Warum wir» (1, 4, 7) und auf dem Ablauf (5, 8, 9) richtig.
  - Keine Konsolenfehler, keine fehlenden Bilder, kein Überlauf, keine Kontrastprobleme. Tests 11/11.

### 154. IndexNow: Bing und andere Suchmaschinen erfahren Änderungen sofort
- **Was es bringt:** Wenn eine Stelle neu ist, ein Artikel erscheint oder eine Seite sich ändert, meldet die Website das direkt an IndexNow. Bing (und damit die ChatGPT-Suche und Copilot), Yandex, Seznam, Naver und Yep holen die Seite dann innert Minuten bis Stunden statt erst nach Tagen. Google nimmt an IndexNow nicht teil, dort reicht die Sitemap.
- **Wie es funktioniert:**
  1. Beim Bauen auf Netlify (nur Produktion) rechnet `tools/build.mjs` für jede Seite der Sitemap einen Fingerabdruck aus (`dist/indexnow.json`). Er vergleicht ihn mit dem Stand, der gerade live ist, und schreibt die neuen, geänderten und entfernten Seiten in `dist/indexnow-melden.json`. Beim ersten Mal sind das alle Seiten.
  2. Nach jedem erfolgreichen Deploy ruft Netlify automatisch die Funktion `netlify/functions/deploy-succeeded.mjs` auf. Sie schickt diese Liste an `api.indexnow.org`.
  3. Der Schlüssel liegt als Datei `f08d75c11f392f1adf55d937645d640f.txt` im Hauptordner. So prüfen die Suchmaschinen, dass die Meldung wirklich von scale-z.ch kommt. Die Datei nicht löschen.
- **Sicherungen:** Die Funktion meldet nichts
  - bei Vorschauen und Branch-Deploys,
  - solange die Website nicht unter www.scale-z.ch läuft,
  - solange die Website noch «noindex» sendet (heute so in `_headers`).
  Sie startet also von selbst beim Livegang, ohne dass jemand etwas einschalten muss.
- **Für Quentin:** In Netlify prüfen, ob der Build-Befehl `node tools/build.mjs` ist, der Veröffentlichungsordner `dist` und der Funktionsordner `netlify/functions` (Standard). Nach dem ersten Live-Deploy im Log der Funktion «deploy-succeeded» nachsehen. Dort steht zum Beispiel «133 Seiten gemeldet, Antwort 200». Danach in Bing Webmaster Tools unter «IndexNow» kontrollieren.
- **Nebenbei:**
  - `netlify/` und `OFFENE-PUNKTE.md` werden nicht mehr auf die Website kopiert.
  - Im Kopf von `build.mjs` stand noch «Cloudflare», das ist zu «Netlify» korrigiert.
- **Geprüft:**
  - Build lokal (0 Meldungen) und als Produktion (133 Seiten, erster Stand).
  - Die Funktion ist mit simulierten Antworten in allen Fällen getestet: Vorschau, noindex, falsche Domain, nichts geändert und 2 Seiten gemeldet.
  - Neuer automatischer Test, 12/12 bestanden. Eine echte Meldung an IndexNow wurde noch nicht geschickt.
