/* IndexNow (17.12.2026): meldet Bing, Yandex, Seznam, Naver und Yep sofort, welche Seiten neu, geändert oder entfernt sind.
   Bing gibt die Meldung an ChatGPT-Suche und Copilot weiter. Google nimmt nicht teil, dafür gibt es die Sitemap.

   Ablauf:
   1. Der Build (nur auf Netlify in der Produktion, CONTEXT=production) schreibt dist/indexnow.json: für jede Seite der Sitemap
      einen Fingerabdruck des Inhalts. Er holt dieselbe Datei von der Live-Website (= letzter Stand) und schreibt die Unterschiede
      nach dist/indexnow-melden.json.
   2. Nach erfolgreichem Deploy ruft Netlify netlify/functions/deploy-succeeded.mjs auf. Die Funktion liest indexnow-melden.json
      von der Live-Website und schickt die Liste an api.indexnow.org.
   Der Schlüssel liegt als <schlüssel>.txt im Hauptordner (so prüfen die Suchmaschinen, dass die Meldung von uns kommt). */
import { createHash } from 'node:crypto';

export const SCHLUESSEL = 'f08d75c11f392f1adf55d937645d640f';
export const ENDPUNKT = 'https://api.indexnow.org/indexnow';

/* Pfade aus der Sitemap, z.B. "/jobs/polier-hochbau/" */
export function sitemapPfade(xml, basis) {
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).filter((u) => u.startsWith(basis)).map((u) => u.slice(basis.length));
}

export const fingerabdruck = (text) => createHash('sha256').update(text).digest('hex').slice(0, 16);

/* Was hat sich gegenüber dem letzten Stand geändert? alt = null heisst: es gibt keinen (erster Livegang), dann alles melden.
   Entfernte Seiten werden auch gemeldet, damit die Suchmaschine sie neu abruft und den 404 sieht. */
export function geaendert(alt, neu) {
  if (!alt) return Object.keys(neu).sort();
  const pfade = new Set([...Object.keys(alt), ...Object.keys(neu)]);
  return [...pfade].filter((p) => alt[p] !== neu[p]).sort();
}

/* Meldung an IndexNow, höchstens 10'000 Adressen pro Aufruf */
export async function melden(basis, pfade, { abrufen = fetch } = {}) {
  const host = new URL(basis).host, antworten = [];
  for (let i = 0; i < pfade.length; i += 10000) {
    const r = await abrufen(ENDPUNKT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ host, key: SCHLUESSEL, keyLocation: `${basis}/${SCHLUESSEL}.txt`, urlList: pfade.slice(i, i + 10000).map((p) => basis + p) })
    });
    antworten.push(r.status);
  }
  return antworten;
}
