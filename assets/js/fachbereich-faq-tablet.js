/* FAQ-Chat im Tablet (B2 10B, Fachbereichsseiten): Der Bildschirm bekommt die Höhe der höchsten Ansicht
   (alle Fragen, dazu die längste Antwort offen), damit sich die Tablet-Grösse beim Auf- und Zuklappen nicht ändert.
   Ohne JavaScript bleibt es ein normaler Chat, dessen Höhe mit den offenen Antworten wächst. */
(function () {
  const log = document.querySelector('.mb2-chat__log');
  if (!log) return;
  const items = Array.from(log.querySelectorAll('details'));
  if (!items.length) return;

  function measure() {
    const openBefore = items.filter((item) => item.open);
    log.style.minHeight = '';
    let tallest = 0;
    items.forEach((item) => {
      items.forEach((other) => { other.open = other === item; });
      tallest = Math.max(tallest, log.offsetHeight);
    });
    items.forEach((item) => { item.open = openBefore.includes(item); });
    if (tallest > 0) log.style.minHeight = tallest + 'px';
  }

  let frame = 0;
  function schedule() {
    if (frame) return;
    frame = window.requestAnimationFrame(() => { frame = 0; measure(); });
  }

  measure();
  window.addEventListener('resize', schedule);
  window.addEventListener('load', schedule);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);
})();
