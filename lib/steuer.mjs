/* steuer.mjs: Rechenkern des Steuerrechners für den Build (17.12.2026).
   Rechnet genau wie assets/js/steuerrechner.js im Browser: Sozialabzüge aus sozial.json, Steuern aus dem Quellensteuertarif
   des Kantons (assets/data/steuerrechner/<jahr>/<kanton>.json). Wird für die Kantonsseiten /fachkraefte/steuerrechner/<kanton>/ gebraucht.
   Wer hier etwas ändert, ändert es auch in steuerrechner.js (und umgekehrt), sonst zeigen Seite und Rechner andere Zahlen. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export const KANTONE = [
  ['ZH', 'Zürich', 'zuerich'], ['BE', 'Bern', 'bern'], ['LU', 'Luzern', 'luzern'], ['UR', 'Uri', 'uri'], ['SZ', 'Schwyz', 'schwyz'],
  ['OW', 'Obwalden', 'obwalden'], ['NW', 'Nidwalden', 'nidwalden'], ['GL', 'Glarus', 'glarus'], ['ZG', 'Zug', 'zug'], ['FR', 'Freiburg', 'freiburg'],
  ['SO', 'Solothurn', 'solothurn'], ['BS', 'Basel-Stadt', 'basel-stadt'], ['BL', 'Basel-Landschaft', 'basel-landschaft'], ['SH', 'Schaffhausen', 'schaffhausen'],
  ['AR', 'Appenzell Ausserrhoden', 'appenzell-ausserrhoden'], ['AI', 'Appenzell Innerrhoden', 'appenzell-innerrhoden'], ['SG', 'St. Gallen', 'st-gallen'],
  ['GR', 'Graubünden', 'graubuenden'], ['AG', 'Aargau', 'aargau'], ['TG', 'Thurgau', 'thurgau'], ['TI', 'Tessin', 'tessin'], ['VD', 'Waadt', 'waadt'],
  ['VS', 'Wallis', 'wallis'], ['NE', 'Neuenburg', 'neuenburg'], ['GE', 'Genf', 'genf'], ['JU', 'Jura', 'jura']
].map(([code, name, slug]) => ({ code, name, slug }));

/* Angrenzende Kantone (höchstens sechs, die wichtigsten zuerst) für den Vergleich auf jeder Kantonsseite */
export const NACHBARN = {
  ZH: ['AG', 'ZG', 'SZ', 'SG', 'TG', 'SH'], BE: ['SO', 'AG', 'LU', 'FR', 'NE', 'JU'], LU: ['AG', 'ZG', 'SZ', 'NW', 'OW', 'BE'],
  UR: ['SZ', 'NW', 'OW', 'GL', 'GR', 'TI'], SZ: ['ZH', 'ZG', 'LU', 'UR', 'GL', 'SG'], OW: ['LU', 'NW', 'BE', 'UR'], NW: ['LU', 'OW', 'UR', 'SZ'],
  GL: ['SZ', 'SG', 'GR', 'UR'], ZG: ['ZH', 'SZ', 'LU', 'AG'], FR: ['BE', 'VD', 'NE'], SO: ['BE', 'AG', 'BL', 'JU'], BS: ['BL', 'AG', 'SO'],
  BL: ['BS', 'SO', 'AG', 'JU'], SH: ['ZH', 'TG'], AR: ['SG', 'AI'], AI: ['AR', 'SG'], SG: ['ZH', 'TG', 'AR', 'AI', 'GL', 'GR'],
  GR: ['SG', 'GL', 'UR', 'TI'], AG: ['ZH', 'ZG', 'LU', 'SO', 'BL', 'BE'], TG: ['ZH', 'SG', 'SH'], TI: ['GR', 'UR', 'VS'],
  VD: ['GE', 'FR', 'NE', 'VS', 'BE'], VS: ['VD', 'BE', 'UR', 'TI'], NE: ['VD', 'FR', 'BE', 'JU'], GE: ['VD'], JU: ['BE', 'SO', 'BL', 'NE']
};

