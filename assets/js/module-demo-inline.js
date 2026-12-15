/* Modulbibliothek-2 (intern): Hintergrund eines Moduls per Knopf wechseln, Knöpfe sitzen im Modul.
   Progressive Enhancement: ohne JavaScript bleiben die Knöpfe versteckt. */
const MODULE_BACKGROUNDS = ['dark', 'paper', 'white', 'highlight', 'mud', 'light-orange', 'slate'];

function setModuleBackground(section, background) {
  MODULE_BACKGROUNDS.forEach((name) => section.classList.remove('page-section--' + name));
  section.classList.add('page-section--' + background);
}

function initInlineModuleSwitches() {
  document.querySelectorAll('[data-module-demo-inline]').forEach((section) => {
    const group = section.querySelector('.module-demo__switch');
    if (!group) return;
    const current = MODULE_BACKGROUNDS.find((name) => section.classList.contains('page-section--' + name));
    group.hidden = false;
    group.querySelectorAll('button').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.bg === current));
      button.addEventListener('click', () => {
        setModuleBackground(section, button.dataset.bg);
        group.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
      });
    });
  });
}

document.addEventListener('DOMContentLoaded', initInlineModuleSwitches);
