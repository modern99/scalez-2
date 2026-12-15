/* FAQ im Foldable-Gerät (Unternehmen > Finanzwesen, B2 10B mit .fb-duo): Die Bildschirme haben einen festen Wert als Höhe, nämlich die Höhe,
   die entsteht, wenn «Kennt ScaleZ die Löhne in meinem Fachbereich?» offen ist (Frage mit data-fb-duo-ref, sonst die höchste Ansicht).
   So ändert sich die Grösse des Geräts beim Auf- und Zuklappen nicht. Ist eine andere Antwort länger, scrollt sie im Bildschirm (.fb-duo__log).
   Ohne JavaScript bleibt es ein normaler Chat, dessen Höhe mit der offenen Antwort wächst. */
(function () {
  const device = document.querySelector('.fb-duo');
  if (!device) return;
  const screens = Array.from(device.querySelectorAll('.fb-duo__screen'));
  const items = Array.from(device.querySelectorAll('details'));
  if (!screens.length || !items.length) return;
  const reference = device.querySelector('details[data-fb-duo-ref]');

  function screenHeight() {
    return Math.max.apply(null, screens.map((screen) => screen.offsetHeight));
  }

  function measure() {
    const openBefore = items.filter((item) => item.open);
    screens.forEach((screen) => { screen.style.height = ''; });
    let fixed = 0;
    if (reference) {
      items.forEach((other) => { other.open = other === reference; });
      fixed = screenHeight();
    } else {
      items.forEach((item) => {
        items.forEach((other) => { other.open = other === item; });
        fixed = Math.max(fixed, screenHeight());
      });
    }
    items.forEach((item) => { item.open = openBefore.includes(item); });
    if (fixed > 0) screens.forEach((screen) => { screen.style.height = fixed + 'px'; });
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
