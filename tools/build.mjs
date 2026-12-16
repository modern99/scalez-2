/* build.mjs: baut aus content/ die fertigen Seiten für Stellen und Blog.

   node tools/build.mjs              ganze Website nach dist/ (so veröffentlicht Cloudflare sie)
   node tools/build.mjs --hier       schreibt Stellen- und Blogseiten direkt in diesen Ordner (Vorschau, auch abgelaufene Stellen)
   node tools/build.mjs --vergleich  schreibt nichts, vergleicht mit den Seiten in diesem Ordner
   Zusatz: --stichtag=JJJJ-MM-TT     rechnet mit diesem Tag statt mit heute

   Entwürfe (content/entwuerfe/) liest dieses Skript nie. Aussehen: vorlagen/stelle.html und vorlagen/artikel.html.
   Kopf- und Fusszeile kommen aus jobs/index.html und blog/index.html. Braucht nur Node, keine Pakete. */
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BASIS, BRANCHEN, FACHBEREICHE, chf, esc, heuteCH, istOffen, jobPosting, lohnKurz, lohnLang, pensumText, pruefeStelle } from '../lib/job-schema.mjs';

const WURZEL = join(dirname(fileURLToPath(import.meta.url)), '..');
const ORG = `${BASIS}/#organization`;
/* alles, was nicht auf die Website gehört */
const NICHT_AUSLIEFERN = new Set(['.git', '.github', '.claude', '.gitignore', 'content', 'vorlagen', 'lib', 'tools', 'dist', 'node_modules', 'CLAUDE.md', 'STYLEGUIDE.md', 'ÄNDERUNGEN.md', 'README.md']);
const AUTOREN = {
  max: { name: 'Max Schönpflug', rolle: 'Managing Partner bei ScaleZ', beruf: 'Managing Partner', zeile: 'Managing Partner', alt: 'Max Schönpflug, Managing Partner bei ScaleZ', bild: 'assets/images/max-schoenpflug-portrait-450.webp' },
  kevin: { name: 'Kevin Kigle', rolle: 'Managing Director bei ScaleZ', beruf: 'Managing Director', zeile: 'Managing Director', alt: 'Kevin Kigle, Managing Director bei ScaleZ', bild: 'assets/images/kevin-kigle-portrait-gross-450.webp' }
};

