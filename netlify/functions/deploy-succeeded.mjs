/* Netlify ruft diese Funktion nach jedem erfolgreichen Deploy auf (Name «deploy-succeeded» = Ereignis, kein öffentlicher Link).
   Sie meldet die geänderten Seiten an IndexNow (Erklärung in lib/indexnow.mjs). Sie tut nichts,
   - bei Vorschauen und Branch-Deploys (nur Produktion),
   - solange die Website nicht unter www.scale-z.ch läuft,
   - solange die Website noch «noindex» sendet (Vorschauphase, siehe _headers). */
import { BASIS } from '../../lib/job-schema.mjs';
import { melden } from '../../lib/indexnow.mjs';

export const handler = async (event) => {
  const deploy = JSON.parse(event.body || '{}').payload || {};
  const log = (t) => { console.log(`IndexNow: ${t}`); return { statusCode: 200, body: t }; };
  if (deploy.context && deploy.context !== 'production') return log(`übersprungen, kein Produktions-Deploy (${deploy.context}).`);
  if ((process.env.URL || '').replace(/\/$/, '') !== BASIS) return log(`übersprungen, Website läuft noch nicht unter ${BASIS} (URL=${process.env.URL}).`);
  const start = await fetch(`${BASIS}/`, { method: 'HEAD' });
  if (/noindex/i.test(start.headers.get('x-robots-tag') || '')) return log('übersprungen, die Website sendet noch «noindex» (_headers).');
  const r = await fetch(`${BASIS}/indexnow-melden.json`, { cache: 'no-store' });
  if (!r.ok) return log(`indexnow-melden.json nicht gefunden (${r.status}).`);
  const { pfade = [] } = await r.json();
  if (!pfade.length) return log('keine geänderten Seiten.');
  const status = await melden(BASIS, pfade);
  return log(`${pfade.length} Seiten gemeldet, Antwort ${status.join(', ')} (200/202 = angenommen).`);
};
