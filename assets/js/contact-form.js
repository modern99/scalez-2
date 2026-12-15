/* ==========================================================================
   contact-form.js – Verhalten des Kontaktformulars (Partial am Seitenende)
   Progressive Enhancement (CLAUDE.md 4.5): Das Formular funktioniert ohne
   JavaScript als normaler POST mit Datei-Upload an /api/contact. Dieses
   Skript ergänzt nur:
   - Prüfung von Dateityp und Dateigrösse beim Auswählen
   - Senden im Hintergrund (fetch) mit Rückmeldung auf der Seite
   Fällt das Senden im Hintergrund aus, wird das Formular normal abgeschickt.
   ========================================================================== */
(function () {
  "use strict";

  var FORM_SELECTOR = "[data-contact-form]";
  var STATUS_SELECTOR = "[data-contact-status]";
  var MAX_FILE_BYTES = 10 * 1024 * 1024;            // 10 MB, gleiche Grenze wie im Backend
  var ALLOWED_EXTENSIONS = [".pdf", ".doc", ".docx"];

  var forms = Array.prototype.slice.call(document.querySelectorAll(FORM_SELECTOR));

  forms.forEach(function (form) {
    var statusElement = form.querySelector(STATUS_SELECTOR);
    var submitButton = form.querySelector("[type=submit]");
    var fileInputs = Array.prototype.slice.call(form.querySelectorAll("input[type=file]"));

    fileInputs.forEach(function (input) {
      input.addEventListener("change", function () {
        validateSelectedFile(input);
      });
    });

    form.addEventListener("submit", function (event) {
      var invalidFile = fileInputs.some(function (input) {
        return !validateSelectedFile(input);
      });
      if (invalidFile || !form.checkValidity()) {
        return; // Browser zeigt die Fehlermeldung
      }
      if (!window.fetch || !window.FormData) {
        return; // alter Browser: normaler Versand
      }
      event.preventDefault();
      sendContactForm(form, statusElement, submitButton);
    });
  });

  // Prüft Dateiendung und Grösse aller gewählten Dateien (auch bei Feldern mit «multiple»), setzt eine verständliche Fehlermeldung
  function validateSelectedFile(input) {
    var files = Array.prototype.slice.call(input.files || []);
    input.setCustomValidity("");
    files.some(function (file) {
      var name = file.name.toLowerCase();
      var hasAllowedExtension = ALLOWED_EXTENSIONS.some(function (extension) {
        return name.slice(-extension.length) === extension;
      });
      if (!hasAllowedExtension) {
        input.setCustomValidity("Bitte nur PDF- oder Word-Dateien wählen.");
        return true;
      }
      if (file.size > MAX_FILE_BYTES) {
        input.setCustomValidity("Die Datei «" + file.name + "» ist grösser als 10 MB.");
        return true;
      }
      return false;
    });
    if (input.validity.customError) {
      input.reportValidity();
      return false;
    }
    return true;
  }

  function sendContactForm(form, statusElement, submitButton) {
    setStatus(statusElement, "", "");
    submitButton.disabled = true;

    fetch(form.action, {
      method: "POST",
      body: new FormData(form),
      headers: { Accept: "application/json" }
    })
      .then(function (response) {
        if (!response.ok) {
          throw new Error("Status " + response.status);
        }
        form.reset();
        setStatus(statusElement, "success", isFachkraefte(form)
          ? "Danke, deine Nachricht ist angekommen. Wir melden uns innerhalb von 48 Stunden."
          : "Danke, Ihre Nachricht ist angekommen. Wir melden uns innerhalb von 48 Stunden.");
      })
      .catch(function () {
        setStatus(statusElement, "error", isFachkraefte(form)
          ? "Das Senden hat nicht geklappt. Bitte versuche es erneut oder schreib an info@scale-z.ch."
          : "Das Senden hat nicht geklappt. Bitte versuchen Sie es erneut oder schreiben Sie an info@scale-z.ch.");
      })
      .then(function () {
        submitButton.disabled = false;
      });
  }

  // Fachkräfte werden geduzt, Unternehmen gesiezt
  function isFachkraefte(form) {
    return form.elements.variant && form.elements.variant.value === "fachkraefte";
  }

  function setStatus(statusElement, state, message) {
    if (!statusElement) {
      return;
    }
    statusElement.textContent = message;
    statusElement.setAttribute("data-state", state);
  }
})();
