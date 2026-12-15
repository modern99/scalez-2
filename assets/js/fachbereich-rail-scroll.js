/* Berufe-Schiene (B2 3A) auf den Fachbereichsseiten: Beim Runterscrollen läuft die Schiene seitlich nach rechts.
   Die Sektion bleibt dabei stehen (position: sticky), am Ende der Schiene scrollt die Seite normal weiter.
   Die Bildlaufleiste der Schiene ist ausgeblendet.

   Progressive Enhancement: Ohne JavaScript oder bei «weniger Bewegung» bleibt die Schiene eine normale,
   seitlich wischbare Liste mit Bildlaufleiste (alle Inhalte stehen im HTML).
   Markup: section.mb2-berufe > .mb2-rail-track > .mb2-rail-sticky > ul.mb2-rail */
(function () {
  const section = document.querySelector('.mb2-berufe');
  if (!section) return;
  const track = section.querySelector('.mb2-rail-track');
  const sticky = section.querySelector('.mb2-rail-sticky');
  const rail = section.querySelector('.mb2-rail');
  if (!track || !sticky || !rail) return;

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const originalLabel = rail.getAttribute('aria-label');
  let active = false;
  let travel = 0;
  let frame = 0;

  function headerHeight() {
    const header = document.querySelector('.site-header');
    return header ? header.offsetHeight : 0;
  }

  function update() {
    frame = 0;
    if (!active || travel <= 0) return;
    const stickyTop = parseFloat(sticky.style.top) || 0;
    const progress = Math.min(1, Math.max(0, (stickyTop - track.getBoundingClientRect().top) / travel));
    rail.scrollLeft = progress * travel;
  }

  function schedule() {
    if (!frame) frame = window.requestAnimationFrame(update);
  }

  function measure() {
    section.classList.add('is-rail-scroll');
    track.style.height = '';
    rail.scrollLeft = 0;
    travel = rail.scrollWidth - rail.clientWidth;
    if (travel < 8) {
      // Alles passt nebeneinander: nichts zu verschieben
      section.classList.remove('is-rail-scroll');
      sticky.style.top = '';
      return;
    }
    const stickyHeight = sticky.offsetHeight;
    const top = Math.min(headerHeight() + 8, window.innerHeight - stickyHeight);
    sticky.style.top = top.toFixed(1) + 'px';
    track.style.height = (stickyHeight + travel).toFixed(1) + 'px';
    update();
  }

  function enable() {
    if (active) return;
    active = true;
    rail.removeAttribute('tabindex');
    rail.setAttribute('aria-label', 'Berufe');
    measure();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', measure);
    window.addEventListener('load', measure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => active && measure());
  }

  function disable() {
    if (!active) return;
    active = false;
    window.removeEventListener('scroll', schedule);
    window.removeEventListener('resize', measure);
    window.removeEventListener('load', measure);
    section.classList.remove('is-rail-scroll');
    track.style.height = '';
    sticky.style.top = '';
    rail.scrollLeft = 0;
    rail.setAttribute('tabindex', '0');
    if (originalLabel) rail.setAttribute('aria-label', originalLabel);
  }

  function apply() {
    if (motionQuery.matches) disable();
    else enable();
  }

  apply();
  motionQuery.addEventListener('change', apply);
})();
