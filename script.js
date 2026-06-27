/* ============================================================
   Busan Foodie — vanilla JS, fully offline
   1) Language switch (EN / KO)        — remembers choice
   2) Theme switch  (💜 ARMY / 💙 Busan) — remembers choice
   3) Restaurant cards from window.RESTAURANTS
   4) Reveal-on-scroll for an immersive feel
   ============================================================ */
(function () {
  "use strict";

  /* ---------- Language ---------- */
  function setLang(lang) {
    var l = lang === "ko" ? "ko" : "en";
    document.body.classList.remove("lang-en", "lang-ko");
    document.body.classList.add("lang-" + l);
    document.documentElement.setAttribute("lang", l);
    try { localStorage.setItem("bf-lang", l); } catch (e) {}
  }
  function initLang() {
    var saved = "en";
    try { saved = localStorage.getItem("bf-lang") || "en"; } catch (e) {}
    setLang(saved);
    bind(".lang-switch__btn", "data-lang", setLang);
  }

  /* ---------- Theme ---------- */
  function setTheme(theme) {
    var t = theme === "busan" ? "busan" : "army";
    document.body.classList.remove("theme-army", "theme-busan");
    document.body.classList.add("theme-" + t);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", t === "busan" ? "#0e6f93" : "#6b4fbb");
    try { localStorage.setItem("bf-theme", t); } catch (e) {}
  }
  function initTheme() {
    var saved = "army";
    try { saved = localStorage.getItem("bf-theme") || "army"; } catch (e) {}
    setTheme(saved);
    bind(".theme-switch__btn", "data-theme", setTheme);
  }

  function bind(selector, attr, fn) {
    var btns = document.querySelectorAll(selector);
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener("click", function () {
        fn(this.getAttribute(attr));
      });
    }
  }

  /* ---------- Restaurant cards ---------- */
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function bi(en, ko) {
    return '<span class="en">' + esc(en) + '</span><span class="ko">' + esc(ko) + '</span>';
  }
  function qrBlock(r) {
    if (r.qr) return '<img src="' + esc(r.qr) + '" alt="QR · ' + esc(r.nameEn) + '" loading="lazy" />';
    return '<span class="r-card__qr-placeholder">' +
             '<span class="en">QR<br>coming soon</span>' +
             '<span class="ko">QR<br>준비중</span></span>';
  }
  function linkBlock(r) {
    if (r.link) return '<a class="r-card__link" href="' + esc(r.link) + '" target="_blank" rel="noopener">' +
                         bi("Open map / menu →", "지도·메뉴 보기 →") + '</a>';
    return '<span class="r-card__link" aria-disabled="true">' + bi("Link coming soon", "링크 준비중") + '</span>';
  }
  function cardHTML(r) {
    return '<article class="card r-card reveal">' +
      '<div class="r-card__qr">' + qrBlock(r) + '</div>' +
      '<div class="r-card__body">' +
        '<span class="r-card__tag">' + bi(r.tagEn, r.tagKo) + '</span>' +
        '<h3 class="r-card__name">' + bi(r.nameEn, r.nameKo) + '</h3>' +
        '<p class="r-card__desc">' + bi(r.descEn, r.descKo) + '</p>' +
        '<div class="r-card__meta">' +
          (r.price ? '<span>💰 <b>' + esc(r.price) + '</b></span>' : '') +
          (r.area  ? '<span>📍 ' + esc(r.area) + '</span>' : '') +
        '</div>' +
        linkBlock(r) +
      '</div>' +
    '</article>';
  }
  function renderRestaurants() {
    var host = document.getElementById("restaurant-list");
    if (!host) return;
    var list = window.RESTAURANTS || [];
    host.innerHTML = list.length
      ? list.map(cardHTML).join("")
      : '<p class="section__lead">' + bi("Coming soon 💜", "준비중입니다 💜") + '</p>';
  }

  /* ---------- Reveal on scroll ---------- */
  function initReveal() {
    document.body.classList.add("js");
    var sel = ".kicker, .section__title, .section__lead, .card, .hope, " +
              ".bubbles li, .chat-flow__label, .problem__text, .closing__sign, " +
              ".card__emoji--big, .hero__badge, .hero__title, .hero__sub, .btn--primary";
    var els = document.querySelectorAll(sel);
    var i;
    for (i = 0; i < els.length; i++) els[i].classList.add("reveal");

    if (!("IntersectionObserver" in window)) {
      for (i = 0; i < els.length; i++) els[i].classList.add("in");
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    for (i = 0; i < els.length; i++) io.observe(els[i]);
  }

  function init() {
    initLang();
    initTheme();
    renderRestaurants();
    initReveal();   /* after cards exist so they get observed too */
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
