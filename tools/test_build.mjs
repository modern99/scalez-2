/* Tests für den Build: node --test tools/test_build.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, cpSync, readFileSync, writeFileSync, readdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fuelle, klartext, pruefeArtikel } from './build.mjs';
import { jobPosting, pruefeStelle, verlaengert } from '../lib/job-schema.mjs';
import { rechne, steuerDaten } from '../lib/steuer.mjs';
import { SCHLUESSEL, geaendert, melden, sitemapPfade } from '../lib/indexnow.mjs';

const WURZEL = join(dirname(fileURLToPath(import.meta.url)), '..');
const stelle = () => JSON.parse(readFileSync(join(WURZEL, 'content/jobs/projektleiter-gebaeudeautomation.json'), 'utf8'));
const artikel = () => JSON.parse(readFileSync(join(WURZEL, 'content/blog/es-hat-gematcht.json'), 'utf8'));
const kategorien = JSON.parse(readFileSync(join(WURZEL, 'content/kategorien.json'), 'utf8'));

/* kleine Kopie der Website, damit die Tests nichts im echten Ordner verändern */
function kopie() {
  const ziel = mkdtempSync(join(tmpdir(), 'scalez-build-'));
  for (const o of ['content', 'vorlagen', 'lib', 'tools', 'jobs', 'blog', 'fachkraefte', 'unternehmen', 'index.html', 'CLAUDE.md', 'assets/data/steuerrechner', 'assets/images/blog']) if (existsSync(join(WURZEL, o))) cpSync(join(WURZEL, o), join(ziel, o), { recursive: true });
  const json = (pfad, daten) => writeFileSync(join(ziel, pfad), JSON.stringify(daten));
  const baue = (...a) => execFileSync(process.execPath, [join(ziel, 'tools/build.mjs'), ...a], { encoding: 'utf8', stdio: 'pipe' });
  const lies = (pfad) => readFileSync(join(ziel, pfad), 'utf8');
  return { ziel, json, baue, lies, weg: () => rmSync(ziel, { recursive: true, force: true }) };
}
const schemaVon = (html) => JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];

test('Vorlagensprache: sicher, roh, Liste, Bedingung', () => {
  assert.equal(fuelle('{{a}}|{{{a}}}', { a: '<b>&"' }), '&lt;b&gt;&amp;&quot;|<b>&"');
  assert.equal(fuelle('<ul>\n{{#l}}\n<li>{{.}}</li>\n{{/l}}\n</ul>', { l: ['x', '$&'] }), '<ul>\n<li>x</li>\n<li>$&amp;</li>\n</ul>');
  assert.equal(fuelle('a{{#x}} b{{/x}}', { x: '' }), 'a');
  assert.equal(fuelle('{{a}}', { a: '{{b}}', b: 'nein' }), '{{b}}');
  assert.equal(fuelle('{{#l}}{{.}}{{/l}}', { l: ['{{b}}'], b: 'nein' }), '{{b}}');
  assert.throws(() => fuelle('{{fehlt}}', {}), /fehlt/);
});
test('klartext trennt Tabellenzellen', () => assert.equal(klartext('<table><tr><td>a</td><td>b &amp; c</td></tr></table>'), 'a b & c'));

/* Rechenkern der Kantonsseiten = Rechner im Browser (Werte am 17.12.2026 im Rechner abgelesen: CHF 100'000, ledig, 35-44, ohne Kirchensteuer) */
test('Steuern: Kantonsseiten rechnen wie der Rechner', () => {
  const d = steuerDaten(WURZEL, 2026);
  for (const [k, steuer, netto] of [['ZH', 8950, 80237], ['LU', 11280, 77907], ['GL', 11480, 77707]]) {
    const r = rechne(d, k, 100000);
    assert.equal(Math.round(r.steuer), steuer, k);
    assert.equal(Math.round(r.netto), netto, k);
  }
  assert.ok(rechne(d, 'ZH', 100000, { kirche: true }).steuer > rechne(d, 'ZH', 100000).steuer);
});

