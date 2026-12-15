/* Gebäudetechnik: FAQ (B2 10A) reserviert Platz für die höchste Antwort, damit sich die Höhe des Moduls beim Aufklappen nicht verändert
   (Folgeabschnitte rutschen nicht). Es ist immer nur eine Antwort offen (name="mb2-faq").
   Progressive Enhancement: ohne JavaScript greift der Grundwert aus fachbereich-gebaeudetechnik.css. */
function reserveFaqHeight() {
  const faq = document.querySelector('.fb-gt .mb2-faq');
  if (!faq) return;
  const rows = Array.from(faq.querySelectorAll('details'));
  const wasOpen = rows.map((row) => row.open);
  faq.style.minHeight = '0';
  rows.forEach((row) => { row.open = false; });
  const closedHeight = faq.getBoundingClientRect().height;
  let extra = 0;
  rows.forEach((row) => {
    row.open = true;
    extra = Math.max(extra, faq.getBoundingClientRect().height - closedHeight);
    row.open = false;
  });
  rows.forEach((row, index) => { row.open = wasOpen[index]; });
  faq.style.minHeight = Math.ceil(closedHeight + extra) + 'px';
}

function initFaqReserve() {
  reserveFaqHeight();
  let timer = 0;
  window.addEventListener('resize', () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(reserveFaqHeight, 150);
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(reserveFaqHeight);
}

document.addEventListener('DOMContentLoaded', initFaqReserve);
