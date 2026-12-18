/* ============================================================
   Наша история — логика сайта
   Всё содержимое берётся из js/config.js (window.SITE)
   ============================================================ */

(function () {
  "use strict";

  const SITE = window.SITE || {};
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  /* ---------- 1. Подстановка имён и текстов по data-bind ---------- */
  function bindTexts() {
    $$("[data-bind]").forEach((el) => {
      const key = el.getAttribute("data-bind");
      if (SITE[key]) el.textContent = SITE[key];
    });
  }

  /* ---------- 2. Таймлайн истории ---------- */
  function renderTimeline() {
    const root = $("#timeline");
    if (!root || !Array.isArray(SITE.story)) return;

    root.innerHTML = SITE.story.map((item, i) => `
      <div class="tl-item reveal" style="transition-delay:${i * 70}ms">
        <div class="tl-card">
          <div class="tl-date">${esc(item.date)}</div>
          <h3 class="tl-title">${esc(item.title)}</h3>
          <p class="tl-text">${esc(item.text)}</p>
        </div>
      </div>`).join("");
  }

  /* ---------- 3. Галерея ---------- */
  function renderGallery() {
    const root = $("#gallery-grid");
    if (!root || !Array.isArray(SITE.photos)) return;

    root.innerHTML = SITE.photos.map((src, i) => `
      <figure class="photo reveal" style="transition-delay:${(i % 3) * 90}ms" data-src="${esc(src)}" data-index="${i}">
        <img src="${esc(src)}" alt="Наша фотография ${i + 1}" loading="lazy">
      </figure>`).join("");

    $$(".photo img", root).forEach((img, i) => {
      img.addEventListener("error", function onErr() {
        img.removeEventListener("error", onErr);
        // файл ещё не положили — подставляем заглушку и подсказку
        img.src = "photos/placeholder.jpg";
        const badge = document.createElement("span");
        badge.className = "photo__badge";
        badge.textContent = `замени на ${SITE.photos[i]}`;
        img.parentElement.appendChild(badge);
      });
    });

    root.addEventListener("click", (e) => {
      const fig = e.target.closest(".photo");
      if (!fig) return;
      const img = $("img", fig);
      // открываем лайтбокс только если фото настоящее (не заглушка-подсказка)
      if (img && !$(".photo__badge", fig)) openLightbox(img.src);
    });
  }

  /* ---------- 4. Записки ---------- */
  function renderNotes() {
    const root = $("#notes-grid");
    if (!root || !Array.isArray(SITE.notes)) return;

    root.innerHTML = SITE.notes.map((note, i) => `
      <button class="note-card reveal" style="transition-delay:${(i % 3) * 90}ms" aria-label="Записка: ${esc(note.title)}. Нажми, чтобы прочитать">
        <span class="note-inner">
          <span class="note-face note-front">
            <span class="note-index">записка №${i + 1}</span>
            <h3>${esc(note.title)}</h3>
            <span class="note-flip-hint">нажми, чтобы прочитать ↻</span>
          </span>
          <span class="note-face note-back">${esc(note.text)}</span>
        </span>
      </button>`).join("");

    $$(".note-card", root).forEach((card) => {
      card.addEventListener("click", () => card.classList.toggle("flipped"));
    });
  }

  /* ---------- 5. Письмо ---------- */
  function renderLetter() {
    const body = $("#letter-body");
    const sign = $("#letter-sign");
    if (body && Array.isArray(SITE.letter)) {
      body.innerHTML = SITE.letter.map((p) => `<p>${esc(p)}</p>`).join("");
    }
    if (sign && SITE.letterSign) {
      sign.textContent = `${SITE.letterSign} ♥`;
    }
  }

  /* ---------- 6. Видео: заглушка, если файла ещё нет ---------- */
  function initVideo() {
    const video = $("#story-video");
    const placeholder = $("#video-placeholder");
    if (!video || !placeholder) return;

    let swapped = false;
    const showPlaceholder = () => {
      if (swapped) return;
      swapped = true;
      video.hidden = true;
      placeholder.hidden = false;
    };

    video.addEventListener("error", showPlaceholder, true);
    const source = $("#video-source");
    if (source) {
      source.addEventListener("error", showPlaceholder);
      if (SITE.video && SITE.video.src && source.getAttribute("src") !== SITE.video.src) {
        source.src = SITE.video.src;
      }
    }
    if (SITE.video && SITE.video.poster) video.poster = SITE.video.poster;

    video.load();
    // страховка: если файл не открылся за 1.5 секунды — показываем заглушку
    setTimeout(() => {
      if (video.networkState === HTMLMediaElement.NETWORK_NO_SOURCE ||
          video.error ||
          (video.readyState === 0 && video.networkState !== HTMLMediaElement.NETWORK_LOADING)) {
        showPlaceholder();
      }
    }, 1500);
  }

  /* ---------- 7. Лайтбокс ---------- */
  function initLightbox() {
    const box = $("#lightbox");
    const img = $("#lightbox-img");
    const close = $("#lightbox-close");
    if (!box || !img || !close) return;

    const hide = () => { box.hidden = true; document.body.style.overflow = ""; };
    close.addEventListener("click", hide);
    box.addEventListener("click", (e) => { if (e.target === box) hide(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !box.hidden) hide(); });
  }

  function openLightbox(src) {
    const box = $("#lightbox");
    const img = $("#lightbox-img");
    if (!box || !img) return;
    img.src = src;
    box.hidden = false;
    document.body.style.overflow = "hidden";
  }

  /* ---------- 8. Плавное появление блоков ---------- */
  function initReveal() {
    const els = $$(".reveal");
    if (!("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("visible"));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    els.forEach((el) => io.observe(el));
  }

  /* ---------- 9. Навигация: фон при скролле ---------- */
  function initNav() {
    const nav = $("#nav");
    if (!nav) return;
    const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 40);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* ---------- 10. Сердечки на главном экране ---------- */
  function initHearts() {
    const root = $("#hearts");
    if (!root) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const count = window.innerWidth < 760 ? 10 : 18;
    for (let i = 0; i < count; i++) {
      const h = document.createElement("span");
      h.className = "heart";
      h.textContent = "♥";
      h.style.left = Math.random() * 100 + "%";
      h.style.fontSize = 10 + Math.random() * 16 + "px";
      h.style.animationDuration = 9 + Math.random() * 12 + "s";
      h.style.animationDelay = -Math.random() * 16 + "s";
      h.style.color = Math.random() > 0.55 ? "var(--rose)" : "var(--gold)";
      root.appendChild(h);
    }
  }

  /* ---------- Обратный отсчёт до даты «снова» ---------- */
  function initCountdown() {
    const root = $("#countdown");
    if (!root) return;

    const target = new Date(SITE.reunionDate || "2028-08-01T00:00:00");
    const els = {
      label: $("#cd-label"),
      grid: $("#cd-grid"),
      days: $("#cd-days"),
      hours: $("#cd-hours"),
      min: $("#cd-min"),
      sec: $("#cd-sec")
    };
    if (els.label && SITE.reunionLabel) els.label.textContent = SITE.reunionLabel;

    const pad = (n) => String(n).padStart(2, "0");

    function tick() {
      const diff = target.getTime() - Date.now();

      if (diff <= 0) {
        root.classList.add("countdown--done");
        if (els.grid) els.grid.hidden = true;
        if (els.label) els.label.textContent = "Мы снова вместе! ♥";
        return;
      }

      const sec = Math.floor(diff / 1000);
      if (els.days) els.days.textContent = Math.floor(sec / 86400);
      if (els.hours) els.hours.textContent = pad(Math.floor(sec / 3600) % 24);
      if (els.min) els.min.textContent = pad(Math.floor(sec / 60) % 60);
      if (els.sec) els.sec.textContent = pad(sec % 60);
    }

    tick();
    setInterval(tick, 1000);
  }

  /* ---------- утилиты ---------- */
  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  /* ---------- СТАРТ ---------- */
  document.addEventListener("DOMContentLoaded", () => {
    bindTexts();
    renderTimeline();
    renderGallery();
    renderNotes();
    renderLetter();
    initVideo();
    initLightbox();
    initNav();
    initHearts();
    initCountdown();
    initReveal();
    const year = $("#year");
    if (year) year.textContent = new Date().getFullYear();
  });
})();