const ALTER_GUTSCHRIFT = { '18-24': 0, '25-34': 0.07, '35-44': 0.1, '45-54': 0.15, '55-64': 0.18, '65+': 0 };

/* Lädt Sozialabzüge und Tarife für ein Jahr: je Kanton das jüngste Jahr bis und mit «jahr», wie im Rechner */
export function steuerDaten(wurzel, jahr) {
  const ordner = join(wurzel, 'assets/data/steuerrechner');
  const lies = (p) => JSON.parse(readFileSync(join(ordner, p), 'utf8'));
  const letztes = (jahre) => {
    const da = jahre.map(Number).filter((j) => j <= jahr);
    if (!da.length) throw new Error(`Steuerdaten: keine Daten bis ${jahr}`);
    return Math.max(...da);
  };
  const sozialAlle = lies('sozial.json'), stand = lies('stand.json').tarife;
  const sozialJahr = letztes(Object.keys(sozialAlle));
  const tarife = {}, tarifJahr = {};
  for (const k of KANTONE) {
    const j = letztes(Object.keys(stand).filter((x) => k.code in stand[x]));
    tarife[k.code] = lies(`${j}/${k.code.toLowerCase()}.json`).tariffs;
    tarifJahr[k.code] = j;
  }
  return { sozial: sozialAlle[sozialJahr], sozialJahr, tarife, tarifJahr };
}

function sozialabzuege(S, brutto, alter) {
  const lohn = Math.max(brutto, 0), rente = alter === '65+', versichert = Math.min(lohn, S.versichertMax);
  const b = S.bvg, koordiniert = lohn < b.eintritt ? 0 : Math.max(Math.min(lohn, b.obergrenze) - b.koordination, b.minKoordiniert);
  const ahv = (rente ? Math.max(lohn - S.ahvFreibetragRente, 0) : lohn) * S.ahvIvEo;
  const alv = rente ? 0 : versichert * S.alv, nbu = versichert * S.nbu;
  const g = ALTER_GUTSCHRIFT[alter] || 0, bvg = (g > 0 ? koordiniert : 0) * g * b.anteil;
  return { ahv, alv, nbu, bvg, total: ahv + alv + nbu + bvg };
}
function entpacke(t) {
  const ab = [], rate = [];
  let o = 0, u = 0;
  for (let i = 0; i < t.a.length; i++) { o += t.a[i]; u += t.s[i]; ab.push(o); rate.push(u); }
  const min = Array.isArray(t.m) ? t.m : ab.map(() => (typeof t.m === 'number' ? t.m : 0));
  return { ab, rate, min };
}
function steuerJahr(t, brutto) {
  if (!(brutto > 0)) return 0;
  const monat = brutto / 12, r = Math.floor(monat);
  let i = 0, s = t.ab.length - 1;
  while (i < s) { const o = (i + s + 1) >> 1; if (t.ab[o] <= r) i = o; else s = o - 1; }
  return Math.max(monat * t.rate[i] / 1e4, t.min[i] / 100) * 12;
}

/* Netto für einen Kanton. tarif z.B. 'A0' (ledig, keine Kinder), 'B2' (verheiratet, Alleinverdiener, 2 Kinder); ohne Kirchensteuer */
export function rechne(daten, kanton, brutto, { tarif = 'A0', alter = '35-44', kirche = false } = {}) {
  const alle = daten.tarife[kanton], wunsch = tarif + (kirche ? 'Y' : 'N'), ersatz = tarif + (kirche ? 'N' : 'Y');
  const roh = alle[wunsch] || alle[ersatz];
  if (!roh) throw new Error(`Steuerdaten: Tarif ${tarif} fehlt für ${kanton}`);
  const sozial = sozialabzuege(daten.sozial, brutto, alter), steuer = steuerJahr(entpacke(roh), brutto);
  return { brutto, sozial: sozial.total, steuer, netto: brutto - sozial.total - steuer };
}
