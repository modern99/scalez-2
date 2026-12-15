// Pfeile zum Blättern durch die Google-Bewertungen. Ohne JavaScript bleibt die Reihe seitlich scrollbar.
(function () {
  const track = document.getElementById("bewertungen-liste");
  const controls = document.querySelector(".review-controls");
  if (!track || !controls) return;

  const buttons = controls.querySelectorAll("[data-richtung]");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  // Blättert um eine sichtbare Seite weiter oder zurück
  function scrollReviews(direction) {
    track.scrollBy({ left: direction * track.clientWidth, behavior: reducedMotion.matches ? "auto" : "smooth" });
  }

  // Sperrt den Pfeil, wenn das Ende erreicht ist
  function updateArrows() {
    buttons[0].disabled = track.scrollLeft <= 1;
    buttons[1].disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 1;
  }

  buttons.forEach(function (button) {
    button.addEventListener("click", function () {
      scrollReviews(Number(button.dataset.richtung));
    });
  });
  track.addEventListener("scroll", updateArrows, { passive: true });
  window.addEventListener("resize", updateArrows);
  controls.hidden = false;
  updateArrows();
})();