test('Automatisch verlängern: alle 60 Tage neu veröffentlicht, sonst unverändert', () => {
  const j = { ...stelle(), publiziert: '2026-09-01', frist: '2026-10-31', autoVerlaengern: true };
  assert.deepEqual([verlaengert(j, '2026-10-31').publiziert, verlaengert(j, '2026-10-31').frist], ['2026-09-01', '2026-10-31']);
  const v = verlaengert(j, '2026-12-17');
  assert.deepEqual([v.publiziert, v.frist, v.erstPubliziert], ['2026-10-31', '2026-12-30', '2026-09-01']);
  const w = verlaengert(j, '2027-03-15');
  assert.deepEqual([w.publiziert, w.frist], ['2027-02-28', '2027-04-29']); /* drei Runden: 31.10., 30.12., 28.2. */
  assert.equal(verlaengert({ ...j, autoVerlaengern: false }, '2026-12-17').frist, '2026-10-31');
});

test('Pflichtangaben einer Stelle', () => {
  assert.deepEqual(pruefeStelle(stelle()), []);
  for (const [feld, wert] of [['titel', ''], ['titel', 'Bauleiter Zürich'], ['titel', 'Bauleiter CHF 100'], ['branche', 'immobilien'], ['branche', 'toString'], ['ort', ''], ['kanton', 'XX'], ['teaser', ''], ['aufgaben', ['eine']], ['frist', ''], ['frist', '2027-02-31'], ['frist', '2020-01-01'], ['publiziert', ''], ['pensumVon', 120], ['lohnVon', 999999], ['slug', '../x']]) {
    assert.ok(pruefeStelle({ ...stelle(), [feld]: wert }).length, `${feld}=${wert} müsste abgelehnt werden`);
  }
});
test('Google-Schema: Lohn nur bestätigt, Direktbewerbung aus', () => {
  const s = jobPosting(stelle());
  assert.deepEqual(s.baseSalary.value, { '@type': 'QuantitativeValue', minValue: 85000, maxValue: 110000, unitText: 'YEAR' });
  assert.equal('directApply' in s, false);
  assert.equal('baseSalary' in jobPosting({ ...stelle(), lohnBestaetigt: false }), false);
  for (const k of ['title', 'description', 'datePosted', 'hiringOrganization', 'jobLocation', 'validThrough']) assert.ok(s[k], k);
});
test('Artikel: gefährliches HTML wird abgelehnt', () => {
  assert.deepEqual(pruefeArtikel(artikel(), kategorien), []);
  for (const html of ['<script>1</script>', '<p onclick="x()">a</p>', '<a href="javascript:1">a</a>', '<iframe></iframe>']) assert.ok(pruefeArtikel({ ...artikel(), html }, kategorien).length, html);
});

