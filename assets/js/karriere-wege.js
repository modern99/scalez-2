/* Fachkräfte › Fachbereiche › Karriere (17.12.2026): Die drei Karrierewege lassen sich oben umschalten.
   Progressive Enhancement: Ohne JavaScript bleiben die Schalter verborgen und alle Wege stehen untereinander.
   Tastatur: Pfeil links/rechts, Pos1, Ende wechseln den Weg (Muster «Tabs» der WAI-ARIA Authoring Practices). */
function karriereWege() {
  document.querySelectorAll('[data-kr4]').forEach((box) => {
    const tabs = [...box.querySelectorAll('[role="tab"]')];
    const wege = tabs.map((t) => document.getElementById(t.getAttribute('aria-controls')));
    if (!tabs.length || wege.some((w) => !w)) return;
    const zeige = (index, fokus) => {
      tabs.forEach((t, i) => {
        const aktiv = i === index;
        t.setAttribute('aria-selected', aktiv ? 'true' : 'false');
        t.tabIndex = aktiv ? 0 : -1;
        wege[i].hidden = !aktiv;
      });
      if (fokus) tabs[index].focus();
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => zeige(i, false));
      t.addEventListener('keydown', (e) => {
        const ziel = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
        if (ziel === undefined) return;
        e.preventDefault();
        zeige((ziel + tabs.length) % tabs.length, true);
      });
    });
    box.classList.add('kr4--js');
    zeige(0, false);
  });
}
document.addEventListener('DOMContentLoaded', karriereWege);
