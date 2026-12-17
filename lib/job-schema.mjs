/* Regeln für Stellen und Google Jobs. Eine Quelle für den Build, später auch für Server und Dashboard.
   Google-Vorgaben: https://developers.google.com/search/docs/appearance/structured-data/job-posting */

export const BASIS = 'https://www.scale-z.ch';

/* Erst auf true, wenn das Bewerbungsformular wirklich funktioniert (DECISIONS E239). Vorher wäre die Angabe falsch. */
export const DIREKTBEWERBUNG = false;

export const KANTONE = 'AG AI AR BE BL BS FR GE GL GR JU LU NE NW OW SG SH SO SZ TG TI UR VD VS ZG ZH'.split(' ');

/* Branche -> Name und Fachbereich */
export const BRANCHEN = {
  'bau-infrastruktur': { name: 'Bau & Infrastruktur', fachbereich: 'bauwesen' },
  'architektur': { name: 'Architektur', fachbereich: 'bauwesen' },
  'gebaeudetechnik-hlk': { name: 'Gebäudetechnik & HLK', fachbereich: 'gebaeudetechnik' },
  'elektro-automation': { name: 'Elektro & Automation', fachbereich: 'gebaeudetechnik' },
  'industrie-maschinenbau': { name: 'Industrie & Maschinenbau', fachbereich: 'industrie-technik' },
  'finanzwesen': { name: 'Finanzwesen', fachbereich: 'finanzwesen' }
};
export const FACHBEREICHE = {
  'bauwesen': { name: 'Bauwesen', ordner: 'bauwesen' },
  'gebaeudetechnik': { name: 'Gebäudetechnik', ordner: 'gebaeudetechnik' },
  'industrie-technik': { name: 'Industrie & Technik', ordner: 'industrie-technik' },
  'finanzwesen': { name: 'Finanzwesen', ordner: 'finance' }
};
const EINHEIT = { Jahr: 'YEAR', Monat: 'MONTH', Stunde: 'HOUR' };

export const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (z) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[z]);
export const chf = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "'");
/* heutiges Datum in der Schweiz als JJJJ-MM-TT */
export const heuteCH = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Zurich' }).format(new Date());

export const pensumText = (j) => (j.pensumVon === j.pensumBis ? `${j.pensumBis}%` : `${j.pensumVon}-${j.pensumBis}%`);
/* «CHF 85'000 - 110'000 / Jahr», ohne Zusatz */
export function lohnKurz(j) {
  if (!j.lohnVon) return j.lohnZusatz || 'Nach Vereinbarung';
  const bis = j.lohnBis && j.lohnBis !== j.lohnVon ? ` - ${chf(j.lohnBis)}` : '';
  return `CHF ${chf(j.lohnVon)}${bis} / ${j.lohnEinheit}`;
}
export const lohnLang = (j) => lohnKurz(j) + (j.lohnVon && j.lohnZusatz ? ` ${j.lohnZusatz}` : '');
export const istOffen = (j, stichtag) => j.frist >= stichtag;

/* Automatisch verlängern (17.12.2026, Wunsch Max): Ist bei einer Stelle «autoVerlaengern» an, wird sie alle 60 Tage neu veröffentlicht.
   Läuft die Frist ab, gilt der Ablauftag als neues Publikationsdatum und die Frist verschiebt sich um 60 Tage, so oft wie nötig bis zum Stichtag.
   Gerechnet wird nur beim Build, die Datei in content/jobs/ bleibt unverändert (erstPubliziert hält das ursprüngliche Datum fest).
   Damit das täglich passiert, baut .github/workflows/taeglich-bauen.yml die Website jeden Morgen neu. */
export const VERLAENGERUNG_TAGE = 60;
const plusTage = (iso, tage) => new Date(Date.parse(`${iso}T00:00:00Z`) + tage * 864e5).toISOString().slice(0, 10);
export function verlaengert(j, stichtag) {
  if (j.autoVerlaengern !== true || !j.frist || j.frist >= stichtag) return j;
  let publiziert = j.publiziert, frist = j.frist;
  while (frist < stichtag) { publiziert = frist; frist = plusTage(frist, VERLAENGERUNG_TAGE); }
  return { ...j, erstPubliziert: j.publiziert, publiziert, frist };
}

const istDatum = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d || '') && !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().startsWith(d);