test('Build: Entwürfe bleiben unsichtbar, Abgelaufene verschwinden, interne Dateien fehlen', () => {
  const k = kopie();
  try {
    k.json('content/entwuerfe/jobs/geheime-stelle.json', { ...stelle(), slug: 'geheime-stelle', titel: 'GEHEIMER ENTWURF' });
    k.json('content/entwuerfe/blog/geheimer-text.json', { ...artikel(), slug: 'geheimer-text', titel: 'GEHEIMER ENTWURF' });
    k.json('content/jobs/neue-stelle.json', { ...stelle(), slug: 'neue-stelle', titel: 'Testbauer <b> & Co (m/w/d)', google: 'Eigene Beschreibung', publiziert: '2026-12-16', frist: '2026-12-20', autoVerlaengern: false });
    k.baue('--stichtag=2026-12-20');
    const dateien = readdirSync(join(k.ziel, 'dist'), { recursive: true, withFileTypes: true }).filter((d) => d.isFile()).map((d) => join(d.parentPath, d.name));
    assert.ok(dateien.filter((d) => /\.(html|json)$/.test(d)).every((d) => !readFileSync(d, 'utf8').includes('GEHEIMER ENTWURF')));
    for (const o of ['content', 'vorlagen', 'lib', 'tools', 'CLAUDE.md']) assert.equal(existsSync(join(k.ziel, 'dist', o)), false, o);
    const html = k.lies('dist/jobs/neue-stelle/index.html');
    assert.ok(html.includes('Testbauer &lt;b&gt; &amp; Co') && html.includes('<meta name="description" content="Eigene Beschreibung">'));
    assert.equal((html.match(/<h1/g) || []).length, 1);
    assert.equal(schemaVon(html).find((g) => g['@type'] === 'JobPosting').validThrough, '2026-12-20');
    assert.match(k.lies('dist/jobs/index.html'), /data-job-status[^>]*>23 Stellen</);
    k.baue('--stichtag=2026-12-21'); /* einen Tag später ist die Frist vorbei */
    assert.equal(existsSync(join(k.ziel, 'dist/jobs/neue-stelle')), false);
    assert.equal(k.lies('dist/jobs/index.html').includes('neue-stelle'), false);
    assert.match(k.lies('dist/jobs/index.html'), /data-job-status[^>]*>22 Stellen</);
  } finally { k.weg(); }
});
test('Build: Links auf gelöschte Stellen führen auf die Übersicht', () => {
  const k = kopie();
  try {
    rmSync(join(k.ziel, 'content/jobs/polier-hochbau.json'));
    assert.match(k.baue('--stichtag=2026-12-16'), /index\.html -> \/jobs\/polier-hochbau\//);
    const start = k.lies('dist/index.html');
    assert.equal(start.includes('polier-hochbau/'), false);
    assert.ok(start.includes('href="jobs/"'));
  } finally { k.weg(); }
});
test('Build: fehlende Angaben stoppen ihn mit klarer Meldung', () => {
  const k = kopie();
  try {
    k.json('content/jobs/kaputt.json', { ...stelle(), slug: 'kaputt', kanton: '' });
    assert.throws(() => k.baue(), (f) => /Stelle kaputt: Kanton fehlt/.test(f.stderr));
  } finally { k.weg(); }
});
test('Build: zweiter Lauf ändert nichts', () => {
  const k = kopie();
  try { k.baue('--hier'); assert.match(k.baue('--hier'), /^0 von/); k.baue('--vergleich'); } finally { k.weg(); }
});

test('IndexNow: nur Geändertes melden, Schlüsseldatei vorhanden', async () => {
  assert.deepEqual(geaendert(null, { '/b/': '2', '/a/': '1' }), ['/a/', '/b/']); /* erster Stand: alles */
  assert.deepEqual(geaendert({ '/a/': '1', '/b/': '2', '/weg/': '3' }, { '/a/': '1', '/b/': 'x', '/neu/': '4' }), ['/b/', '/neu/', '/weg/']);
  assert.deepEqual(sitemapPfade('<loc>https://www.scale-z.ch/</loc><loc>https://www.scale-z.ch/jobs/x/</loc><loc>https://fremd.ch/y/</loc>', 'https://www.scale-z.ch'), ['/', '/jobs/x/']);
  assert.equal(readFileSync(join(WURZEL, `${SCHLUESSEL}.txt`), 'utf8').trim(), SCHLUESSEL);
  let gesendet;
  const status = await melden('https://www.scale-z.ch', ['/', '/jobs/x/'], { abrufen: async (url, o) => { gesendet = { url, ...JSON.parse(o.body) }; return { status: 202 }; } });
  assert.deepEqual(status, [202]);
  assert.equal(gesendet.host, 'www.scale-z.ch');
  assert.deepEqual(gesendet.urlList, ['https://www.scale-z.ch/', 'https://www.scale-z.ch/jobs/x/']);
});
