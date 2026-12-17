/* build.mjs: baut aus content/ die fertigen Seiten für Stellen und Blog.

   node tools/build.mjs              ganze Website nach dist/ (so veröffentlicht Netlify sie), dazu die IndexNow-Liste
   node tools/build.mjs --hier       schreibt Stellen- und Blogseiten direkt in diesen Ordner (Vorschau, auch abgelaufene Stellen)
   node tools/build.mjs --vergleich  schreibt nichts, vergleicht mit den Seiten in diesem Ordner
   Zusatz: --stichtag=JJJJ-MM-TT     rechnet mit diesem Tag statt mit heute

   Entwürfe (content/entwuerfe/) liest dieses Skript nie. Aussehen: vorlagen/stelle.html und vorlagen/artikel.html.
   Kopf- und Fusszeile kommen aus jobs/index.html und blog/index.html. Braucht nur Node, keine Pakete. */
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BASIS, BRANCHEN, FACHBEREICHE, chf, esc, heuteCH, istOffen, jobPosting, lohnKurz, lohnLang, pensumText, pruefeStelle, verlaengert } from '../lib/job-schema.mjs';
import { KANTONE, NACHBARN, rechne, steuerDaten } from '../lib/steuer.mjs';
import { fingerabdruck, geaendert, sitemapPfade } from '../lib/indexnow.mjs';

