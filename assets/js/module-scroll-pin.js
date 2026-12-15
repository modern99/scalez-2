/* Modulbibliothek-2: Vollbild-Module mit scrollgesteuerter Animation (08.12.2026, Wunsch Q).

   Verhalten
   - Jedes Modul (section.mb2) füllt den Bildschirm des Geräts (svh, daher ruhig auch auf dem Handy).
   - Sobald sein Anfang den oberen Bildschirmrand erreicht, bleibt es stehen (position: sticky).
   - Sobald es steht und man nur ein kleines Stück weiterscrollt (PIN_TRIGGER_SHARE), läuft die ganze
     Animation sofort zeitbasiert ab und alle Inhalte werden angezeigt (nicht mehr an den Scrollfortschritt
     gekoppelt). Scrollt man wieder zurück vor diese Schwelle, läuft sie zeitbasiert rückwärts.
   - Danach scrollt die Seite normal zum nächsten Modul weiter.
   - Ist der Inhalt höher als der Bildschirm (z. B. Tabellen auf dem Handy), wird er beim Scrollen
     im stehenden Modul nach oben geschoben (das bleibt scrollgesteuert), statt abgeschnitten zu werden.
     Die Einblend-Animation läuft dabei trotzdem komplett zeitbasiert, auch für Elemente weiter unten.

   Progressive Enhancement: Ohne JavaScript oder bei «weniger Bewegung»
   passiert nichts, alle Inhalte stehen im HTML und sind sofort sichtbar und normal scrollbar.
   Markup: Elemente mit data-mb2-anim="up|left|right|scale|clip|clip-left|tilt|flip|check" (CSS: modulbibliothek2-scroll.css).
   Dieses Skript ersetzt module-scroll-animations.js (Einmal-Einblendung) auf der Bibliothek-Seite. */

const PIN_SELECTOR = 'section.mb2:not([data-mb2-nopin])'; // data-mb2-nopin: Modul steht normal im Fluss (z. B. Hero der Fachbereichsseiten)
const PIN_INTRO_SHARE = 0.25;     // Haltestrecke bis zum Beginn des Verschiebens, als Anteil der Bildschirmhöhe
const PIN_HOLD_SHARE = 0.3;       // Halt am Schluss, bevor das Modul losgelassen wird (Animation läuft in dieser Zeit fertig)
const PIN_TRIGGER_SHARE = 0.04;   // so weit (Anteil Bildschirmhöhe) muss man im stehenden Modul scrollen, bis die Animation startet
const PIN_REVEAL_LINE = 0.9;      // Elemente unterhalb dieser Linie (Anteil Bildschirmhöhe) sind anfangs ausserhalb des Bildschirms
const PIN_DURATION_MS = 1300;     // Dauer der gesamten Animation in Millisekunden
const PIN_FIRST_SPREAD = 0.55;    // Anteil der Dauer, über den die sichtbaren Elemente nacheinander starten

const pinState = { active: false, sections: [], probe: null, frame: 0, observers: [], motionQuery: null, tweenFrame: 0, tweenLast: 0 };

function easeOutCubic(value) {
  return 1 - Math.pow(1 - value, 3);
}

function clamp01(value) {
  return Math.min(1, Math.max(0, value));
}

function offsetWithin(element, container) {
  let top = 0;
  let node = element;
  while (node && node !== container) {
    top += node.offsetTop;
    node = node.offsetParent;
  }
  return node === container ? top : null;
}

function createPinProbe() {
  const probe = document.createElement('div');
  probe.className = 'mb2-scroll-probe';
  probe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(probe);
  return probe;
}

function wrapSection(section) {
  const stage = document.createElement('div');
  stage.className = 'mb2-stage';
  const pan = document.createElement('div');
  pan.className = 'mb2-pan';
  while (section.firstChild) pan.appendChild(section.firstChild);
  stage.appendChild(pan);
  section.appendChild(stage);
  return { section, stage, pan, elements: [], total: 0, intro: 0, overflow: 0, lastScroll: null, time: 0, target: 0, seeded: false };
}

function unwrapSection(entry) {
  const { section, stage, pan } = entry;
  while (pan.firstChild) section.insertBefore(pan.firstChild, stage);
  stage.remove();
  section.classList.remove('is-done');
  section.style.removeProperty('--mb2-scroll-length');
  entry.elements.forEach(({ element }) => {
    element.style.removeProperty('--mb2-p');
    element.style.removeProperty('--mb2-order');
    element.classList.remove('is-on');
  });
}

