/* Scroll-Animationen der Modulbibliothek-2 (Progressive Enhancement, 08.12.2026).
   Ohne JavaScript, ohne IntersectionObserver oder bei «weniger Bewegung» bleibt alles sofort sichtbar.
   Markup: Elemente mit data-mb2-anim="up|left|right|scale|clip|clip-left|tilt|flip|check".
   Geschwister mit data-mb2-anim erscheinen nacheinander (--mb2-order). Nach dem Einblenden
   wird das Attribut entfernt, damit die normalen Hover-Übergänge wieder gelten. */
const SCROLL_ANIMATION_CLEANUP_MS = 1600;
const SCROLL_ANIMATION_STAGGER_MS = 90;

function setAnimationOrder(elements) {
  elements.forEach((element) => {
    const siblings = Array.from(element.parentElement.children).filter((child) => child.hasAttribute('data-mb2-anim'));
    element.style.setProperty('--mb2-order', String(Math.min(siblings.indexOf(element), 8)));
  });
}

function finishAnimation(element) {
  const order = Number(element.style.getPropertyValue('--mb2-order')) || 0;
  window.setTimeout(() => {
    element.removeAttribute('data-mb2-anim');
    element.classList.remove('is-visible');
    element.style.removeProperty('--mb2-order');
  }, SCROLL_ANIMATION_CLEANUP_MS + order * SCROLL_ANIMATION_STAGGER_MS);
}

function animateModulesOnScroll() {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReducedMotion || !('IntersectionObserver' in window)) return;

  const elements = Array.from(document.querySelectorAll('[data-mb2-anim]'));
  if (!elements.length) return;

  setAnimationOrder(elements);
  document.documentElement.classList.add('mb2-motion');

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
      finishAnimation(entry.target);
    });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0 });

  elements.forEach((element) => observer.observe(element));
}

document.addEventListener('DOMContentLoaded', animateModulesOnScroll);
