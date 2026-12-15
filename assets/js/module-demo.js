/* Modul-Bibliothek (intern): Hintergrund einer Variante per Knopf wechseln.
   Progressive Enhancement: ohne JavaScript bleiben die Knöpfe versteckt. */
const SECTION_BACKGROUNDS = ['dark', 'paper', 'white', 'highlight', 'mud', 'light-orange', 'slate'];

function setSectionBackground(section, background) {
  SECTION_BACKGROUNDS.forEach((name) => section.classList.remove('page-section--' + name));
  section.classList.add('page-section--' + background);
}

function initModuleDemoSwitches() {
  document.querySelectorAll('[data-module-demo]').forEach((section) => {
    const group = section.querySelector('.module-demo__switch');
    if (!group) return;
    const current = SECTION_BACKGROUNDS.find((name) => section.classList.contains('page-section--' + name));
    group.hidden = false;
    group.querySelectorAll('button').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.bg === current));
      button.addEventListener('click', () => {
        setSectionBackground(section, button.dataset.bg);
        group.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
      });
    });
  });
}

document.addEventListener('DOMContentLoaded', initModuleDemoSwitches);