function setAnimationOrder(elements) {
  elements.forEach((element) => {
    const siblings = Array.from(element.parentElement.children).filter((child) => child.hasAttribute('data-mb2-anim'));
    element.style.setProperty('--mb2-order', String(Math.min(siblings.indexOf(element), 8)));
  });
}

function measureSection(entry, stageHeight) {
  const { pan } = entry;
  const contentHeight = pan.offsetHeight;
  const overflow = Math.max(0, contentHeight - stageHeight);
  const panTop = Math.max(0, (stageHeight - contentHeight) / 2);
  const intro = PIN_INTRO_SHARE * stageHeight;
  const total = intro + overflow + PIN_HOLD_SHARE * stageHeight;

  const found = Array.from(entry.section.querySelectorAll('[data-mb2-anim]')).map((element) => {
    const y = offsetWithin(element, pan);
    return { element, kind: element.getAttribute('data-mb2-anim'), y, visible: y !== null && element.offsetParent !== null };
  });
  const measured = found.filter((item) => item.visible);
  const first = measured.filter((item) => panTop + item.y < PIN_REVEAL_LINE * stageHeight);
  const firstDuration = 1 - PIN_FIRST_SPREAD;

  // Zeitplan (Anteile 0 bis 1 der Gesamtdauer): sichtbare Elemente gestaffelt, späte Elemente (unterhalb des Bildschirms) gemeinsam danach
  measured.forEach((item) => {
    const rank = first.indexOf(item);
    item.start = rank >= 0 ? (first.length > 1 ? rank / (first.length - 1) : 0) * PIN_FIRST_SPREAD : PIN_FIRST_SPREAD;
    item.duration = firstDuration;
    item.last = null;
  });
  found.filter((item) => !item.visible).forEach((item) => item.element.style.setProperty('--mb2-p', '1'));

  entry.elements = measured;
  entry.total = total;
  entry.intro = intro;
  entry.overflow = overflow;
  entry.lastScroll = null;
  entry.section.style.setProperty('--mb2-scroll-length', total.toFixed(1) + 'px');
}

function measureAll() {
  const stageHeight = pinState.probe.offsetHeight;
  pinState.sections.forEach((entry) => measureSection(entry, stageHeight));
  updateAll();
}

/* Zeichnet die Elemente passend zur Zeit der Animation (0 bis 1) */
function renderSection(entry) {
  let allDone = true;
  entry.elements.forEach((item) => {
    const raw = clamp01((entry.time - item.start) / item.duration);
    if (raw < 1) allDone = false;
    if (raw === item.last) return;
    item.last = raw;
    item.element.style.setProperty('--mb2-p', easeOutCubic(raw).toFixed(4));
    if (item.kind === 'check') item.element.classList.toggle('is-on', raw >= 0.5);
  });
  entry.section.classList.toggle('is-done', allDone);
}

function runTween(now) {
  pinState.tweenFrame = 0;
  const step = pinState.tweenLast ? Math.min(100, now - pinState.tweenLast) / PIN_DURATION_MS : 0;
  pinState.tweenLast = now;
  let running = false;
  pinState.sections.forEach((entry) => {
    if (entry.time === entry.target) return;
    entry.time = entry.target > entry.time ? Math.min(entry.target, entry.time + step) : Math.max(entry.target, entry.time - step);
    renderSection(entry);
    if (entry.time !== entry.target) running = true;
  });
  if (running && pinState.active) pinState.tweenFrame = window.requestAnimationFrame(runTween);
  else pinState.tweenLast = 0;
}

function startTween() {
  if (pinState.tweenFrame) return;
  pinState.tweenLast = 0;
  pinState.tweenFrame = window.requestAnimationFrame(runTween);
}

function updateSection(entry) {
  const top = entry.section.getBoundingClientRect().top;
  const scrolled = Math.min(entry.total, Math.max(0, -top));
  const target = scrolled >= PIN_TRIGGER_SHARE * pinState.probe.offsetHeight ? 1 : 0;

  if (!entry.seeded) {
    // Erste Messung (Laden mitten auf der Seite, Anker): Zustand ohne Animation übernehmen
    entry.seeded = true;
    entry.time = target;
    entry.target = target;
    renderSection(entry);
  } else if (target !== entry.target) {
    entry.target = target;
    startTween();
  } else if (entry.lastScroll === null) {
    renderSection(entry); // nach erneuter Messung (Grössenänderung) die Elemente neu zeichnen
  }

  if (scrolled === entry.lastScroll) return;
  entry.lastScroll = scrolled;

  if (entry.overflow > 0) {
    const pan = Math.min(entry.overflow, Math.max(0, scrolled - entry.intro));
    entry.pan.style.translate = '0 ' + (-pan).toFixed(1) + 'px';
  }
}

