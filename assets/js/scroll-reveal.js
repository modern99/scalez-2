/* Einblenden beim Scrollen (Progressive Enhancement).
   Ohne JavaScript, ohne IntersectionObserver oder bei «weniger Bewegung» bleibt alles sofort sichtbar.
   Markup: Elternelement mit data-reveal, seine Kinder blenden nacheinander ein. */
/* Zentraler Schalter: CSS-Variable --animationen-aktiv in styles.css (:root). false = keine Animation. */
function animationsEnabled() {
  return getComputedStyle(document.documentElement).getPropertyValue('--animationen-aktiv').trim() === 'true';
}

function revealOnScroll() {
  if (!animationsEnabled()) return;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReducedMotion || !('IntersectionObserver' in window)) return;

  const items = document.querySelectorAll('[data-reveal] > *');
  if (!items.length) return;
  document.documentElement.classList.add('js-reveal');

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-revealed');
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.2 });

  items.forEach((item, index) => {
    item.style.transitionDelay = (index % 6) * 80 + 'ms';
    observer.observe(item);
  });

  // Was beim Laden schon sichtbar ist, sofort einblenden (falls der Observer verzögert meldet)
  requestAnimationFrame(() => {
    items.forEach((item) => {
      if (item.getBoundingClientRect().top < window.innerHeight) item.classList.add('is-revealed');
    });
  });
}

document.addEventListener('DOMContentLoaded', revealOnScroll);