/* Pflichtangaben. Leere Liste = darf veröffentlicht werden. */
export function pruefeStelle(j) {
  const f = [];
  const braucht = (gut, text) => { if (!gut) f.push(text); };
  braucht(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(j.slug || ''), 'Adresse (slug) ist ungültig');
  braucht(j.titel, 'Jobtitel fehlt');
  if (j.titel) {
    const ort = j.ort && j.titel.toLowerCase().includes(j.ort.toLowerCase());
    braucht(!ort && !/CHF|\d+\s*%|!/i.test(j.titel), 'Ort, Lohn, Pensum und Ausrufezeichen gehören nicht in den Titel');
  }
  braucht(Object.hasOwn(BRANCHEN, j.branche || ''), 'Branche fehlt oder ist unbekannt');
  braucht(j.ort, 'Arbeitsort fehlt');
  braucht(KANTONE.includes(j.kanton), 'Kanton fehlt');
  braucht(j.pensumVon > 0 && j.pensumVon <= j.pensumBis && j.pensumBis <= 100, 'Pensum stimmt nicht');
  braucht(j.teaser, 'Kurzbeschrieb fehlt');
  braucht((j.aufgaben || []).length >= 3, 'Mindestens 3 Aufgaben');
  braucht((j.anforderungen || []).length >= 3, 'Mindestens 3 Anforderungen');
  braucht(!(j.lohnVon && j.lohnBis) || j.lohnVon <= j.lohnBis, 'Lohn: «von» ist höher als «bis»');
  braucht(!j.lohnVon || Object.hasOwn(EINHEIT, j.lohnEinheit), 'Lohn: Einheit fehlt');
  braucht(istDatum(j.publiziert), 'Publikationsdatum fehlt');
  braucht(istDatum(j.frist), 'Bewerbungsfrist fehlt');
  braucht(!(istDatum(j.publiziert) && istDatum(j.frist)) || j.frist >= j.publiziert, 'Die Frist liegt vor dem Publikationsdatum');
  return f;
}

/* JobPosting, wie es Google liest. Die Beschreibung enthält dieselben Texte wie die sichtbare Seite. */
export function jobPosting(j) {
  const url = `${BASIS}/jobs/${j.slug}/`;
  const liste = (p) => `<ul>${p.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
  const beschreibung = `<p>${esc(j.teaser)}</p>`
    + `<p><strong>Aufgaben</strong></p>${liste(j.aufgaben)}`
    + `<p><strong>Anforderungen</strong></p>${liste(j.anforderungen)}`
    + (j.benefits?.length ? `<p><strong>Benefits</strong></p>${liste(j.benefits)}` : '')
    + `<p><strong>Pensum:</strong> Festanstellung, ${pensumText(j)}</p>`
    + `<p><strong>Vergütung:</strong> ${esc(lohnLang(j))}</p>`
    + `<p><strong>Stellenantritt:</strong> ${esc(j.start || 'Nach Vereinbarung')}</p>`;
  const schema = {
    '@type': 'JobPosting', '@id': `${url}#job`, title: j.titel, description: beschreibung, datePosted: j.publiziert,
    hiringOrganization: { '@type': 'Organization', name: 'confidential' }, /* so verlangt es Google bei anonymen Auftraggebern */
    jobLocation: { '@type': 'Place', address: { '@type': 'PostalAddress', addressLocality: j.ort, addressRegion: j.kanton, addressCountry: 'CH' } },
    identifier: { '@type': 'PropertyValue', name: 'ScaleZ GmbH', value: j.slug }
  };
  if (DIREKTBEWERBUNG) schema.directApply = true;
  schema.url = url;
  schema.validThrough = j.frist;
  schema.employmentType = [...(j.pensumBis >= 100 ? ['FULL_TIME'] : []), ...(j.pensumVon < 100 ? ['PART_TIME'] : [])];
  /* nur vom Auftraggeber bestätigte Löhne: Google erlaubt keine Schätzungen */
  if (j.lohnVon && j.lohnBestaetigt) {
    const wert = j.lohnBis && j.lohnBis !== j.lohnVon ? { minValue: j.lohnVon, maxValue: j.lohnBis } : { value: j.lohnVon };
    schema.baseSalary = { '@type': 'MonetaryAmount', currency: 'CHF', value: { '@type': 'QuantitativeValue', ...wert, unitText: EINHEIT[j.lohnEinheit] } };
  }
  return schema;
}