function updateAll() {
  pinState.frame = 0;
  pinState.sections.forEach(updateSection);
}

function scheduleUpdate() {
  if (!pinState.frame) pinState.frame = window.requestAnimationFrame(updateAll);
}

function scheduleMeasure() {
  if (pinState.measureFrame) return;
  pinState.measureFrame = window.requestAnimationFrame(() => {
    pinState.measureFrame = 0;
    if (pinState.active) measureAll();
  });
}

/* Tastatur: Ein fokussiertes Element im noch nicht eingeschobenen Teil des Moduls holt das Modul auf die richtige Höhe */
function revealFocusedElement(event) {
  if (!pinState.active || !(event.target instanceof Element)) return;
  const entry = pinState.sections.find((item) => item.section.contains(event.target));
  if (!entry) return;
  const stageHeight = pinState.probe.offsetHeight;
  const rect = event.target.getBoundingClientRect();
  if (rect.top >= 0 && rect.bottom <= stageHeight) return;
  const y = offsetWithin(event.target, entry.pan);
  if (y === null) return;
  const panTop = Math.max(0, (stageHeight - entry.pan.offsetHeight) / 2);
  const wanted = entry.intro + Math.min(entry.overflow, Math.max(0, panTop + y - (stageHeight - event.target.offsetHeight) / 2));
  const sectionTop = window.scrollY + entry.section.getBoundingClientRect().top;
  window.scrollTo({ top: sectionTop + wanted, behavior: 'instant' });
}

function enableModuleScrollPin() {
  if (pinState.active) return;
  const sections = Array.from(document.querySelectorAll(PIN_SELECTOR));
  if (!sections.length) return;

  const root = document.documentElement;
  pinState.probe = createPinProbe();
  pinState.sections = sections.map(wrapSection);
  setAnimationOrder(Array.from(document.querySelectorAll(PIN_SELECTOR + ' [data-mb2-anim]')));
  root.classList.toggle('mb2-has-header', Boolean(document.querySelector('.site-header')));
  root.classList.add('mb2-scroll');
  pinState.active = true;

  measureAll();
  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', scheduleMeasure);
  window.addEventListener('orientationchange', scheduleMeasure);
  document.addEventListener('focusin', revealFocusedElement);
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(scheduleMeasure);
    pinState.sections.forEach((entry) => observer.observe(entry.pan));
    pinState.observers.push(observer);
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(scheduleMeasure);
  window.addEventListener('load', scheduleMeasure);

  // Sprung per Anker (#modul-3b) nach dem Umbau erneut ausführen
  if (location.hash.length > 1) {
    const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (target) target.scrollIntoView();
  }
}

function disableModuleScrollPin() {
  if (!pinState.active) return;
  pinState.active = false;
  window.removeEventListener('scroll', scheduleUpdate);
  if (pinState.tweenFrame) window.cancelAnimationFrame(pinState.tweenFrame);
  pinState.tweenFrame = 0;
  window.removeEventListener('resize', scheduleMeasure);
  window.removeEventListener('orientationchange', scheduleMeasure);
  document.removeEventListener('focusin', revealFocusedElement);
  pinState.observers.forEach((observer) => observer.disconnect());
  pinState.observers = [];
  document.documentElement.classList.remove('mb2-scroll', 'mb2-has-header');
  pinState.sections.forEach(unwrapSection);
  pinState.sections = [];
  if (pinState.probe) pinState.probe.remove();
  pinState.probe = null;
}

/* Zentraler Schalter: CSS-Variable --animationen-aktiv in styles.css (:root). false = Module normal, ohne Pin und Animation. */
function animationsEnabled() {
  return getComputedStyle(document.documentElement).getPropertyValue('--animationen-aktiv').trim() === 'true';
}

function initModuleScrollPin() {
  if (!animationsEnabled()) return;
  pinState.motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const apply = () => (pinState.motionQuery.matches ? disableModuleScrollPin() : enableModuleScrollPin());
  apply();
  pinState.motionQuery.addEventListener('change', apply);
}

document.addEventListener('DOMContentLoaded', initModuleScrollPin);