/* ---------- Hilfen ---------- */
const lies = (pfad) => readFileSync(join(WURZEL, pfad), 'utf8').replace(/\r\n/g, '\n');
const datumDe = (iso) => iso.split('-').reverse().join('.');
const json = (d) => JSON.stringify(d, null, 2).replace(/</g, '\\u003c').replace(/^/gm, '  ');
/* wie encodeURIComponent, aber auch ! ' ( ) * kodiert */
const linkText = (t) => encodeURIComponent(t).replace(/[!'()*]/g, (z) => `%${z.charCodeAt(0).toString(16).toUpperCase()}`);
const anzahl = (n, eins, viele) => `${n} ${n === 1 ? eins : viele}`;

/* Vorlagensprache: {{feld}} sicher eingesetzt, {{{feld}}} fertiges HTML, {{#feld}}...{{/feld}} Liste oder Bedingung, {{.}} Listeneintrag */
export function fuelle(vorlage, daten) {
  /* ein einziger Durchgang: eingesetzte Texte werden nie noch einmal als Vorlage gelesen */
  return vorlage.replace(/\{\{#(\w+)\}\}\n?([\s\S]*?)\{\{\/\1\}\}(\n?)|\{\{\{(\w+)\}\}\}|\{\{(\w+|\.)\}\}/g, (alles, block, innen, ende, roh, sicher, stelle) => {
    const name = block || roh || sicher;
    if (!Object.hasOwn(daten, name)) throw new Error(`Vorlage: Für {{${name}}} fehlt ein Wert (${daten.slug})`);
    const wert = daten[name];
    if (roh) return String(wert);
    if (sicher) return esc(wert);
    const rest = ende && (stelle === 0 || vorlage[stelle - 1] === '\n') ? '' : ende;
    const eintraege = Array.isArray(wert) ? wert : wert ? [{}] : [];
    return eintraege.map((x) => fuelle(innen, { ...daten, ...(typeof x === 'object' ? x : { '.': x }) })).join('') + rest;
  });
}
function zwischen(html, name, neu) {
  const muster = new RegExp(`(<!-- ${name}:START[^>]*-->\\n)[\\s\\S]*?([ \\t]*<!-- ${name}:END -->)`);
  if (!muster.test(html)) throw new Error(`Marke ${name} fehlt in einer Übersichtsseite`);
  return html.replace(muster, (a, start, ende) => `${start}${neu}\n${ende}`);
}
function ersetze(html, muster, neu) {
  if (!muster.test(html)) throw new Error(`Stelle nicht gefunden: ${muster}`);
  return html.replace(muster, neu);
}
/* Kopf- und Fusszeile der Übersicht, eine Ordnerebene tiefer gerechnet */
function rahmen(uebersicht) {
  const teil = (name) => {
    const t = lies(uebersicht).match(new RegExp(`<!-- ${name}:START -->[\\s\\S]*?<!-- ${name}:END -->`));
    if (!t) throw new Error(`${name} fehlt in ${uebersicht}`);
    return t[0].replace(/(href|src)="\.\.\//g, '$1="../../').replace(/href="\.\/" aria-current="page"/g, 'href="../"');
  };
  return { kopfzeile: teil('HEADER'), fusszeile: teil('FOOTER') };
}
const krumen = (url, ...teile) => ({
  '@type': 'BreadcrumbList', '@id': `${url}#breadcrumb`,
  itemListElement: teile.map(([name, pfad], i) => ({ '@type': 'ListItem', position: i + 1, name, item: BASIS + pfad }))
});

/* ---------- Inhalte lesen und prüfen ---------- */
function ladeOrdner(pfad) {
  return readdirSync(join(WURZEL, pfad)).filter((d) => d.endsWith('.json')).map((datei) => {
    let eintrag;
    try { eintrag = JSON.parse(lies(`${pfad}/${datei}`)); } catch (f) { throw new Error(`${pfad}/${datei}: ${f.message}`); }
    if (`${eintrag.slug}.json` !== datei) throw new Error(`${pfad}/${datei}: Dateiname und slug passen nicht zusammen`);
    return eintrag;
  }).sort((a, b) => b.publiziert.localeCompare(a.publiziert) || (a.reihenfolge ?? 0) - (b.reihenfolge ?? 0) || a.slug.localeCompare(b.slug));
}
export function pruefeArtikel(a, kategorien) {
  const f = [];
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(a.slug || '')) f.push('Adresse (slug) ist ungültig');
  for (const [feld, name] of [['titel', 'Titel'], ['auszug', 'Kurztext'], ['einleitung', 'Einleitung'], ['html', 'Text']]) if (!a[feld]) f.push(`${name} fehlt`);
  if (!kategorien.some((k) => k.slug === a.kategorie)) f.push('Kategorie fehlt oder ist unbekannt');
  if (!Object.hasOwn(AUTOREN, a.autor || '')) f.push('Autor fehlt oder ist unbekannt');
  if (a.kontakt && !Object.hasOwn(AUTOREN, a.kontakt)) f.push('Kontaktperson ist unbekannt');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(a.publiziert || '')) f.push('Publikationsdatum fehlt');
  if (/<(script|style|iframe|object|embed|form|h1)\b|<[^>]+\son\w+\s*=|(href|src)\s*=\s*["']?\s*(javascript|data):/i.test(a.html || '')) f.push('Der Text enthält nicht erlaubtes HTML');
  /* Bilder (16.12.2026): nur Dateien unter assets/images/blog/, die es gibt, und mit Beschreibung */
  const bildOk = (p) => /^assets\/images\/blog\/[a-z0-9-]+\.(webp|jpe?g|png)$/.test(p) && existsSync(join(WURZEL, p));
  if (a.bild && !bildOk(a.bild)) f.push(`Titelbild ${a.bild} fehlt oder liegt nicht unter assets/images/blog/`);
  if (a.bild && !a.bildAlt) f.push('Beschreibung zum Titelbild fehlt');
  for (const [, src] of (a.html || '').matchAll(/<img\b[^>]*\ssrc="([^"]*)"/gi)) if (!bildOk(src.replace(/^\//, ''))) f.push(`Bild im Text ${src} fehlt oder liegt nicht unter /assets/images/blog/`);
  if (/<img\b(?![^>]*\salt="[^"]+")[^>]*>/i.test(a.html || '')) f.push('Ein Bild im Text hat keine Beschreibung (alt)');
  return f;
}

/* ---------- Stellen ---------- */
function stelleSeite(j, vorlage, teile, stichtag) {
  const url = `${BASIS}/jobs/${j.slug}/`, fach = FACHBEREICHE[BRANCHEN[j.branche].fachbereich];
  const [, titelKurz, suffix] = j.titel.match(/^(.*?)\s*(\(m\/w\/d\))$/i) || [null, j.titel, ''];
  const seitentitel = `${j.titel} | ScaleZ Jobs`, beschreibung = j.google || j.teaser, offen = istOffen(j, stichtag);
  const webseite = {
    '@type': 'WebPage', '@id': `${url}#webpage`, url, name: seitentitel, description: beschreibung, inLanguage: 'de-CH',
    isPartOf: { '@id': `${BASIS}/#website` }, publisher: { '@id': ORG }, breadcrumb: { '@id': `${url}#breadcrumb` },
    ...(offen ? { mainEntity: { '@id': `${url}#job` } } : {})
  };
  const graph = [webseite, krumen(url, ['Start', '/'], ['Jobs', '/jobs/'], [j.titel, `/jobs/${j.slug}/`]), ...(offen ? [jobPosting(j)] : [])];
  return fuelle(vorlage, {
    ...teile, ...j, url, seitentitel, beschreibung, titelKurz, suffix,
    schema: json({ '@context': 'https://schema.org', '@graph': graph }),
    fachbereich: fach.name, fachbereichOrdner: fach.ordner, pensum: pensumText(j), anstellung: `Festanstellung, ${pensumText(j)}`, lohn: lohnLang(j),
    region: j.region || j.ort, start: j.start || 'Nach Vereinbarung', notiz: j.notiz || 'Diskrete Besetzung · Alle Angaben vertraulich',
    hatBenefits: j.benefits.length > 0, hatWeiter: j.weiter.length > 0, publiziertDe: datumDe(j.publiziert), fristDe: datumDe(j.frist),
    /* Design «Alles Sand» (16.12.2026): Hero-Bild je Fachbereich; «Jetzt bewerben» trägt den Titel ins Feld «Position» der Bewerben-Seite */
    heroVariante: fach.ordner === 'gebaeudetechnik' ? 'gt' : 'bau', stelleLink: linkText(titelKurz)
  });
}
const STELLEN_KARTE = `            <li class="info-card info-card--link job-card" data-job-card="{{fachbereich}}" data-job-ort="{{ort}}">
              <p class="tag">{{branche}}</p>
              <h2 class="job-card__title"><a class="info-card__link" href="{{slug}}/">{{titelKurz}}</a>{{#suffix}} <span class="info-card__meta">{{suffix}}</span>{{/suffix}}</h2>
              <dl class="job-card__facts">
                <div class="job-card__fact"><dt class="visually-hidden">Ort</dt><dd>{{ort}}</dd></div>
                <div class="job-card__fact"><dt class="visually-hidden">Pensum</dt><dd>{{pensum}}</dd></div>
                <div class="job-card__fact job-card__fact--salary"><dt class="visually-hidden">Lohn</dt><dd>{{lohn}}</dd></div>
              </dl>
              <p class="job-card__footer"><span>Publiziert am {{datum}}</span> <span class="job-card__more">Details</span></p>
            </li>`;
function stellenUebersicht(html, stellen) {
  const karten = stellen.map((j) => {
    const [, titelKurz, suffix] = j.titel.match(/^(.*?)\s*(\(m\/w\/d\))$/i) || [null, j.titel, ''];
    const b = BRANCHEN[j.branche];
    return fuelle(STELLEN_KARTE, { slug: j.slug, ort: j.ort, titelKurz, suffix, fachbereich: b.fachbereich, branche: b.name, pensum: pensumText(j), lohn: lohnKurz(j), datum: datumDe(j.publiziert) });
  }).join('\n');
  html = zwischen(html, 'STELLEN', karten);
  html = html.replace(/(data-job-chip="([a-z-]*)"[^>]*>.*?<span data-job-count>)\d+/g, (a, vorne, chip) => vorne + stellen.filter((j) => !chip || BRANCHEN[j.branche].fachbereich === chip).length);
  return ersetze(html, /(data-job-status[^>]*>)[^<]*/, (a, vorne) => vorne + anzahl(stellen.length, 'Stelle', 'Stellen'));
}
const STELLEN_ZEILE = `          <li class="mb2-payrow" data-mb2-anim="left">
            <div class="mb2-payrow__info"><p class="tag">{{branche}}</p><h3><a class="mb2-link" href="../jobs/{{slug}}/">{{titel}}</a></h3><p class="mb2-payrow__meta">{{ort}} · {{pensum}}</p></div>
            <p class="mb2-payrow__salary">{{lohn}}</p>
            <span class="mb2-payrow__arrow" aria-hidden="true">→</span>
          </li>`;
/* drei Stellen auf /fachkraefte/: reihum je Fachbereich die nächste offene */
function neueStellen(html, stellen) {
  const listen = Object.keys(FACHBEREICHE).map((f) => stellen.filter((j) => BRANCHEN[j.branche].fachbereich === f));
  const wahl = [0, 1, 2].flatMap((i) => listen.map((l) => l[i]).filter(Boolean)).slice(0, 3);
  return zwischen(html, 'NEUE-STELLEN', wahl.map((j) => fuelle(STELLEN_ZEILE, {
    slug: j.slug, titel: j.titel, ort: j.ort, branche: BRANCHEN[j.branche].name, pensum: pensumText(j).replace('%', ' %'),
    lohn: j.lohnVon ? `CHF ${chf(j.lohnVon)}${j.lohnBis && j.lohnBis !== j.lohnVon ? ` - ${chf(j.lohnBis)}` : ''}` : 'Lohn nach Vereinbarung'
  })).join('\n'));
}

/* ---------- Blog ---------- */
const ENTITAET = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", '#x27': "'", nbsp: ' ' };
export function klartext(html) {
  return html.replace(/<\/?(p|h[1-6]|li|tr|td|th|caption|figure|div|ul|ol|table|br)\b[^>]*>/gi, ' ').replace(/<[^>]+>/g, '')
    .replace(/&(amp|lt|gt|quot|#39|#x27|nbsp);/g, (a, n) => ENTITAET[n]).replace(/\s+/g, ' ').trim();
}
function ankerId(text, vergeben) {
  const u = { ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss' };
  const basis = text.toLowerCase().replace(/[äöüß]/g, (z) => u[z]).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48).replace(/-+$/, '') || 'abschnitt';
  let id = basis;
  for (let n = 2; vergeben.has(id); n += 1) id = `${basis}-${n}`;
  vergeben.add(id);
  return id;
}
const BLOG_KARTE = `          <li class="blog-grid__item" data-blog-card data-kategorie="{{kategorie}}" data-id="{{slug}}">
            <article class="blog-card{{zusatz}}">
              <p class="blog-card__pill">{{kategorieName}}</p>
              <h3 class="blog-card__title"><a class="blog-card__link" href="{{pfad}}{{slug}}/" data-blog-titel>{{titel}}</a></h3>
              <p class="blog-card__text" data-blog-text>{{auszug}}</p>
              <div class="ub2-karte__fuss"><p class="blog-card__date"><time datetime="{{publiziert}}">{{datum}}</time></p><span class="ub2-karte__lesen" aria-hidden="true">Lesen <span class="ub2-karte__pfeil">→</span></span></div>
            </article>
          </li>`;
const blogKarte = (a, pfad, zusatz, katName) => fuelle(BLOG_KARTE, { ...a, pfad, zusatz, kategorieName: katName(a.kategorie), datum: datumDe(a.publiziert) });

/* Passende Stellen unter einem Artikel (16.12.2026, Wunsch Max): Wörter aus dem Stellentitel, die im Artikel vorkommen,
   zählen je nach Ort (Titel 4, Kurztext/Einleitung 2, Text 1); passt die Branche zu den Fachbereichen des Artikels, gibt es 2 dazu.
   Allgemeine Wörter wie «Projektleiter» zählen nur, wenn sie im Titel stehen, und nur 1. Ab 2 Punkten (also mindestens gleiche Branche) wird eine Stelle gezeigt, die besten drei. */
const ALLGEMEIN = new Set(['projektleiter', 'projektingenieur', 'teamleiter', 'leiter', 'mitarbeiter', 'schwerpunkt', 'weiterbildung', 'fachrichtung', 'einstieg', 'perspektive', 'entwicklungsperspektive', 'berufsbildungsfunktion', 'kontrollkompetenz', 'service', 'unterhalt', 'mieterausbau', 'elektro', 'techniker', 'servicetechniker']);
const normal = (t) => t.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/:innen|:in\b/g, '');
const stellenWoerter = (titel) => [...new Set(normal(titel.replace(/\(m\/w\/d\)/i, '')).split(/[^a-z]+/).filter((w) => w.length >= 5))];
export function passendeStellen(a, stellen) {
  const titel = normal(a.titel), kurz = normal(`${a.auszug} ${a.einleitung}`), text = normal(klartext(a.html));
  return stellen.map((j) => {
    let punkte = a.fachbereiche.includes(BRANCHEN[j.branche].name) ? 2 : 0;
    for (const w of stellenWoerter(j.titel)) {
      if (ALLGEMEIN.has(w)) { if (titel.includes(w)) punkte += 1; continue; }
      punkte += titel.includes(w) ? 4 : kurz.includes(w) ? 2 : text.includes(w) ? 1 : 0;
    }
    return { j, punkte };
  }).filter((x) => x.punkte >= 2).sort((x, y) => y.punkte - x.punkte || y.j.publiziert.localeCompare(x.j.publiziert) || x.j.slug.localeCompare(y.j.slug)).slice(0, 3).map((x) => x.j);
}
const JOB_KARTE = `          <li class="blog-grid__item">
            <article class="blog-card blog-card--job">
              <p class="blog-card__pill">{{branche}}</p>
              <h3 class="blog-card__title"><a class="blog-card__link" href="../../jobs/{{slug}}/">{{titelKurz}}</a></h3>
              <p class="blog-card__text">{{ort}} · {{pensum}}</p>
              <div class="ub2-karte__fuss"><p class="blog-card__date">{{lohn}}</p><span class="ub2-karte__lesen" aria-hidden="true">Details <span class="ub2-karte__pfeil">→</span></span></div>
            </article>
          </li>`;
const jobKarte = (j) => {
  const [, titelKurz] = j.titel.match(/^(.*?)\s*(\(m\/w\/d\))$/i) || [null, j.titel];
  return fuelle(JOB_KARTE, { slug: j.slug, titelKurz, branche: BRANCHEN[j.branche].name, ort: j.ort, pensum: pensumText(j), lohn: lohnKurz(j) });
};

function artikelSeite(a, alle, vorlage, teile, katName, offene) {
  const url = `${BASIS}/blog/${a.slug}/`, autor = AUTOREN[a.autor], kontakt = a.kontakt || a.autor, seitentitel = `${a.titel} | ScaleZ Blog`, geaendert = a.geaendert || a.publiziert;
  const woerter = klartext(a.html).split(' ').length, minuten = a.minuten || Math.max(1, Math.round(woerter / 250));
  const inhalt = [], vergeben = new Set();
  const text = a.html
    .replace(/<h2>([\s\S]*?)<\/h2>/g, (x, innen) => { const t = klartext(innen), id = ankerId(t, vergeben); inhalt.push({ id, text: t }); return `<h2 id="${id}">${innen}</h2>`; })
    .replace(/href="\/(?!\/)/g, 'href="../../').replace(/href="\.\.\/\.\.\/blog\//g, 'href="../').replace(/src="\/assets\//g, 'src="../../assets/').replace(/<img\b(?![^>]*\sloading=)/g, '<img loading="lazy" decoding="async"');
  const andere = alle.filter((b) => b !== a), mehr = [...andere.filter((b) => b.kategorie === a.kategorie), ...andere.filter((b) => b.kategorie !== a.kategorie)].slice(0, 3);
  const schlagworte = a.fachbereiche.length ? { keywords: [...a.fachbereiche, katName(a.kategorie)].join(', ') } : {};
  const beitrag = {
    '@type': 'BlogPosting', '@id': `${url}#beitrag`, headline: a.titel, description: a.auszug, inLanguage: 'de-CH', datePublished: a.publiziert, dateModified: geaendert,
    mainEntityOfPage: { '@type': 'WebPage', '@id': url }, url, articleSection: katName(a.kategorie), wordCount: woerter, timeRequired: `PT${minuten}M`,
    author: { '@type': 'Person', name: autor.name, url: `${BASIS}/ueber-uns/`, jobTitle: autor.beruf, image: `${BASIS}/${autor.bild}`, worksFor: { '@id': ORG } },
    publisher: { '@id': ORG }, isPartOf: { '@type': 'Blog', '@id': `${BASIS}/blog/#blog`, name: 'ScaleZ Blog', url: `${BASIS}/blog/` }, ...schlagworte
  };
  return fuelle(vorlage, {
    ...teile, ...a, url, seitentitel, beschreibung: a.auszug, text, inhalt, hatInhalt: inhalt.length >= 5, geaendert, minuten,
    schema: json({ '@context': 'https://schema.org', '@graph': [beitrag, krumen(url, ['Start', '/'], ['Blog', '/blog/'], [a.titel, `/blog/${a.slug}/`])] }),
    kategorieName: katName(a.kategorie), autorName: autor.name, autorRolle: autor.rolle, autorZeile: autor.zeile, autorBild: autor.bild,
    kontakt, kontaktName: AUTOREN[kontakt].name, kontaktZeile: AUTOREN[kontakt].zeile, kontaktAlt: AUTOREN[kontakt].alt,
    publiziertDe: datumDe(a.publiziert), geaendertDe: datumDe(geaendert), mehr: mehr.map((b) => blogKarte(b, '../', '', katName)).join('\n'),
    hatBild: !!a.bild, bild: a.bild || '', bildAlt: a.bildAlt || '', bildBreite: a.bildBreite || 1600, bildHoehe: a.bildHoehe || 900,
    passendeJobs: passendeStellen(a, offene).map(jobKarte).join('\n'), hatJobs: passendeStellen(a, offene).length > 0
  });
}
function blogUebersicht(html, artikel, katName) {
  html = zwischen(html, 'BEITRAEGE', artikel.map((a) => blogKarte(a, '', '', katName)).join('\n'));
  html = ersetze(html, /(data-blog-status>)[^<]*/, (a, vorne) => vorne + anzahl(artikel.length, 'Beitrag', 'Beiträge'));
  const schema = JSON.parse(html.match(/<!-- BLOG-SCHEMA:START -->\s*<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  schema.blogPost = artikel.map((a) => ({ '@type': 'BlogPosting', headline: a.titel, url: `${BASIS}/blog/${a.slug}/`, datePublished: a.publiziert, description: a.auszug, author: { '@type': 'Person', name: AUTOREN[a.autor].name } }));
  return zwischen(html, 'BLOG-SCHEMA', `  <script type="application/ld+json">\n${json(schema)}\n  </script>`);
}

/* ---------- Alles erzeugen: Map Pfad -> Inhalt ---------- */
export function erzeuge({ stichtag, auchAbgelaufene }) {
  const stellenAlle = ladeOrdner('content/jobs'), artikel = ladeOrdner('content/blog'), kategorien = JSON.parse(lies('content/kategorien.json'));
  const fehler = [...stellenAlle.flatMap((j) => pruefeStelle(j).map((f) => `Stelle ${j.slug}: ${f}`)), ...artikel.flatMap((a) => pruefeArtikel(a, kategorien).map((f) => `Artikel ${a.slug}: ${f}`))];
  if (fehler.length) throw new Error(`Der Build stoppt, weil Angaben fehlen:\n- ${fehler.join('\n- ')}`);
  const katName = (slug) => kategorien.find((k) => k.slug === slug).name;
  const offene = stellenAlle.filter((j) => istOffen(j, stichtag)), stellen = auchAbgelaufene ? stellenAlle : offene;
  const seiten = new Map(), jobVorlage = lies('vorlagen/stelle.html'), blogVorlage = lies('vorlagen/artikel.html'), jobTeile = rahmen('jobs/index.html'), blogTeile = rahmen('blog/index.html');
  for (const j of stellen) seiten.set(`jobs/${j.slug}/index.html`, stelleSeite(j, jobVorlage, jobTeile, stichtag));
  for (const a of artikel) seiten.set(`blog/${a.slug}/index.html`, artikelSeite(a, artikel, blogVorlage, blogTeile, katName, offene));
  seiten.set('jobs/index.html', stellenUebersicht(lies('jobs/index.html'), stellen));
  seiten.set('blog/index.html', blogUebersicht(lies('blog/index.html'), artikel, katName));
  seiten.set('fachkraefte/index.html', neueStellen(lies('fachkraefte/index.html'), offene));
  seiten.set('blog/suche.json', JSON.stringify(Object.fromEntries(artikel.map((a) => [a.slug, klartext(a.html)]))));
  return { seiten, stellen, artikel, abgelaufen: stellenAlle.filter((j) => !istOffen(j, stichtag)) };
}

/* Links auf Stellen und Artikel, die es nicht (mehr) gibt, führen auf die Übersicht statt ins Leere */
function loseLinks(ziel) {
  const lose = [];
  for (const datei of readdirSync(ziel, { recursive: true }).filter((d) => d.endsWith('index.html') && !d.startsWith(`admin${sep}`))) {
    const pfad = join(ziel, datei), html = readFileSync(pfad, 'utf8');
    const neu = html.replace(/href="((?:\.\.?\/|\/)?[^":#?]*\/)([#?][^"]*)?"/g, (alles, link) => {
      const voll = link.startsWith('/') ? join(ziel, link) : join(dirname(pfad), link), rel = relative(ziel, voll).split(sep);
      if (rel.length !== 2 || !['jobs', 'blog'].includes(rel[0]) || existsSync(join(voll, 'index.html'))) return alles;
      lose.push(`${datei.split(sep).join('/')} -> /${rel.join('/')}/`);
      return `href="${link.replace(/[^/]+\/$/, '')}"`;
    });
    if (neu !== html) writeFileSync(pfad, neu);
  }
  return lose;
}
function schreibe(ziel, seiten) {
  let neu = 0;
  for (const [pfad, inhalt] of seiten) {
    const voll = join(ziel, pfad);
    if (existsSync(voll) && readFileSync(voll, 'utf8').replace(/\r\n/g, '\n') === inhalt) continue;
    mkdirSync(dirname(voll), { recursive: true });
    writeFileSync(voll, inhalt);
    neu += 1;
  }
  return neu;
}

function los() {
  const arg = process.argv.slice(2), hat = (n) => arg.includes(n);
  const stichtag = arg.find((a) => a.startsWith('--stichtag='))?.slice(11) || heuteCH();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(stichtag)) throw new Error('Stichtag bitte als JJJJ-MM-TT');
  const imOrdner = hat('--hier') || hat('--vergleich');
  const { seiten, stellen, artikel, abgelaufen } = erzeuge({ stichtag, auchAbgelaufene: imOrdner });
  if (hat('--vergleich')) {
    const anders = [...seiten].filter(([p, t]) => !existsSync(join(WURZEL, p)) || lies(p) !== t).map(([p]) => p);
    console.log(anders.length ? `${anders.length} Seiten weichen ab:\n- ${anders.join('\n- ')}` : `Alle ${seiten.size} Dateien sind aktuell.`);
    process.exitCode = anders.length ? 1 : 0;
    return;
  }
  if (hat('--hier')) { console.log(`${schreibe(WURZEL, seiten)} von ${seiten.size} Dateien geändert.`); return; }
  const dist = join(WURZEL, 'dist');
  rmSync(dist, { recursive: true, force: true });
  const quelle = (p) => relative(WURZEL, p).split(sep);
  for (const eintrag of readdirSync(WURZEL)) {
    if (NICHT_AUSLIEFERN.has(eintrag.normalize('NFC'))) continue;
    /* alte Stellen- und Artikelseiten nicht mitkopieren, nur die frisch erzeugten gelten */
    cpSync(join(WURZEL, eintrag), join(dist, eintrag), { recursive: true, filter: (p) => { const q = quelle(p); return !(['jobs', 'blog'].includes(q[0]) && q.length > 1); } });
  }
  schreibe(dist, seiten);
  const lose = loseLinks(dist);
  console.log(`dist/ fertig (Stichtag ${stichtag}): ${stellen.length} Stellen, ${artikel.length} Artikel.`);
  if (abgelaufen.length) console.log(`Abgelaufen, nicht auf der Website: ${abgelaufen.map((j) => j.slug).join(', ')}`);
  if (lose.length) console.log(`Hinweis, Links führen jetzt auf die Übersicht:\n- ${lose.join('\n- ')}`);
}
if (process.argv[1] && fileURLToPath(import.meta.url).toLowerCase() === process.argv[1].replace(/\//g, sep).toLowerCase()) los();
