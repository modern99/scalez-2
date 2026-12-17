/* Unternehmen › Ablauf und Warum wir (17.12.2026): Die Navigation links markiert den Schritt, der gerade gelesen wird
   (der letzte Schritt, dessen Anfang die Lesemarke erreicht hat: Bildschirmmitte, oder der Wert aus data-lesemarke an .ab4-nav, z.B. 0.4 bei kurzen Karten; unter dem Ablauf folgt weiterer Inhalt,
   darum erreicht auch Schritt 9 die Mitte).
   Progressive Enhancement: Ohne JavaScript bleibt die Navigation eine normale Liste mit Sprunglinks. */
function ablaufNavi() {
  const links = [...document.querySelectorAll('.ab4-nav a[href^="#"]')];
  const karten = links.map((a) => document.querySelector(a.getAttribute('href')));
  if (!links.length || karten.some((k) => !k)) return;
  const marke = parseFloat(document.querySelector('.ab4-nav').dataset.lesemarke) || 0.5;
  let geplant = false;
  const markiere = () => {
    geplant = false;
    const mitte = window.innerHeight * marke;
    let aktiv = -1;
    karten.forEach((k, i) => { if (k.getBoundingClientRect().top < mitte) aktiv = i; });
    const letzte = karten[karten.length - 1].getBoundingClientRect();
    if (karten[0].getBoundingClientRect().top > window.innerHeight || letzte.bottom < 0) aktiv = -1;
    links.forEach((a, i) => (i === aktiv ? a.setAttribute('aria-current', 'step') : a.removeAttribute('aria-current')));
  };
  const plane = () => { if (!geplant) { geplant = true; requestAnimationFrame(markiere); } };
  window.addEventListener('scroll', plane, { passive: true });
  window.addEventListener('resize', plane);
  markiere();
}
document.addEventListener('DOMContentLoaded', ablaufNavi);
