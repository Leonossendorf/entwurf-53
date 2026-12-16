/* Hausarztpraxis Dr. Leschnik, Entwurf */
(function () {
  "use strict";
  var doc = document, html = doc.documentElement;
  function $(s, r) { return (r || doc).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); }

  /* Stand-Check: GitHub Pages liefert Seiten bis zu 10 Minuten alt aus */
  try {
    fetch("/stand.txt?" + Date.now(), { cache: "no-store" }).then(function (r) { return r.ok ? r.text() : ""; }).then(function (t) {
      t = (t || "").trim();
      if (t && window.STAND && t !== window.STAND && !sessionStorage.getItem("stand-" + t)) {
        sessionStorage.setItem("stand-" + t, "1");
        var u = new URL(location.href); u.searchParams.set("t", t); location.replace(u.toString());
      }
    }).catch(function () {});
  } catch (e) {}

  /* Menü und Barrierefreiheit */
  var mk = $("#menueknopf"), menue = $("#menue"), hk = $("#hilfeknopf"), hilfen = $("#hilfen");
  function zu(knopf, feld) { if (knopf && feld) { feld.classList.remove("offen"); knopf.setAttribute("aria-expanded", "false"); } }
  function auf(knopf, feld) { feld.classList.add("offen"); knopf.setAttribute("aria-expanded", "true"); }
  if (mk) mk.addEventListener("click", function () { zu(hk, hilfen); menue.classList.contains("offen") ? zu(mk, menue) : auf(mk, menue); });
  if (hk) hk.addEventListener("click", function () { zu(mk, menue); hilfen.classList.contains("offen") ? zu(hk, hilfen) : auf(hk, hilfen); });
  if (menue) menue.addEventListener("click", function (e) { if (e.target.closest("a")) zu(mk, menue); });
  doc.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (menue && menue.classList.contains("offen")) { zu(mk, menue); mk.focus(); }
    if (hilfen && hilfen.classList.contains("offen")) { zu(hk, hilfen); hk.focus(); }
  });
  doc.addEventListener("click", function (e) {
    if (hilfen && hilfen.classList.contains("offen") && !e.target.closest("#hilfen") && !e.target.closest("#hilfeknopf")) zu(hk, hilfen);
    if (menue && menue.classList.contains("offen") && !e.target.closest("#menue") && !e.target.closest("#menueknopf")) zu(mk, menue);
  });
  $$("[data-oeffne-hilfen]").forEach(function (b) {
    b.addEventListener("click", function (e) {
      e.stopPropagation(); zu(mk, menue); auf(hk, hilfen);
      var s = $(".schalter", hilfen); if (s) s.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: html.classList.contains("ruhig") ? "auto" : "smooth" });
    });
  });
  $$(".schalter").forEach(function (s) {
    var name = s.getAttribute("data-schalter");
    function zeig() { var an = html.classList.contains(name); s.setAttribute("aria-pressed", an ? "true" : "false"); $("em", s).textContent = an ? "an" : "aus"; }
    zeig();
    s.addEventListener("click", function () {
      var an = html.classList.toggle(name);
      try { localStorage.setItem("lk-" + name, an ? "1" : "0"); } catch (e) {}
      zeig();
    });
  });

  /* Status: Sprechzeiten nach deutscher Zeit */
  var ZEITEN = { 1: [[480, 720], [900, 1050]], 2: [[480, 720], [900, 1050]], 3: [[480, 720]], 4: [[480, 720], [900, 1050]], 5: [[480, 720]] };
  var TAGE = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];
  function uhr(m) { var h = Math.floor(m / 60), r = m % 60; return h + (r ? "." + (r < 10 ? "0" : "") + r : "") + " Uhr"; }
  function jetzt() {
    try {
      var p = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Berlin", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date()), o = {};
      p.forEach(function (x) { o[x.type] = x.value; });
      return { tag: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(o.weekday), min: (parseInt(o.hour, 10) % 24) * 60 + parseInt(o.minute, 10) };
    } catch (e) { var d = new Date(); return { tag: d.getDay(), min: d.getHours() * 60 + d.getMinutes() }; }
  }
  function status() {
    var el = $("#status"), j = jetzt(), heute = ZEITEN[j.tag] || [], text = "", offen = false, i;
    for (i = 0; i < heute.length; i++) {
      if (j.min >= heute[i][0] && j.min < heute[i][1]) { offen = true; text = "Jetzt geöffnet bis " + uhr(heute[i][1]); break; }
      if (j.min < heute[i][0]) { text = "Geschlossen, öffnet heute um " + uhr(heute[i][0]); break; }
    }
    if (!text) {
      for (i = 1; i <= 7; i++) {
        var t = (j.tag + i) % 7;
        if (ZEITEN[t]) { text = "Geschlossen, öffnet " + (i === 1 ? "morgen" : "am " + TAGE[t]) + " um " + uhr(ZEITEN[t][0][0]); break; }
      }
    }
    if (el) { el.classList.toggle("zu", !offen); $("span", el).textContent = text; }
    $$(".zeiten tr[data-tag]").forEach(function (tr) { tr.classList.toggle("heute", parseInt(tr.getAttribute("data-tag"), 10) === j.tag); });
  }
  status(); setInterval(status, 60000);

  /* Anliegen aus dem Link vorwählen (?anliegen=absagen) */
  try {
    var an = new URLSearchParams(location.search).get("anliegen");
    if (an) $$('form.anfrage input[name="anliegen"]').forEach(function (r) { if (r.value === an) r.checked = true; });
  } catch (e) {}

  /* Formulare: im Entwurf wird nichts verschickt */
  $$("form.anfrage").forEach(function (f) {
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var weg = f.querySelector('[name="weg"]');
      if (weg && !weg.value.trim()) {
        weg.setAttribute("aria-invalid", "true");
        var h = doc.getElementById(weg.getAttribute("aria-describedby"));
        if (h) { h.textContent = "Bitte tragen Sie eine Telefonnummer oder eine E-Mail-Adresse ein, damit wir antworten können."; h.style.color = "#8a1c12"; h.style.fontWeight = "700"; }
        weg.focus(); return;
      }
      f.classList.add("fertig");
      var g = $(".gesendet", f); if (g) g.focus();
    });
  });

  /* Wegweiser am Hausbild */
  var haus = $("#hausbild");
  if (haus) {
    var cap = $("figcaption", haus);
    $$(".punkt", haus).forEach(function (p) {
      p.addEventListener("click", function () {
        $$(".punkt", haus).forEach(function (q) { q.setAttribute("aria-pressed", q === p ? "true" : "false"); });
        cap.innerHTML = "<b></b><br>"; cap.firstChild.textContent = p.getAttribute("data-titel"); cap.appendChild(doc.createTextNode(p.getAttribute("data-text")));
      });
    });
  }

  /* Medikationsplan: Scan mit „Piep“, sobald er im Blick ist */
  var plan = $("#plan");
  if (plan) {
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es, ob) { es.forEach(function (e) { if (e.isIntersecting) { plan.classList.add("an"); ob.disconnect(); } }); }, { threshold: 0.6 }).observe(plan);
    } else plan.classList.add("an");
  }

  /* Anleitung: Weiche nach Fall */
  var weiche = $(".weiche");
  if (weiche) {
    var wahl = function (fall) {
      $$("button", weiche).forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-fall") === fall ? "true" : "false"); });
      $$("#anleitung > li").forEach(function (li) { li.hidden = li.getAttribute("data-nur").split(" ").indexOf(fall) < 0; });
    };
    weiche.addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) wahl(b.getAttribute("data-fall")); });
  }
})();