const WURZEL = join(dirname(fileURLToPath(import.meta.url)), '..');
const ORG = `${BASIS}/#organization`;
/* alles, was nicht auf die Website gehört */
const NICHT_AUSLIEFERN = new Set(['.git', '.github', '.claude', '.gitignore', 'content', 'vorlagen', 'lib', 'tools', 'dist', 'node_modules', 'netlify', 'OFFENE-PUNKTE.md', 'CLAUDE.md', 'STYLEGUIDE.md', 'ÄNDERUNGEN.md', 'README.md']);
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
  /* Zusätze (17.12.2026): Kurz gesagt, Fragen, Knöpfe, Quellen */
  if (a.kurz && (!Array.isArray(a.kurz) || a.kurz.some((k) => typeof k !== 'string' || !k.trim()))) f.push('«Kurz gesagt» ist ungültig');
  if (a.fragen && (!Array.isArray(a.fragen) || a.fragen.some((q) => !q.frage || !q.antwort))) f.push('Eine Frage hat keine Antwort');
  if (a.weiter && (!Array.isArray(a.weiter) || a.weiter.length > 3 || a.weiter.some((w) => !w.text || !/^\/[a-z0-9\/-]*$/.test(w.href || '') || !['primary', 'secondary'].includes(w.art)))) f.push('Ein Knopf am Ende ist ungültig (Text, Pfad ab /, Art primary oder secondary)');
  if (a.quellen && (!Array.isArray(a.quellen) || a.quellen.some((q) => !q.titel || !/^https:\/\/[^\s"<>]+$/.test(q.url || '')))) f.push('Eine Quelle ist ungültig (Titel und https-Adresse)');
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
    heroVariante: fach.ordner === 'gebaeudetechnik' ? 'gt' : 'bau', stelleLink: linkText(titelKurz),
    /* 17.12.2026: «Netto im Kanton …» führt auf die Steuerseite des Kantons der Stelle */
    kantonSlug: KANTONE.find((k) => k.code === j.kanton).slug, kantonName: KANTONE.find((k) => k.code === j.kanton).name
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
{{{bildHtml}}}              <p class="blog-card__pill">{{kategorieName}}</p>
              <h3 class="blog-card__title"><a class="blog-card__link" href="{{pfad}}{{slug}}/" data-blog-titel>{{titel}}</a></h3>
              <p class="blog-card__text" data-blog-text>{{auszug}}</p>
              <div class="ub2-karte__fuss"><p class="blog-card__date"><time datetime="{{publiziert}}">{{datum}}</time></p><span class="ub2-karte__lesen" aria-hidden="true">Lesen <span class="ub2-karte__pfeil">→</span></span></div>
            </article>
          </li>`;
/* Kartenbild (17.12.2026): kleine Fassung «-800» neben dem Titelbild «-1600», sonst das Titelbild selbst */
const kartenBild = (a) => { const klein = a.bild && a.bild.replace(/-1600\.(webp|jpe?g|png)$/, '-800.$1'); return a.bild ? (existsSync(join(WURZEL, klein)) ? klein : a.bild) : ''; };
const blogKarte = (a, pfad, zusatz, katName) => fuelle(BLOG_KARTE, { ...a, pfad, zusatz, kategorieName: katName(a.kategorie), datum: datumDe(a.publiziert),
  bildHtml: a.bild ? `              <img class="blog-card__bild" src="${pfad}../${kartenBild(a)}" alt="" width="800" height="450" loading="lazy" decoding="async">\n` : '' });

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
  const fragen = a.fragen || [], quellen = a.quellen || [], weiter = (a.weiter || []).map((w) => ({ knopf: w.text, art: w.art, href: `../../${w.href.slice(1)}` }));
  if (fragen.length) inhalt.push({ id: 'haeufige-fragen', text: 'Häufige Fragen' });
  if (quellen.length) inhalt.push({ id: 'quellen', text: 'Quellen' });
  const andere = alle.filter((b) => b !== a), mehr = [...andere.filter((b) => b.kategorie === a.kategorie), ...andere.filter((b) => b.kategorie !== a.kategorie)].slice(0, 3);
  const schlagworte = a.fachbereiche.length ? { keywords: [...a.fachbereiche, katName(a.kategorie)].join(', ') } : {};
  const beitrag = {
    '@type': 'BlogPosting', '@id': `${url}#beitrag`, headline: a.titel, description: a.auszug, inLanguage: 'de-CH', datePublished: a.publiziert, dateModified: geaendert,
    mainEntityOfPage: { '@type': 'WebPage', '@id': url }, url, articleSection: katName(a.kategorie), wordCount: woerter, timeRequired: `PT${minuten}M`,
    author: { '@type': 'Person', name: autor.name, url: `${BASIS}/ueber-uns/`, jobTitle: autor.beruf, image: `${BASIS}/${autor.bild}`, worksFor: { '@id': ORG } },
    publisher: { '@id': ORG }, isPartOf: { '@type': 'Blog', '@id': `${BASIS}/blog/#blog`, name: 'ScaleZ Blog', url: `${BASIS}/blog/` }, ...schlagworte,
    ...(a.bild ? { image: { '@type': 'ImageObject', url: `${BASIS}/${a.bild}`, width: a.bildBreite || 1600, height: a.bildHoehe || 900 } } : {}),
    ...(a.kurz?.length ? { abstract: a.kurz.join(' ') } : {}),
    ...(quellen.length ? { citation: quellen.map((q) => ({ '@type': 'CreativeWork', name: q.titel, url: q.url, ...(q.herausgeber ? { publisher: { '@type': 'Organization', name: q.herausgeber } } : {}) })) } : {})
  };
  const faq = fragen.length ? [{ '@type': 'FAQPage', '@id': `${url}#faq`, mainEntity: fragen.map((q) => ({ '@type': 'Question', name: q.frage, acceptedAnswer: { '@type': 'Answer', text: q.antwort } })) }] : [];
  return fuelle(vorlage, {
    ...teile, ...a, url, seitentitel, beschreibung: a.auszug, text, inhalt, hatInhalt: inhalt.length >= 5, geaendert, minuten,
    schema: json({ '@context': 'https://schema.org', '@graph': [beitrag, krumen(url, ['Start', '/'], ['Blog', '/blog/'], [a.titel, `/blog/${a.slug}/`]), ...faq] }),
    kurz: a.kurz || [], hatKurz: !!a.kurz?.length, fragen, hatFragen: fragen.length > 0, weiter, hatWeiter: weiter.length > 0,
    quellen: quellen.map((q) => ({ quelle: q.titel, adresse: q.url, herausgeber: q.herausgeber ? [q.herausgeber] : [] })), hatQuellen: quellen.length > 0,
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

/* ---------- Steuerrechner: Kantonsseiten und Kantonsliste (17.12.2026) ----------
   Eine Seite je Kanton unter /fachkraefte/steuerrechner/<kanton>/ (Lohntabelle, Familie, Nachbarkantone, offene Stellen, FAQ)
   und die Balkenliste der Deutschschweiz auf der Steuerrechner-Seite. Gerechnet mit lib/steuer.mjs, also gleich wie der Rechner. */
const LOEHNE = [60000, 70000, 80000, 90000, 100000, 120000, 150000, 200000];
const FAMILIE = [['A0', 'Ledig, ohne Kinder (Tarif A0)'], ['H1', 'Alleinerziehend, 1 Kind (Tarif H1)'], ['B0', 'Verheiratet, ein Einkommen (Tarif B0)'],
  ['B2', 'Verheiratet, ein Einkommen, 2 Kinder (Tarif B2)'], ['C0', 'Verheiratet, beide berufstätig (Tarif C0)']];
const NICHT_DEUTSCHSCHWEIZ = new Set(['VS', 'TI', 'GE', 'VD', 'FR', 'JU', 'NE']);
const zahl = (n) => chf(Math.round(n));
const prozent = (teil, ganz) => `${(teil / ganz * 100).toFixed(2).replace('.', ',')} %`;
function steuerUebersicht(stichtag) {
  const daten = steuerDaten(WURZEL, Number(stichtag.slice(0, 4)));
  const reihe = KANTONE.map((k) => ({ ...k, ...rechne(daten, k.code, 100000) })).sort((a, b) => a.steuer - b.steuer);
  reihe.forEach((k, i) => { k.rang = i + 1; });
  const nach = Object.fromEntries(reihe.map((k) => [k.code, k]));
  return { daten, reihe, nach, jahr: Math.max(...Object.values(daten.tarifJahr)) };
}
function kantonsliste(html, { reihe }) {
  const liste = reihe.filter((k) => !NICHT_DEUTSCHSCHWEIZ.has(k.code)), fehlen = reihe.filter((k) => NICHT_DEUTSCHSCHWEIZ.has(k.code));
  const zeilen = liste.map((k, i) => `            <li class="st2-kanton${i === 0 ? ' st2-kanton--tief' : i === liste.length - 1 ? ' st2-kanton--hoch' : ''}">
              <span class="st2-kanton__name"><span class="st2-kanton__platz" title="Platz ${k.rang} von 26 Kantonen"><span class="visually-hidden">Platz </span>${k.rang}<span class="visually-hidden"> von 26</span></span> <a class="st2-kanton__link" href="${k.slug}/">${k.name}</a></span>
              <span class="st2-kanton__spur" aria-hidden="true"><span class="st2-kanton__balken" style="width:${(k.steuer / 15000 * 100).toFixed(1)}%"></span></span>
              <span class="st2-kanton__betrag">CHF ${zahl(k.steuer)}</span>
              <span class="st2-kanton__rang">${prozent(k.steuer, k.brutto)} vom Lohn</span>
            </li>`).join('\n');
  const uebrige = fehlen.map((k) => `<a class="text-link" href="${k.slug}/">${k.name}</a> (${k.rang})`);
  const neu = `        <div class="st2-vergleich" role="region" aria-label="Steuern pro Jahr bei CHF 100'000 Bruttolohn, ledig, ohne Kinder, ohne Kirchensteuer, Kantone der Deutschschweiz">
          <p class="st2-vergleich__titel">Steuern pro Jahr bei CHF 100'000 Bruttolohn, ledig, ohne Kinder, ohne Kirchensteuer, Kantone der Deutschschweiz</p>
          <ol class="st2-vergleich__liste">
${zeilen}
          </ol>
        </div>
        <p class="st2-platz-hinweis"><strong>Die Zahl im Kreis ist der Platz unter allen 26 Kantonen der Schweiz:</strong> 1 = tiefste Steuern, 26 = höchste. Nicht in der Liste und deshalb als Nummern übersprungen: ${uebrige.slice(0, -1).join(', ')} und ${uebrige.at(-1)}. Ein Klick auf einen Kanton zeigt Lohntabelle, Familie und Nachbarkantone.</p>`;
  return zwischen(html, 'KANTON-LISTE', neu);
}
const KANTON_JOB = `          <li class="sk2-job"><a class="sk2-job__link" href="../../../jobs/{{slug}}/"><span class="sk2-job__branche">{{branche}}</span><span class="sk2-job__titel">{{titelKurz}}</span><span class="sk2-job__ort">{{ort}} · {{pensum}}</span><span class="sk2-job__fuss"><span class="sk2-job__lohn">{{lohn}}</span><span class="sk2-job__pfeil" aria-hidden="true">→</span></span></a></li>`;
function kantonSeite(k, uebersicht, offene, vorlage, teile) {
  const { daten, reihe, nach } = uebersicht, jahr = daten.tarifJahr[k.code];
  const url = `${BASIS}/fachkraefte/steuerrechner/${k.slug}/`, r100 = nach[k.code], tief = reihe[0], hoch = reihe.at(-1);
  const r80 = rechne(daten, k.code, 80000);
  const zeilen = LOEHNE.map((b) => {
    const r = rechne(daten, k.code, b);
    return { brutto: zahl(b), sozial: zahl(r.sozial), steuer: zahl(r.steuer), satz: prozent(r.steuer, b), netto: zahl(r.netto), monat: zahl(r.netto / 12), markiert: b === 100000 ? ' class="sk2-tabelle__markiert"' : '' };
  });
  const familie = FAMILIE.map(([tarif, situation]) => {
    const r = rechne(daten, k.code, 100000, { tarif });
    return { situation, steuer: zahl(r.steuer), netto: zahl(r.netto), monat: zahl(r.netto / 12) };
  });
  const gruppe = [k.code, ...NACHBARN[k.code]].map((c) => nach[c]).sort((a, b) => a.steuer - b.steuer);
  const nachbarn = gruppe.map((n) => ({
    rang: n.rang, steuer: zahl(n.steuer), satz: prozent(n.steuer, n.brutto), breite: (n.steuer / 16000 * 100).toFixed(1),
    klasse: n.code === k.code ? ' sk2-kanton--hier' : '', link: n.code === k.code ? `<strong>${esc(n.name)}</strong>` : `<a class="st2-kanton__link" href="../${n.slug}/">${esc(n.name)}</a>`
  }));
  const guenstigsterNachbar = gruppe.find((n) => n.code !== k.code);
  let vergleichSatz;
  if (r100.rang === 1) vergleichSatz = `${k.name} hat die tiefsten Steuern der Schweiz. Im Kanton ${hoch.name} zahlst du bei gleichem Lohn CHF ${zahl(hoch.steuer - r100.steuer)} mehr pro Jahr.`;
  else if (r100.rang === 26) vergleichSatz = `${k.name} hat die höchsten Steuern der Schweiz. Im Kanton ${tief.name} zahlst du bei gleichem Lohn CHF ${zahl(r100.steuer - tief.steuer)} weniger pro Jahr.`;
  else vergleichSatz = `Gegenüber dem Kanton ${tief.name} mit den tiefsten Steuern zahlst du im Kanton ${k.name} CHF ${zahl(r100.steuer - tief.steuer)} mehr pro Jahr, gegenüber dem Kanton ${hoch.name} mit den höchsten Steuern CHF ${zahl(hoch.steuer - r100.steuer)} weniger.`;
  if (guenstigsterNachbar.code !== tief.code) vergleichSatz += guenstigsterNachbar.steuer < r100.steuer
    ? ` Unter den Nachbarkantonen ist ${guenstigsterNachbar.name} am günstigsten (CHF ${zahl(r100.steuer - guenstigsterNachbar.steuer)} weniger).`
    : ` Alle Nachbarkantone haben höhere Steuern.`;
  /* Stellen: im Kanton, sonst in den Nachbarkantonen, sonst die neusten */
  let stellenListe = offene.filter((j) => j.kanton === k.code), stellenTitel = `Offene Stellen im Kanton ${k.name}`;
  if (!stellenListe.length) { stellenListe = offene.filter((j) => NACHBARN[k.code].includes(j.kanton)); stellenTitel = `Offene Stellen in der Nähe des Kantons ${k.name}`; }
  if (!stellenListe.length) { stellenListe = offene; stellenTitel = 'Offene Stellen in der Deutschschweiz'; }
  const gezeigt = stellenListe.slice(0, 6), mehr = stellenListe.length - gezeigt.length;
  const stellenSatz = `Festanstellungen in Bauwesen, Gebäudetechnik, Industrie & Technik und Finanzwesen, diskret vermittelt von ScaleZ.${mehr > 0 ? ` ${anzahl(mehr, 'weitere Stelle', 'weitere Stellen')} findest du in der Übersicht.` : ''}`;
  const einordnung = r100.rang <= 8 ? `Damit gehört ${k.name} zu den günstigeren Kantonen.` : r100.rang <= 18 ? `Damit liegt ${k.name} im Mittelfeld.` : `Damit gehört ${k.name} zu den teureren Kantonen.`;
  const fragen = [
    [`Wie viel Steuern zahle ich im Kanton ${k.name} bei CHF 100'000 Lohn?`, `Als ledige Person ohne Kinder rund CHF ${zahl(r100.steuer)} pro Jahr (${prozent(r100.steuer, 100000)} des Lohns), ohne Kirchensteuer. Nach Sozialabzügen und Steuern bleiben dir rund CHF ${zahl(r100.netto)} im Jahr oder CHF ${zahl(r100.netto / 12)} pro Monat.`],
    [`Wie viel bleibt netto von CHF 80'000 im Kanton ${k.name}?`, `Bei CHF 80'000 Bruttolohn bleiben einer ledigen Person ohne Kinder rund CHF ${zahl(r80.netto)} im Jahr, also CHF ${zahl(r80.netto / 12)} pro Monat. Davon gehen CHF ${zahl(r80.sozial)} an Sozialabzügen und CHF ${zahl(r80.steuer)} an Steuern ab.`],
    [`Ist der Kanton ${k.name} steuergünstig?`, `${k.name} liegt bei CHF 100'000 Bruttolohn auf Platz ${r100.rang} von 26 Kantonen (1 = tiefste Steuern). ${einordnung} Am tiefsten sind die Steuern im Kanton ${tief.name}, am höchsten im Kanton ${hoch.name}.`],
    ['Gilt die Rechnung auch, wenn ich keine Quellensteuer zahle?', 'Ja, als gute Schätzung. Die Quellensteuertarife bilden die ordentliche Steuer mit einem durchschnittlichen Gemeindesteuerfuss ab. Wer ordentlich besteuert wird, kann eigene Abzüge geltend machen, zum Beispiel für die Säule 3a, und zahlt deshalb oft etwas weniger. Je nach Gemeinde liegt der Betrag höher oder tiefer.']
  ].map(([frage, antwort]) => ({ frage, antwort }));
  const seitentitel = `Steuern Kanton ${k.name} ${jahr}: Netto vom Bruttolohn | ScaleZ`;
  const beschreibung = `Steuerrechner ${k.name}: Bei CHF 100'000 Bruttolohn bleiben ledig rund CHF ${zahl(r100.netto)} netto, die Steuern betragen CHF ${zahl(r100.steuer)} (Platz ${r100.rang} von 26). Lohntabelle, Familie, Nachbarkantone.`;
  const graph = [
    { '@type': 'WebPage', '@id': `${url}#webpage`, url, name: seitentitel, description: beschreibung, inLanguage: 'de-CH', isPartOf: { '@id': `${BASIS}/#website` }, publisher: { '@id': ORG }, breadcrumb: { '@id': `${url}#breadcrumb` }, about: { '@type': 'AdministrativeArea', name: `Kanton ${k.name}` } },
    krumen(url, ['Start', '/'], ['Fachkräfte', '/fachkraefte/'], ['Steuerrechner', '/fachkraefte/steuerrechner/'], [`Kanton ${k.name}`, `/fachkraefte/steuerrechner/${k.slug}/`]),
    { '@type': 'FAQPage', '@id': `${url}#faq`, mainEntity: fragen.map((f) => ({ '@type': 'Question', name: f.frage, acceptedAnswer: { '@type': 'Answer', text: f.antwort } })) }
  ];
  return fuelle(vorlage, {
    ...teile, slug: k.slug, name: k.name, jahr, url, seitentitel, beschreibung, ogTitel: `Steuern im Kanton ${k.name}: Was bleibt vom Lohn?`,
    schema: json({ '@context': 'https://schema.org', '@graph': graph }),
    antwort: `Bei CHF 100'000 Bruttolohn bleiben einer ledigen Person ohne Kinder im Kanton ${k.name} rund CHF ${zahl(r100.netto)} netto im Jahr. Die Steuern von Bund, Kanton und Gemeinde betragen rund CHF ${zahl(r100.steuer)}, das ist Platz ${r100.rang} von 26 Kantonen.`,
    nettoMonat: zahl(r100.netto / 12), steuer: zahl(r100.steuer), rang: r100.rang, zeilen, familie, nachbarn, vergleichSatz,
    stellenTitel, stellenSatz, hatStellen: gezeigt.length > 0, region: regionVon(k.code) ? [regionVon(k.code)] : [],
    stellen: gezeigt.map((j) => { const [, titelKurz] = j.titel.match(/^(.*?)\s*(\(m\/w\/d\))$/i) || [null, j.titel]; return fuelle(KANTON_JOB, { slug: j.slug, titelKurz, branche: BRANCHEN[j.branche].name, ort: j.ort, pensum: pensumText(j), lohn: lohnKurz(j) }); }).join('\n'),
    fragen, alleKantone: KANTONE.filter((x) => x.code !== k.code).map((x) => `          <li><a class="sk2-alle__link" href="../${x.slug}/">${esc(x.name)}</a></li>`).join('\n')
  });
}

/* ---------- Regionen (17.12.2026): eine Seite pro Region für Suchen wie «Headhunter Zürich» oder «Personalvermittlung Basel» ----------
   /regionen/ (Übersicht) und /regionen/<slug>/. Stellen aus content/jobs (im Kanton, sonst in den Nachbarkantonen), Steuerzahlen wie auf den
   Kantonsseiten. Der Text «markt» ist von Hand geschrieben und soll nur Allgemeingültiges über die Region sagen, keine eigenen Kennzahlen. */
const REGIONEN = [
  { slug: 'zuerich', name: 'Zürich', kantone: ['ZH'], orte: 'Zürich, Winterthur, Uster und dem Glattal',
    markt: 'Der Kanton Zürich ist der grösste Arbeitsmarkt der Schweiz. Wohn-, Infrastruktur- und Gewerbebauten entstehen laufend, Banken, Versicherungen und Treuhandfirmen suchen Fachleute im Finanzwesen. Entsprechend gross ist die Konkurrenz um gute Fachkräfte, und viele von ihnen suchen nicht aktiv. Wir sprechen sie direkt an.' },
  { slug: 'basel', name: 'Basel', kantone: ['BS', 'BL'], orte: 'Basel, Münchenstein, Liestal und Pratteln',
    markt: 'In der Region Basel prägen Pharma, Chemie und Life Sciences den Arbeitsmarkt. Labor-, Produktions- und Bürobauten brauchen Elektro- und HLKS-Fachleute mit Erfahrung in anspruchsvollen Anlagen, dazu kommen Bau- und Industriebetriebe in beiden Basel.' },
  { slug: 'bern', name: 'Bern', kantone: ['BE'], orte: 'Bern, Thun, Biel und Burgdorf',
    markt: 'Bern ist Sitz der Bundesverwaltung und einer der grössten Kantone der Schweiz. Infrastruktur-, Verkehrs- und Tiefbauprojekte sind hier besonders zahlreich, dazu kommen Industrie- und Präzisionsbetriebe im Raum Biel und Thun.' },
  { slug: 'aargau', name: 'Aargau', kantone: ['AG'], orte: 'Aarau, Baden, Brugg und Lenzburg',
    markt: 'Der Aargau liegt zwischen Zürich, Basel und Bern und ist ein Industrie- und Energiekanton. Maschinenbau, Energietechnik und Bauunternehmen suchen hier Fachleute, die nahe am Wohnort arbeiten und nicht täglich in die Städte pendeln möchten.' },
  { slug: 'solothurn', name: 'Solothurn', kantone: ['SO'], orte: 'Solothurn, Olten und Grenchen',
    markt: 'Solothurn liegt mitten in der Deutschschweiz, Olten ist einer der wichtigsten Verkehrsknoten des Landes. Präzisionsindustrie, Logistik, Bau und Gebäudetechnik prägen die Region, und Fachleute aus Bern, Basel und dem Aargau sind schnell vor Ort.' },
  { slug: 'zug', name: 'Zug', kantone: ['ZG'], orte: 'Zug, Baar, Cham und Rotkreuz',
    markt: 'Zug zieht dank tiefer Steuern viele internationale Firmen, Handelsunternehmen und Finanzdienstleister an. Gefragt sind Fachleute im Finanzwesen, aber auch in Bau und Gebäudetechnik, weil laufend neue Büro- und Wohnbauten entstehen.' },
  { slug: 'luzern', name: 'Luzern', kantone: ['LU'], orte: 'Luzern, Kriens, Emmen und Sursee',
    markt: 'Luzern ist das Zentrum der Zentralschweiz. Bau- und Gebäudetechnikfirmen, Industriebetriebe und Dienstleister aus der ganzen Region suchen hier Fachkräfte, oft auch für Standorte in Zug, Schwyz und Nidwalden.' }
];
const REGION_FACHBEREICHE = [
  { ordner: 'bauwesen', titel: 'Bauwesen', beispiele: 'Bauleitung, Polier, Tiefbau, Architektur' },
  { ordner: 'gebaeudetechnik', titel: 'Gebäudetechnik', beispiele: 'Elektro, Heizung, Lüftung, Sanitär, Automation' },
  { ordner: 'industrie-technik', titel: 'Industrie & Technik', beispiele: 'Automation, SPS, Maschinenbau, Service' },
  { ordner: 'finanzwesen', titel: 'Finanzwesen', beispiele: 'Buchhaltung, Treuhand, Controlling' }
];
const regionVon = (code) => REGIONEN.find((r) => r.kantone.includes(code));
/* Kopf- und Fusszeile aus der Unternehmensseite für eine Seite «tiefe» Ordner unter der Wurzel; «Unternehmen» ist dort nicht markiert */
function rahmenFuer(tiefe) {
  const teil = (name) => lies('unternehmen/index.html').match(new RegExp(`<!-- ${name}:START -->[\\s\\S]*?<!-- ${name}:END -->`))[0]
    .replace(/(href|src)="\.\.\//g, `$1="${'../'.repeat(tiefe)}`).replace(/href="\.\/" aria-current="page"/g, `href="${'../'.repeat(tiefe)}unternehmen/"`);
  return { kopfzeile: teil('HEADER'), fusszeile: teil('FOOTER') };
}
function regionStellen(r, offene) {
  let liste = offene.filter((j) => r.kantone.includes(j.kanton)), titel = `Offene Stellen in der Region ${r.name}`, inRegion = liste.length;
  if (!liste.length) { liste = offene.filter((j) => r.kantone.some((c) => NACHBARN[c].includes(j.kanton))); titel = `Offene Stellen in der Nähe der Region ${r.name}`; }
  if (!liste.length) { liste = offene; titel = 'Offene Stellen in der Deutschschweiz'; }
  return { liste, titel, inRegion };
}
function regionSeite(r, steuer, offene, vorlage, teile) {
  const url = `${BASIS}/regionen/${r.slug}/`, p = '../../';
  const { liste, titel: stellenTitel, inRegion } = regionStellen(r, offene), gezeigt = liste.slice(0, 6), mehr = liste.length - gezeigt.length;
  const kantone = r.kantone.map((c) => steuer.nach[c]).map((k) => ({ slug: k.slug, kanton: k.name, rang: k.rang, steuer: zahl(k.steuer), monat: zahl(k.netto / 12) }));
  const stellenSatz = inRegion
    ? `Zurzeit ${inRegion === 1 ? 'ist 1 Festanstellung' : `sind ${inRegion} Festanstellungen`} in der Region ${r.name} ausgeschrieben, alle mit Lohnangabe. Für dich ist die Vermittlung kostenlos und diskret.${mehr > 0 ? ` ${anzahl(mehr, 'weitere Stelle', 'weitere Stellen')} findest du in der Übersicht.` : ''}`
    : `Zurzeit ist in der Region ${r.name} keine Stelle öffentlich ausgeschrieben. Viele Stellen besetzen wir diskret, ohne Inserat: Schick uns deinen Lebenslauf, und wir melden uns, sobald etwas passt.`;
  const nettoSatz = kantone.length === 1
    ? `Bei CHF 100'000 Bruttolohn bleiben einer ledigen Person ohne Kinder im Kanton ${kantone[0].kanton} rund CHF ${kantone[0].monat} netto pro Monat. Das ist Platz ${kantone[0].rang} von 26 Kantonen (1 = tiefste Steuern).`
    : `Bei CHF 100'000 Bruttolohn bleiben einer ledigen Person ohne Kinder ${kantone.map((k) => `im Kanton ${k.kanton} rund CHF ${k.monat}`).join(', ').replace(/, ([^,]*)$/, ' und $1')} netto pro Monat.${Math.max(...r.kantone.map((c) => steuer.nach[c].netto)) - Math.min(...r.kantone.map((c) => steuer.nach[c].netto)) > 1200 ? ' Wo du wohnst, macht also einen Unterschied.' : ' Die beiden Kantone liegen fast gleichauf.'}`;
  const fragen = [
    [`Was kostet ein Headhunter in der Region ${r.name}?`, 'Für Unternehmen ist das Honorar ein Prozentsatz des Jahreslohns der besetzten Stelle, entweder als Suchmandat mit Anzahlung oder auf Erfolgsbasis, bei der Sie erst nach der Vertragsunterzeichnung zahlen. Recherche, Direktansprache, Gespräche und Referenzen sind enthalten. Die genauen Konditionen stehen in Ihrer Offerte. Für Fachkräfte ist die Vermittlung kostenlos.'],
    [`Wie schnell findet ScaleZ Fachkräfte in der Region ${r.name}?`, 'Erste passende Profile erhalten Sie in der Regel ab der zweiten Woche. Die meisten Suchen schliessen wir innerhalb von 23 Tagen mit einem unterschriebenen Arbeitsvertrag ab, spätestens bis zum Ende der Suchfrist von drei Monaten.'],
    [`Welche Fachkräfte vermittelt ScaleZ in der Region ${r.name}?`, `Festanstellungen in vier Fachbereichen: Bauwesen (zum Beispiel Bauleitung, Polier, Tiefbau), Gebäudetechnik (Elektro, Heizung, Lüftung, Sanitär, Gebäudeautomation), Industrie & Technik (Automation, Maschinenbau) und Finanzwesen (Buchhaltung, Treuhand, Controlling). Wir arbeiten in ${r.orte} und der ganzen Deutschschweiz.`],
    [`Ich suche einen Job in der Region ${r.name}. Kostet mich ScaleZ etwas?`, 'Nein. Für Fachkräfte ist unser Service komplett kostenlos, bezahlt wird er von der Firma, die uns beauftragt. Dein Profil geht nur an Firmen, denen du vorher zugestimmt hast, auf Wunsch zuerst ohne Namen.']
  ].map(([frage, antwort]) => ({ frage, antwort }));
  const seitentitel = `Headhunter ${r.name}: Personalvermittlung | ScaleZ`;
  const beschreibung = `Personalvermittlung in ${r.orte}: ScaleZ findet Fachkräfte für Bauwesen, Gebäudetechnik, Industrie und Finanzwesen. Festanstellung, für Fachkräfte kostenlos.`;
  const graph = [
    { '@type': 'WebPage', '@id': `${url}#webpage`, url, name: seitentitel, description: beschreibung, inLanguage: 'de-CH', isPartOf: { '@id': `${BASIS}/#website` }, publisher: { '@id': ORG }, breadcrumb: { '@id': `${url}#breadcrumb` } },
    krumen(url, ['Start', '/'], ['Regionen', '/regionen/'], [r.name, `/regionen/${r.slug}/`]),
    { '@type': 'Service', '@id': `${url}#service`, name: `Personalvermittlung und Headhunting in der Region ${r.name}`, serviceType: 'Personalvermittlung', provider: { '@id': ORG },
      areaServed: r.kantone.map((c) => ({ '@type': 'AdministrativeArea', name: `Kanton ${steuer.nach[c].name}` })), audience: { '@type': 'BusinessAudience', name: 'Unternehmen in Bauwesen, Gebäudetechnik, Industrie und Finanzwesen' } },
    { '@type': 'FAQPage', '@id': `${url}#faq`, mainEntity: fragen.map((f) => ({ '@type': 'Question', name: f.frage, acceptedAnswer: { '@type': 'Answer', text: f.antwort } })) }
  ];
  return fuelle(vorlage, {
    ...teile, p, slug: r.slug, name: r.name, orte: r.orte, markt: r.markt, url, seitentitel, beschreibung, ogTitel: `Headhunter in der Region ${r.name}`,
    schema: json({ '@context': 'https://schema.org', '@graph': graph }),
    antwort: `ScaleZ vermittelt Fachkräfte in Festanstellung in ${r.orte}: für Bauwesen, Gebäudetechnik, Industrie & Technik und Finanzwesen. Persönlich geführt aus Zürich, mit einem festen Ansprechpartner und nur wenigen, geprüften Profilen.`,
    anzahlStellen: inRegion, fachbereiche: REGION_FACHBEREICHE, kantone, nettoSatz, stellenTitel, stellenSatz, hatStellen: gezeigt.length > 0,
    stellen: gezeigt.map((j) => { const [, titelKurz] = j.titel.match(/^(.*?)\s*(\(m\/w\/d\))$/i) || [null, j.titel]; return fuelle(KANTON_JOB.replace('../../../', p), { slug: j.slug, titelKurz, branche: BRANCHEN[j.branche].name, ort: j.ort, pensum: pensumText(j), lohn: lohnKurz(j) }); }).join('\n'),
    fragen, andere: REGIONEN.filter((x) => x !== r).map(({ slug, name }) => ({ slug, name }))
  });
}
function regionenUebersicht(offene, vorlage, teile) {
  const url = `${BASIS}/regionen/`, seitentitel = 'Personalvermittlung Deutschschweiz: Regionen | ScaleZ';
  const beschreibung = 'ScaleZ vermittelt Fachkräfte in Zürich, Basel, Bern, Aargau, Solothurn, Zug und Luzern: Bauwesen, Gebäudetechnik, Industrie & Technik und Finanzwesen.';
  const regionen = REGIONEN.map((r) => { const n = offene.filter((j) => r.kantone.includes(j.kanton)).length; return { slug: r.slug, name: r.name, orte: r.orte, stellen: n ? anzahl(n, 'offene Stelle', 'offene Stellen') : 'Stellen in der Nähe' }; });
  const graph = [
    { '@type': 'CollectionPage', '@id': `${url}#webpage`, url, name: seitentitel, description: beschreibung, inLanguage: 'de-CH', isPartOf: { '@id': `${BASIS}/#website` }, publisher: { '@id': ORG }, breadcrumb: { '@id': `${url}#breadcrumb` },
      hasPart: REGIONEN.map((r) => ({ '@id': `${url}${r.slug}/#webpage` })) },
    krumen(url, ['Start', '/'], ['Regionen', '/regionen/'])
  ];
  return fuelle(vorlage, {
    ...teile, p: '../', slug: 'regionen', url, seitentitel, beschreibung, ogTitel: 'Headhunter für die ganze Deutschschweiz', schema: json({ '@context': 'https://schema.org', '@graph': graph }),
    antwort: 'ScaleZ vermittelt Fachkräfte in Festanstellung in Zürich, Basel, Bern, dem Aargau, Solothurn, Zug und Luzern, für Bauwesen, Gebäudetechnik, Industrie & Technik und Finanzwesen.', regionen
  });
}

/* ---------- Sitemap und llms.txt (17.12.2026) ----------
   sitemap.xml: alle öffentlichen Seiten (ohne Admin, Modul-Bibliotheken, Weiterleitungen und noindex-Seiten), offene Stellen, Artikel, Kantonsseiten.
   llms.txt: Kurzbeschreibung von ScaleZ mit den wichtigsten Seiten für KI-Systeme (Format nach llmstxt.org). */
const NICHT_IN_SITEMAP = /^(admin|modul|docs|vorlagen|content|lib|tools|dist|node_modules|assets|\.)/;
function statischeSeiten() {
  return readdirSync(WURZEL, { recursive: true }).map((d) => d.split(sep).join('/')).filter((d) => d.endsWith('index.html') && !NICHT_IN_SITEMAP.test(d) && !/^(jobs|blog|regionen)\/[^/]+\/|^fachkraefte\/steuerrechner\/[^/]+\/|^regionen\/index/.test(d))
    .filter((d) => !/<meta name="robots" content="[^"]*noindex/.test(lies(d))).map((d) => `/${d.replace(/index\.html$/, '')}`).sort();
}
function sitemap(statisch, offene, artikel) {
  const eintrag = (pfad, datum) => `  <url><loc>${BASIS}${pfad}</loc>${datum ? `<lastmod>${datum}</lastmod>` : ''}</url>`;
  return `<?xml version="1.0" encoding="UTF-8"?>
<!-- Erzeugt mit tools/build.mjs. Nicht von Hand ändern. -->
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...statisch.map((p) => eintrag(p)), eintrag('/regionen/'), ...REGIONEN.map((r) => eintrag(`/regionen/${r.slug}/`)), ...KANTONE.map((k) => eintrag(`/fachkraefte/steuerrechner/${k.slug}/`)),
  ...offene.map((j) => eintrag(`/jobs/${j.slug}/`, j.publiziert)), ...artikel.map((a) => eintrag(`/blog/${a.slug}/`, a.geaendert || a.publiziert))].join('\n')}
</urlset>
`;
}
function llmsText(offene, artikel, { reihe, jahr }) {
  const l = (name, pfad, text) => `- [${name}](${BASIS}${pfad})${text ? `: ${text}` : ''}`;
  return `# ScaleZ

> ScaleZ ist eine Personalvermittlung (Headhunter) aus Zürich für Festanstellungen in vier Fachbereichen: Bauwesen, Gebäudetechnik, Industrie & Technik und Finanzwesen. Tätig in der ganzen Deutschschweiz, persönlich geführt von Max Schönpflug (Managing Partner) und Kevin Kigle (Managing Director). Für Fachkräfte ist die Vermittlung kostenlos und diskret.

ScaleZ GmbH, Frankentalerstrasse 54, 8049 Zürich, Schweiz. Telefon +41 79 704 60 00, E-Mail info@scale-z.ch.
Arbeitsweise: ein fester Ansprechpartner vom ersten Gespräch bis zum Vertrag, wenige geprüfte Profile statt Massenversand, Profile nur mit Zustimmung der Fachkraft.
Lohnplus beim Wechsel über ScaleZ (Durchschnitt, Angaben von ScaleZ): Bauwesen 12 %, Gebäudetechnik 11 %, Finanzwesen 14 %, Industrie & Technik 9 % mehr Lohn als in der bisherigen Stelle.

## Für Fachkräfte
${l('Offene Stellen', '/jobs/', `${anzahl(offene.length, 'offene Festanstellung', 'offene Festanstellungen')} mit Lohnangabe`)}
${l('Jobwechsel mit ScaleZ', '/fachkraefte/', 'so begleitet ScaleZ Fachkräfte beim Jobwechsel')}
${l('Ablauf in 5 Schritten', '/fachkraefte/ablauf/')}
${l('Lebenslauf senden', '/fachkraefte/bewerben/')}
${l('FAQ für Fachkräfte', '/fachkraefte/faq/', 'Kosten, Diskretion, Lohn, Kündigung')}
${l('Ratgeber', '/fachkraefte/ratgeber/', 'Lohn, Bewerbung, Kündigung in der Schweiz')}

## Steuerrechner Schweiz ${jahr}
${l('Steuerrechner', '/fachkraefte/steuerrechner/', 'Nettolohn nach AHV, ALV, Pensionskasse und Steuern für alle 26 Kantone, mit den offiziellen Quellensteuertarifen der ESTV')}
${reihe.map((k) => l(`Steuern Kanton ${k.name}`, `/fachkraefte/steuerrechner/${k.slug}/`, `Platz ${k.rang} von 26, bei CHF 100'000 Bruttolohn (ledig) rund CHF ${zahl(k.steuer)} Steuern und CHF ${zahl(k.netto)} netto pro Jahr`)).join('\n')}

## Fachbereiche
${l('Jobs Bauwesen', '/fachkraefte/fachbereiche/bauwesen/', 'Bauleitung, Polier, Tiefbau, Architektur')}
${l('Jobs Gebäudetechnik', '/fachkraefte/fachbereiche/gebaeudetechnik/', 'Elektro, HLKS, Gebäudeautomation')}
${l('Jobs Industrie & Technik', '/fachkraefte/fachbereiche/industrie-technik/', 'Automation, SPS, Maschinenbau')}
${l('Jobs Finanzwesen', '/fachkraefte/fachbereiche/finance/', 'Buchhaltung, Treuhand, Controlling')}

## Regionen
${l('Regionen', '/regionen/', 'Personalvermittlung in der ganzen Deutschschweiz')}
${REGIONEN.map((r) => l(`Headhunter ${r.name}`, `/regionen/${r.slug}/`, `Personalvermittlung in ${r.orte}`)).join('\n')}

## Für Unternehmen
${l('Fachkräfte finden', '/unternehmen/', 'Headhunting für Festanstellungen')}
${l('Leistungen', '/unternehmen/leistungen/')}
${l('Ablauf Suchmandat', '/unternehmen/ablauf/')}
${l('Warum ScaleZ', '/unternehmen/warum-wir/')}
${l('FAQ für Unternehmen', '/unternehmen/faq/', 'Kosten, Garantie, Diskretion, Dauer')}

## Über ScaleZ
${l('Über uns', '/ueber-uns/', 'Geschichte, Team, Arbeitsweise, Mission und Vision')}
${l('Bewertungen', '/fachkraefte/bewertungen/')}
${l('Kontakt', '/kontakt/')}

## Blog
${artikel.slice(0, 12).map((a) => l(a.titel, `/blog/${a.slug}/`, a.auszug)).join('\n')}
`;
}

/* ---------- Alles erzeugen: Map Pfad -> Inhalt ---------- */
export function erzeuge({ stichtag, auchAbgelaufene }) {
  let stellenAlle = ladeOrdner('content/jobs');
  const artikel = ladeOrdner('content/blog'), kategorien = JSON.parse(lies('content/kategorien.json'));
  const fehler = [...stellenAlle.flatMap((j) => pruefeStelle(j).map((f) => `Stelle ${j.slug}: ${f}`)), ...artikel.flatMap((a) => pruefeArtikel(a, kategorien).map((f) => `Artikel ${a.slug}: ${f}`))];
  if (fehler.length) throw new Error(`Der Build stoppt, weil Angaben fehlen:\n- ${fehler.join('\n- ')}`);
  const katName = (slug) => kategorien.find((k) => k.slug === slug).name;
  /* automatisch verlängerte Stellen mit neuem Datum, danach wie gewohnt sortieren (neuste zuerst), damit sie wieder oben stehen */
  stellenAlle = stellenAlle.map((j) => verlaengert(j, stichtag)).sort((a, b) => b.publiziert.localeCompare(a.publiziert) || (a.reihenfolge ?? 0) - (b.reihenfolge ?? 0) || a.slug.localeCompare(b.slug));
  const offene = stellenAlle.filter((j) => istOffen(j, stichtag)), stellen = auchAbgelaufene ? stellenAlle : offene;
  const seiten = new Map(), jobVorlage = lies('vorlagen/stelle.html'), blogVorlage = lies('vorlagen/artikel.html'), jobTeile = rahmen('jobs/index.html'), blogTeile = rahmen('blog/index.html');
  for (const j of stellen) seiten.set(`jobs/${j.slug}/index.html`, stelleSeite(j, jobVorlage, jobTeile, stichtag));
  for (const a of artikel) seiten.set(`blog/${a.slug}/index.html`, artikelSeite(a, artikel, blogVorlage, blogTeile, katName, offene));
  seiten.set('jobs/index.html', stellenUebersicht(lies('jobs/index.html'), stellen));
  seiten.set('blog/index.html', blogUebersicht(lies('blog/index.html'), artikel, katName));
  seiten.set('fachkraefte/index.html', neueStellen(lies('fachkraefte/index.html'), offene));
  const steuer = steuerUebersicht(stichtag), kantonVorlage = lies('vorlagen/steuer-kanton.html'), kantonTeile = rahmen('fachkraefte/steuerrechner/index.html');
  for (const k of KANTONE) seiten.set(`fachkraefte/steuerrechner/${k.slug}/index.html`, kantonSeite(k, steuer, offene, kantonVorlage, kantonTeile));
  seiten.set('fachkraefte/steuerrechner/index.html', kantonsliste(lies('fachkraefte/steuerrechner/index.html'), steuer));
  const regionVorlage = lies('vorlagen/region.html'), regionTeile = rahmenFuer(2);
  for (const r of REGIONEN) seiten.set(`regionen/${r.slug}/index.html`, regionSeite(r, steuer, offene, regionVorlage, regionTeile));
  seiten.set('regionen/index.html', regionenUebersicht(offene, lies('vorlagen/regionen.html'), rahmenFuer(1)));
  /* Ablauf-Seiten: Abschnitt «Wo wir Fachkräfte vermitteln» mit den Regionen und der Zahl offener Stellen */
  const woZeilen = `          <ul class="wo2-liste">\n${REGIONEN.map((r) => { const n = offene.filter((j) => r.kantone.includes(j.kanton)).length;
    return `            <li><a class="wo2-region" href="../../regionen/${r.slug}/"><span class="wo2-region__name">${r.name}</span><span class="wo2-region__info">${n ? anzahl(n, 'offene Stelle', 'offene Stellen') : 'Stellen in der Nähe'}</span><span class="wo2-region__pfeil" aria-hidden="true">→</span></a></li>`; }).join('\n')}\n          </ul>`;
  for (const s of ['fachkraefte/ablauf/index.html', 'unternehmen/ablauf/index.html']) seiten.set(s, zwischen(lies(s), 'WO-REGIONEN', woZeilen));
  seiten.set('sitemap.xml', sitemap(statischeSeiten(), offene, artikel));
  seiten.set('llms.txt', llmsText(offene, artikel, steuer));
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

/* IndexNow (lib/indexnow.mjs): Fingerabdrücke aller Sitemap-Seiten und die Liste der Änderungen seit dem letzten Livestand.
   Nur auf Netlify in der Produktion (CONTEXT=production) wird der Livestand abgeholt, sonst bleibt die Liste leer. */
async function indexnowDateien(dist) {
  const seiten = {};
  for (const p of sitemapPfade(readFileSync(join(dist, 'sitemap.xml'), 'utf8'), BASIS)) {
    const datei = join(dist, p, 'index.html');
    if (existsSync(datei)) seiten[p] = fingerabdruck(readFileSync(datei, 'utf8'));
  }
  const erstellt = new Date().toISOString();
  writeFileSync(join(dist, 'indexnow.json'), JSON.stringify({ erstellt, seiten }));
  let pfade = [], hinweis = 'kein Produktions-Build, nichts zu melden';
  if (process.env.CONTEXT === 'production') {
    try {
      const r = await fetch(`${BASIS}/indexnow.json`, { signal: AbortSignal.timeout(10000), headers: { 'Cache-Control': 'no-cache' } });
      if (r.status === 404) { pfade = geaendert(null, seiten); hinweis = 'erster Stand, alle Seiten'; }
      else if (r.ok) { pfade = geaendert((await r.json()).seiten, seiten); hinweis = 'geändert seit dem letzten Livestand'; }
      else hinweis = `Livestand nicht lesbar (${r.status}), nichts gemeldet`;
    } catch (f) { hinweis = `Livestand nicht erreichbar (${f.message}), nichts gemeldet`; }
  }
  writeFileSync(join(dist, 'indexnow-melden.json'), JSON.stringify({ erstellt, hinweis, pfade }));
  return `IndexNow: ${pfade.length} Seiten zum Melden (${hinweis}).`;
}

async function los() {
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
  const indexnow = await indexnowDateien(dist);
  console.log(`dist/ fertig (Stichtag ${stichtag}): ${stellen.length} Stellen, ${artikel.length} Artikel.`);
  if (abgelaufen.length) console.log(`Abgelaufen, nicht auf der Website: ${abgelaufen.map((j) => j.slug).join(', ')}`);
  if (lose.length) console.log(`Hinweis, Links führen jetzt auf die Übersicht:\n- ${lose.join('\n- ')}`);
  console.log(indexnow);
}
if (process.argv[1] && fileURLToPath(import.meta.url).toLowerCase() === process.argv[1].replace(/\//g, sep).toLowerCase()) los().catch((f) => { console.error(f.message); process.exitCode = 1; });
