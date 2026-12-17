/* =========================================================================
   TTEUKKEUN — 매움지수 테스트 앱
   Routes (hash):
     #/                start
     #/test/1..5       quiz
     #/resultado/:tipo result   (suave | medio | picante)
     #/receta/:tipo    recipe
   ========================================================================= */
(function () {
  "use strict";

  const D = window.TTK;
  const Q = D.questions;
  const TOTAL = Q.length;
  const TYPES = ["suave", "medio", "picante"];
  const LETTERS = ["A", "B", "C"];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pad = (n) => String(n).padStart(2, "0");

  if (!D.config.showKorean) document.documentElement.classList.add("no-ko");

  /* ---------------------------------------------------------------------
     TEXT SCALE CAP — some in-app browsers (e.g. Instagram on Android) blow
     page text up with the phone's font-size setting, which CSS can't turn
     off. Measure how much larger 1rem text renders than unscaled 16px text
     (canvas is not scaled) and, above the cap, shrink the root size so text
     grows at most `maxTextScale`. Normal browsers measure ~1.0: no change.
     --------------------------------------------------------------------- */
  function measureTextScale() {
    try {
      const word = "Hamburgefonstiv";
      const probe = document.createElement("p");
      probe.setAttribute("aria-hidden", "true");
      probe.style.cssText = "position:absolute;left:0;top:0;width:100%;margin:0;visibility:hidden;pointer-events:none;font:400 1rem/1.5 sans-serif;letter-spacing:0;word-spacing:0";
      probe.textContent = (word + " ").repeat(40);
      const mark = document.createElement("span");
      mark.textContent = word;
      probe.appendChild(mark);
      document.body.appendChild(probe);
      const rendered = mark.getBoundingClientRect().width;
      probe.remove();
      const ctx = document.createElement("canvas").getContext("2d");
      ctx.font = "400 16px sans-serif";
      const base = ctx.measureText(word).width;
      return base > 0 ? rendered / base : 1;
    } catch (e) { return 1; }
  }
  const BUILD = "2026-12-02.b";
  const maxScale = D.config.maxTextScale;
  let rootFactor = 1;              // the root size we applied (1 = untouched)
  let textScale = 1;               // how much the browser enlarges text
  const scaleLog = [];
  function applyTextCap(when) {
    const measured = measureTextScale();
    const scale = measured / rootFactor;
    if (Math.abs(scale - textScale) > 0.02 || !scaleLog.length) {
      textScale = scale;
      const next = maxScale && scale > maxScale + 0.02 ? maxScale / scale : 1;
      if (Math.abs(next - rootFactor) > 0.005) {
        rootFactor = next;
        document.documentElement.style.fontSize = next === 1 ? "" : (100 * next).toFixed(2) + "%";
      }
    }
    scaleLog.push(`${when}:${scale.toFixed(2)}`);
    if (scaleLog.length > 8) scaleLog.shift();
    window.TTK.textScale = textScale;
    return textScale;
  }
  applyTextCap("start");

  /* ---------------------------------------------------------------------
     STATE — answers[i] = 1 | 2 | 3 (A/B/C). Kept for the tab session so a
     refresh or the browser back button never loses progress.
     --------------------------------------------------------------------- */
  const STORE_KEY = "ttk-answers";
  let answers = load();

  function load() {
    try {
      const raw = JSON.parse(sessionStorage.getItem(STORE_KEY) || "[]");
      if (Array.isArray(raw)) return raw.slice(0, TOTAL).map((v) => ([1, 2, 3].includes(v) ? v : null));
    } catch (e) { /* storage unavailable */ }
    return [];
  }
  function save() {
    try { sessionStorage.setItem(STORE_KEY, JSON.stringify(answers)); } catch (e) { /* ignore */ }
  }
  function reset() { answers = []; save(); }

  /* ---------------------------------------------------------------------
     SCORING — A=1, B=2, C=3 · total 5–15
       5–8 SUAVE · 9–12 MEDIO · 13–15 PICANTE
     --------------------------------------------------------------------- */
  function answeredCount() { return answers.filter(Boolean).length; }
  function isComplete() { return answers.length === TOTAL && answers.every(Boolean); }
  function totalScore() { return answers.reduce((s, v) => s + (v || 0), 0); }
  function typeForScore(score) {
    return TYPES.find((t) => score >= D.types[t].min && score <= D.types[t].max) || null;
  }
  // exposed for QA in the browser console
  window.TTK.score = { totalScore, typeForScore, get answers() { return answers.slice(); } };

  /* ---------------------------------------------------------------------
     MARKUP HELPERS
     --------------------------------------------------------------------- */
  const icon = (id, cls = "icon") => `<svg class="${cls}" aria-hidden="true"><use href="#i-${id}"/></svg>`;
  const ko = (text, tag = "span", cls = "ko") => text ? `<${tag} class="${cls}" lang="ko" data-ko>${esc(text)}</${tag}>` : "";

  function imageOr(src, alt, placeholderHTML, cls = "") {
    return src
      ? `<img class="${cls}" src="${esc(src)}" alt="${esc(alt)}" decoding="async">`
      : placeholderHTML;
  }

  /* ---------------------------------------------------------------------
     TTUKBAEGI — layered so characters sit *inside* the pot:
     back layer (rim, broth, steam) → character slots → front body
     --------------------------------------------------------------------- */
  function pot({ slots = [], lid = true, steamCount = 3, bubbles = 5 } = {}) {
    const steamX = [150, 205, 258].slice(0, steamCount);
    const bubbleSpots = [[120, 196, 6], [170, 205, 4.5], [236, 188, 7], [282, 200, 5], [205, 214, 3.5], [140, 184, 3.5]].slice(0, bubbles);

    const back = `
      <svg class="pot-layer pot-back" viewBox="0 0 400 360" aria-hidden="true">
        <ellipse class="pot-shadow" cx="200" cy="346" rx="150" ry="11"/>
        <g class="pot-steam">
          ${steamX.map((x, i) => `<path style="--i:${i}" d="M${x},168c-16,-18 14,-30 0,-50c-14,-19 14,-31 0,-52"/>`).join("")}
        </g>
        <ellipse class="pot-rim" cx="200" cy="190" rx="160" ry="36"/>
        <ellipse class="pot-broth" cx="200" cy="195" rx="138" ry="26"/>
        <ellipse cx="200" cy="195" rx="138" ry="26" fill="url(#halftone-dark)" opacity=".16"/>
        <g class="pot-bubbles">
          ${bubbleSpots.map(([x, y, r], i) => `<circle style="--i:${i}" cx="${x}" cy="${y}" r="${r}"/>`).join("")}
        </g>
      </svg>`;

    const slotHTML = slots.map((s) => `
      <div class="pot-char pot-char--${s.pos}" style="--d:${s.delay || 0}s">
        ${imageOr(s.src, s.alt || "", `<span class="char-ph"><span>${esc(s.label)}</span></span>`, "pot-char-img")}
      </div>`).join("");

    const front = `
      <svg class="pot-layer pot-front" viewBox="0 0 400 360" aria-hidden="true">
        <defs><clipPath id="potclip-${uid}"><path d="M62,195 A138,26 0 0 0 338,195 L360,190 C358,262 318,318 258,332 L142,332 C82,318 42,262 40,190 Z"/></clipPath></defs>
        <path class="pot-misreg" d="M62,195 A138,26 0 0 0 338,195 L360,190 C358,262 318,318 258,332 L142,332 C82,318 42,262 40,190 Z"/>
        <path class="pot-body" d="M62,195 A138,26 0 0 0 338,195 L360,190 C358,262 318,318 258,332 L142,332 C82,318 42,262 40,190 Z"/>
        <g clip-path="url(#potclip-${uid})">
          <rect x="262" y="180" width="110" height="170" fill="url(#halftone)" opacity=".22"/>
          <path class="pot-groove" d="M48,238 Q200,282 352,238"/>
          <path class="pot-groove" d="M66,272 Q200,310 334,272"/>
        </g>
        <path class="pot-lip" d="M40,190 A160,36 0 0 0 360,190"/>
        <rect class="pot-foot" x="150" y="328" width="100" height="14" rx="5"/>
      </svg>`;

    const lidHTML = lid ? `
      <div class="pot-lid-wrap">
        <svg class="pot-lid" viewBox="0 0 160 80" aria-hidden="true">
          <path class="lid-dome" d="M10,62 C14,28 48,14 80,14 C112,14 146,28 150,62 Z"/>
          <ellipse class="lid-rim" cx="80" cy="63" rx="74" ry="11"/>
          <rect class="lid-knob" x="66" y="2" width="28" height="16" rx="7"/>
          <path d="M28,50 Q80,34 132,50" class="lid-groove"/>
        </svg>
      </div>` : "";

    uid++;
    return `<div class="pot">${back}${slotHTML}${front}${lidHTML}</div>`;
  }
  let uid = 0;

  /* ---------------------------------------------------------------------
     STATIC SLOTS — logo + start-page pot
     --------------------------------------------------------------------- */
  function renderLogos() {
    document.querySelectorAll("[data-logo]").forEach((el) => {
      el.innerHTML = D.assets.logo
        ? `<a href="#/" class="logo-link"><img src="${esc(D.assets.logo)}" alt="TTEUKKEUN 뜨끈"></a>`
        : `<a href="#/" class="logo-link logo-ph" aria-label="TTEUKKEUN 뜨끈 — inicio"><span>TTEUKKEUN</span><small>logo</small></a>`;
    });
  }

  /* Start illustration (500×550 artboard). Steam strokes sit in the empty
     band above the characters' heads; a halftone shadow sits under the base. */
  const HERO_STEAM = [
    // x, bottom y, wave height (500×550 coordinates). Over all 151 frames
    // the artwork within ±22px of each x never rises above y 125 / 96 / 118,
    // so even at the lowest point of the animation (+4) plus the round cap
    // (+4) every stroke stays ≥10px above the heads.
    [112, 106, 88], [250, 78, 56], [388, 100, 86],
  ];
  function halftoneShadow(cx = 250, cy = 487, rx = 168, ry = 21, step = 6.5) {
    let dots = "";
    for (let row = 0, y = cy - ry; y <= cy + ry; y += step * 0.866, row++) {
      for (let x = cx - rx + (row % 2 ? step / 2 : 0); x <= cx + rx; x += step) {
        const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
        if (d >= 1) continue;
        const r = 2.9 * Math.pow(1 - d * d, 0.75);
        if (r > 0.45) dots += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(2)}"/>`;
      }
    }
    return dots;
  }
  function renderHero() {
    const el = $("[data-hero-pot]");
    if (!D.assets.heroImage) {
      el.innerHTML = pot({
        slots: [{ pos: "l", label: "SUAVE" }, { pos: "c", label: "MEDIO", delay: 0.35 }, { pos: "r", label: "PICANTE", delay: 0.7 }],
      });
      return;
    }
    const steam = HERO_STEAM.map(([x, y, h], i) => {
      const q = h / 2;
      return `<path style="--i:${i}" d="M${x},${y}c-15,${-q * 0.36} 13,${-q * 0.6} 0,${-q}c-13,${-q * 0.38} 13,${-q * 0.62} 0,${-q}"/>`;
    }).join("");
    el.innerHTML = `
      <div class="hero-art">
        <svg class="hero-shadow" viewBox="0 0 500 550" aria-hidden="true">${halftoneShadow()}</svg>
        <picture class="hero-img">
          ${D.assets.heroImageStill ? `<source media="(prefers-reduced-motion: reduce)" srcset="${esc(D.assets.heroImageStill)}" type="image/webp">` : ""}
          ${D.assets.heroImageWebp ? `<source srcset="${esc(D.assets.heroImageWebp)}" type="image/webp">` : ""}
          <img src="${esc(D.assets.heroImage)}" alt="" width="500" height="550" decoding="async" fetchpriority="high">
        </picture>
        <svg class="hero-steam" viewBox="0 0 500 550" aria-hidden="true">${steam}</svg>
      </div>`;
  }

  /* ---------------------------------------------------------------------
     QUIZ
     --------------------------------------------------------------------- */
  const stage = $("[data-stage]");
  const countEl = $("[data-count]");
  const progress = $("[data-progress]");
  const progressFill = $("[data-progress-fill]");
  const mascot = $("[data-mascot]");
  let currentQ = -1;
  let locked = false;

  function questionHTML(i) {
    const q = Q[i];
    return `
      <h2 class="q-title" tabindex="-1" id="q-title">${esc(q.es)}</h2>
      ${ko(q.ko, "p", "q-ko")}
      <ol class="options" aria-labelledby="q-title">
        ${q.options.map((o, k) => `
          <li>
            <button type="button" class="opt" data-value="${k + 1}" aria-pressed="${answers[i] === k + 1}">
              <span class="opt-badge" aria-hidden="true">${LETTERS[k]}</span>
              <span class="opt-text">
                <span class="opt-es">${esc(o.es)}</span>
                ${ko(o.ko, "span", "opt-ko")}
              </span>
            </button>
          </li>`).join("")}
      </ol>
      <p class="sr-only">Pregunta ${i + 1} de ${TOTAL}</p>`;
  }

  function setProgress(i, includeCurrent) {
    const filled = i + (includeCurrent ? 1 : 0);
    progressFill.style.transform = `scaleX(${filled / TOTAL})`;
    progress.setAttribute("aria-valuenow", String(filled));
    progress.setAttribute("aria-valuetext", `${filled} de ${TOTAL} respondidas`);
  }

  // Broth in the mascot pot warms up with the answers so far
  function setMascotHeat() {
    const given = answers.filter(Boolean);
    const avg = given.length ? given.reduce((a, b) => a + b, 0) / given.length : 0;
    const heat = !avg ? "none" : avg < 1.67 ? "suave" : avg < 2.34 ? "medio" : "picante";
    mascot.dataset.broth = heat;
  }

  function renderMascot() {
    if (D.config.showQuizMascot === false) { mascot.hidden = true; mascot.innerHTML = ""; return; }
    mascot.hidden = false;
    mascot.innerHTML = pot({
      slots: [{ pos: "c", label: "", src: D.assets.quizMascot }],
      steamCount: 2, bubbles: 4,
    });
    setMascotHeat();
  }

  function showQuestion(i, dir) {
    const firstPaint = currentQ === -1 || !stage.innerHTML;
    const go = () => {
      stage.innerHTML = questionHTML(i);
      countEl.textContent = `${pad(i + 1)} / ${pad(TOTAL)}`;
      setProgress(i, !!answers[i]);
      currentQ = i;
      locked = false;
      fitTitle($(".q-title", stage));
      steadyStage();
      if (!firstPaint) $(".q-title", stage).focus({ preventScroll: true });
    };

    if (firstPaint || reduceMotion.matches || !stage.animate) {
      go();
      if (!firstPaint && reduceMotion.matches) fade(stage);
      return;
    }
    const dx = dir < 0 ? -1 : 1;
    const out = stage.animate(
      [{ opacity: 1, transform: "translateX(0)" }, { opacity: 0, transform: `translateX(${-28 * dx}px)` }],
      { duration: 170, easing: "cubic-bezier(.55,0,1,.45)", fill: "forwards" }
    );
    out.onfinish = () => {
      go();
      out.cancel();
      stage.animate(
        [{ opacity: 0, transform: `translateX(${32 * dx}px)` }, { opacity: 1, transform: "translateX(0)" }],
        { duration: 380, easing: "cubic-bezier(.16,1,.3,1)" }
      );
    };
  }

  // Keep every question on one line with ONE shared size: find the size at
  // which the longest of the five questions fits the card, use it for all,
  // but never go below ~the answer text size (beyond that, long ones wrap).
  function fitTitle(el) {
    if (!el) return;
    el.style.fontSize = "";
    // phones: no squeezing onto one line; the question wraps (balanced) at a calmer size
    if (matchMedia("(max-width: 599px)").matches) return;
    const text = el.textContent;
    el.classList.add("is-fitting");
    const base = parseFloat(getComputedStyle(el).fontSize);
    const range = document.createRange();
    let widest = 0;
    Q.forEach((q) => {
      el.textContent = q.es;
      range.selectNodeContents(el);
      widest = Math.max(widest, range.getBoundingClientRect().width);
    });
    el.textContent = text;
    el.classList.remove("is-fitting");
    const opt = $(".opt-es", stage);
    const floor = (opt ? parseFloat(getComputedStyle(opt).fontSize) : 16) * 0.96;
    const fit = Math.floor(base * Math.min(1, (el.clientWidth - 1) / widest) * 10) / 10;
    el.style.fontSize = Math.max(fit, floor) + "px";
  }
  // Reserve the height of the tallest of the five questions so the card
  // does not grow and shrink from one question to the next.
  let steadyKey = "";
  function steadyStage(force) {
    const title = $(".q-title", stage);
    const key = stage.clientWidth + "|" + (title ? title.style.fontSize : "");
    if (!force && key === steadyKey) return;
    steadyKey = key;
    const probe = stage.cloneNode(false);
    probe.removeAttribute("data-stage");
    probe.removeAttribute("aria-live");
    probe.setAttribute("aria-hidden", "true");
    probe.style.cssText = `position:absolute;left:0;top:0;width:${stage.clientWidth}px;visibility:hidden;pointer-events:none;min-height:0`;
    stage.parentElement.appendChild(probe);
    let tallest = 0;
    Q.forEach((q, i) => {
      probe.innerHTML = questionHTML(i);
      const t = $(".q-title", probe);
      if (t && title) t.style.fontSize = title.style.fontSize;
      tallest = Math.max(tallest, probe.getBoundingClientRect().height);
    });
    probe.remove();
    stage.style.minHeight = Math.ceil(tallest) + "px";
  }
  const refit = (when = "refit") => {
    applyTextCap(when);
    if (document.body.dataset.screen === "quiz") { fitTitle($(".q-title", stage)); steadyStage(true); }
    fitResultName();
    showDebug();
  };
  // in-app browsers may enlarge text only after the first layout: check again
  // once things have painted
  const refitSoon = (when) => requestAnimationFrame(() => setTimeout(() => refit(when), 60));
  window.addEventListener("load", () => { refitSoon("load"); setTimeout(() => refit("load+1s"), 1000); });
  let refitTimer;
  window.addEventListener("resize", () => { clearTimeout(refitTimer); refitTimer = setTimeout(() => refit("resize"), 120); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => refit("fonts"));

  function fade(el) {
    el.animate && el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: "ease-out" });
  }

  function choose(btn) {
    if (locked) return;
    locked = true;
    const value = Number(btn.dataset.value);
    const i = currentQ;
    answers[i] = value;
    // answers after this one stay remembered; only the score uses all five
    save();

    stage.querySelectorAll(".opt").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
    setProgress(i, true);
    setMascotHeat();
    bounceMascot();

    const next = () => {
      if (i + 1 < TOTAL) navigate(`#/test/${i + 2}`);
      else navigate(`#/resultado/${typeForScore(totalScore())}`);
    };
    setTimeout(next, reduceMotion.matches ? 120 : 520);
  }

  function bounceMascot() {
    const p = $(".pot", mascot);
    if (!p || reduceMotion.matches) return;
    p.classList.remove("is-hop");
    void p.offsetWidth;
    p.classList.add("is-hop");
  }

  stage.addEventListener("click", (e) => {
    const btn = e.target.closest(".opt");
    if (btn) choose(btn);
  });

  // Keyboard: A / B / C or 1 / 2 / 3 answer the visible question
  document.addEventListener("keydown", (e) => {
    if (document.body.dataset.screen !== "quiz" || e.metaKey || e.ctrlKey || e.altKey) return;
    const map = { a: 0, b: 1, c: 2, 1: 0, 2: 1, 3: 2 };
    const k = map[e.key.toLowerCase()];
    if (k === undefined) return;
    const btn = stage.querySelectorAll(".opt")[k];
    if (btn) { btn.focus(); choose(btn); }
  });

  $("[data-back]").addEventListener("click", () => {
    if (currentQ <= 0) navigate("#/");
    else navigate(`#/test/${currentQ}`);
  });

  /* ---------------------------------------------------------------------
     RESULT
     --------------------------------------------------------------------- */
  function gaugeHTML(type, score) {
    const ticks = [];
    for (let n = 5; n <= 15; n++) ticks.push(`<span class="g-tick${[5, 8, 9, 12, 13, 15].includes(n) ? " is-major" : ""}" style="--n:${n - 5}"><i></i><b>${n}</b></span>`);
    const target = ((score || (D.types[type].min + D.types[type].max) / 2) - 5) / 10;
    return `
      <div class="gauge" style="--target:${target.toFixed(3)}">
        <div class="g-zones" aria-hidden="true">
          ${TYPES.map((t) => `<span class="g-zone g-zone--${t}${t === type ? " is-on" : ""}">${D.types[t].name}</span>`).join("")}
        </div>
        <div class="g-tube" aria-hidden="true">
          <span class="g-bulb"></span>
          <span class="g-track"><span class="g-fill"></span></span>
        </div>
        <div class="g-scale" aria-hidden="true">${ticks.join("")}</div>
      </div>`;
  }

  function charSlot(type) {
    const t = D.types[type];
    return imageOr(
      D.assets.characters[type],
      (D.assets.characterAlt && D.assets.characterAlt[type]) || `폴폴이 ${t.ko} — ${t.name}`,
      `<span class="char-ph char-ph--big"><span>폴폴이 · ${t.name}</span><small>ilustración en camino</small></span>`,
      "r-char-img"
    );
  }

  function foodSlot(type, cls) {
    const f = D.types[type].food;
    return imageOr(
      D.assets.food[type], `${f.es} — ${f.ko}`,
      `<span class="food-ph">${icon("image")}<span>${esc(f.es)}</span><small>foto en camino</small></span>`,
      cls
    );
  }

  function heatDeco(type) {
    if (type === "picante") return `<svg class="r-heat r-heat--picante" viewBox="0 0 200 60" aria-hidden="true">${[30, 75, 125, 170].map((x, i) => `<use href="#i-flame" x="${x - 14}" y="${i % 2 ? 6 : 16}" width="28" height="36" style="--i:${i}"/>`).join("")}</svg>`;
    if (type === "medio") return `<svg class="r-heat r-heat--medio" viewBox="0 0 200 60" aria-hidden="true">${[[40, 40, 9], [78, 22, 6], [118, 44, 11], [160, 26, 7]].map(([x, y, r], i) => `<circle cx="${x}" cy="${y}" r="${r}" style="--i:${i}"/>`).join("")}</svg>`;
    return `<svg class="r-heat r-heat--suave" viewBox="0 0 200 60" aria-hidden="true">${[50, 100, 150].map((x, i) => `<path d="M${x},58c-10,-10 10,-18 0,-28c-10,-10 10,-18 0,-28" style="--i:${i}"/>`).join("")}</svg>`;
  }

  function renderResult(type) {
    const t = D.types[type];
    const score = isComplete() && typeForScore(totalScore()) === type ? totalScore() : null;
    const el = $("#screen-result");
    el.innerHTML = `
      <header class="brandbar brandbar--field"><div class="logo-slot" data-logo></div></header>
      <article class="r-sheet">
        <header class="r-head">
          <h1 class="r-type" id="result-title">
            <span class="r-name">${t.name}</span>
            ${ko(t.ko, "span", "r-ko")}
          </h1>
          <p class="r-tag">${esc(t.tagline.es)}</p>
          ${ko(t.tagline.ko, "p", "r-tag-ko")}
        </header>

        <section class="r-gauge" aria-label="Nivel de picante">
          <p class="r-level">
            <span>Nivel ${t.level} de 3</span>
            ${score ? `<span class="r-score"><b data-count-to="${score}">${score}</b> / 15 pts</span>` : `<span class="r-score">${t.min}–${t.max} pts</span>`}
          </p>
          ${gaugeHTML(type, score)}
        </section>

        <figure class="r-char">
          ${heatDeco(type)}
          ${charSlot(type)}
        </figure>

        <div class="r-desc">
          <p>${esc(t.desc.es)}</p>
          ${ko(t.desc.ko, "p")}
        </div>

        <section class="r-food" aria-labelledby="food-title">
          <h2 class="r-food-name" id="food-title">${esc(t.food.es)}${ko(t.food.ko, "span", "r-food-ko")}</h2>
          <figure class="r-food-img">${foodSlot(type, "food-img")}</figure>
          <div class="r-food-text">
            <p>${esc(t.food.blurb.es)}</p>
            ${ko(t.food.blurb.ko, "p")}
          </div>
          <div class="r-actions">
            <a class="btn btn-primary" href="#/receta/${type}">
              <span class="btn-label">Ver receta</span>
              ${ko("레시피 보기", "span", "btn-sub")}
              ${icon("arrow-r", "icon btn-arrow")}
            </a>
            <button class="btn btn-ghost" type="button" data-restart>
              ${icon("refresh")}
              <span class="btn-label">Repetir el test</span>
              ${ko("테스트 다시 하기", "span", "btn-sub")}
            </button>
          </div>
        </section>
      </article>`;
    renderLogos();
    countUp(el);
    fitResultName();
    refitSoon("result");
  }

  // ?debug — on-screen readout to diagnose in-app browsers
  const DEBUG = /[?&]debug\b/.test(location.search);
  function showDebug() {
    if (!DEBUG) return;
    let box = document.getElementById("ttk-debug");
    if (!box) {
      box = document.createElement("pre");
      box.id = "ttk-debug";
      box.style.cssText = "position:fixed;left:6px;bottom:6px;z-index:999;max-width:calc(100% - 12px);margin:0;padding:6px 8px;background:rgba(0,0,0,.82);color:#fff;font:11px/1.35 monospace;white-space:pre-wrap;border-radius:6px;pointer-events:none";
      document.body.appendChild(box);
    }
    const q = (s) => document.querySelector(".screen:not([hidden]) " + s);
    const px = (el) => el ? getComputedStyle(el).fontSize : "-";
    const w = (el) => { if (!el) return "-"; const r = document.createRange(); r.selectNodeContents(el); return Math.round(r.getBoundingClientRect().width) + "/" + el.parentElement.clientWidth; };
    box.textContent = [
      `build ${BUILD}  vw ${innerWidth}  dpr ${devicePixelRatio}`,
      `textScale ${textScale.toFixed(3)}  root ${getComputedStyle(document.documentElement).fontSize}  cap ${maxScale}`,
      `log ${scaleLog.join(" ")}`,
      `r-name ${px(q(".r-name"))} w ${w(q(".r-name"))}  r-tag ${px(q(".r-tag"))}  p ${px(q("p"))}`,
      navigator.userAgent.slice(0, 160),
    ].join("\n");
  }

  // PICANTE / MEDIO / SUAVE: shrink to the card width if it would overflow
  function fitResultName() {
    const n = $("#screen-result .r-name");
    if (!n || n.offsetParent === null) return;
    n.style.fontSize = "";
    const avail = n.parentElement.clientWidth;
    const range = document.createRange();
    range.selectNodeContents(n);
    const w = range.getBoundingClientRect().width;
    if (w > avail) n.style.fontSize = (parseFloat(getComputedStyle(n).fontSize) * (avail - 2) / w).toFixed(1) + "px";
  }

  function countUp(root) {
    const n = $("[data-count-to]", root);
    if (!n || reduceMotion.matches) return;
    const end = Number(n.dataset.countTo);
    const start = 5, t0 = performance.now(), dur = 1100, delay = 380;
    n.textContent = start;
    const tick = (now) => {
      const p = Math.min(1, Math.max(0, (now - t0 - delay) / dur));
      const eased = 1 - Math.pow(1 - p, 4);
      n.textContent = Math.round(start + (end - start) * eased);
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /* ---------------------------------------------------------------------
     RECIPE
     --------------------------------------------------------------------- */
  const TBD = `<p class="tbd"><span class="tbd-es">Receta en preparación — muy pronto aquí.</span>${ko("레시피를 준비하고 있어요.", "span", "tbd-ko")}</p>`;
  // Recipe content: Spanish first, Korean translation underneath (as on every other screen)
  const kf = (o, tag = "span") => o ? `<${tag} class="kf-es">${esc(o.es)}</${tag}>${ko(o.ko, tag, "kf-ko")}` : "";
  const hd = (esText, koText) => `<span class="h-es">${esc(esText)}</span>${ko(koText, "span", "h-ko")}`;
  // meta values: keep "2 personas" / "50–60 min" / "+ 1–2 h" together when the column is narrow
  const glue = (o) => o && { ko: o.ko, es: String(o.es).replace(/^\+ /, "+\u00a0").replace(/(\d) (?=\S)/, "$1\u00a0") };
  const same = (a, b) => { const n = (v) => String(v).replace(/\s/g, "").replace(/[~–-]/g, "-"); return n(a) === n(b); };

  function ingredientRows(items) {
    return items.map((x) => {
      const q = x.qty || {};
      const qty = q.ko && q.es && !same(q.ko, q.es) ? kf(q) : `<span class="kf-es">${esc(q.es || q.ko || "")}</span>`;
      return `<li><span class="ing-name">${kf(x)}</span><span class="ing-qty">${qty}</span></li>`;
    }).join("");
  }

  function stepTip(step, i) {
    if (!step.tips || !step.tips.length) return "";
    const id = `tip-${i + 1}`;
    return `
      <span class="tip">
        <button type="button" class="tip-btn" aria-expanded="false" aria-controls="${id}" aria-describedby="${id}">
          ${icon("info")}<span class="sr-only">Consejo de TTEUKKEUN · 뜨끈의 조리 팁</span>
        </button>
        <span class="tip-pop" id="${id}" role="tooltip">
          <span class="tip-label">${hd("Consejo de TTEUKKEUN", "뜨끈의 조리 팁")}</span>
          ${step.tips.map((t) => `<span class="tip-item">${kf(t)}</span>`).join("")}
        </span>
      </span>`;
  }

  function renderRecipe(type) {
    const t = D.types[type];
    const r = D.recipes[type] || {};
    const name = r.name || { ko: t.food.ko, es: t.food.es };
    const el = $("#screen-recipe");
    const flames = [1, 2, 3].map((n) => `<svg class="flame${n <= t.level ? " is-on" : ""}" aria-hidden="true"><use href="#i-flame"/></svg>`).join("");
    const pairImg = D.assets.pairing && D.assets.pairing[type];

    el.innerHTML = `
      <header class="rc-bar brandbar--field">
        <a class="back" href="#/resultado/${type}">${icon("arrow-l")}<span>Volver<span class="rc-back-long"> al resultado</span></span></a>
        <div class="logo-slot" data-logo></div>
      </header>

      <article class="rc-card rc-main">
        <header class="rc-head">
          <figure class="rc-img">${foodSlot(type, "food-img")}</figure>
          <div class="rc-intro">
            <h1 class="rc-title" id="recipe-title">
              <span class="rc-title-main">${esc(name.es)}</span>
              ${ko(name.ko, "span", "rc-title-ko")}
            </h1>
            <p class="rc-desc">${kf(r.intro || t.food.blurb)}</p>
            <dl class="rc-meta">
              <div>
                <dt>${icon("clock")}${hd("Tiempo", "조리 시간")}</dt>
                <dd>${r.time ? kf(glue(r.time)) : "—"}${r.timeExtra ? `<span class="rc-extra-time">${kf(glue(r.timeExtra))}</span>` : ""}</dd>
              </div>
              <div>
                <dt>${icon("bowl")}${hd("Raciones", "인분")}</dt>
                <dd>${r.servings ? kf(glue(r.servings)) : "—"}</dd>
              </div>
              <div>
                <dt>${icon("flame")}${hd("Picante", "매움지수")}</dt>
                <dd><span class="rc-level"><span class="flames" role="img" aria-label="Nivel ${t.level} de 3">${flames}</span>${t.name}</span>${ko(t.ko, "span", "rc-level-ko")}</dd>
              </div>
            </dl>
            ${D.recipeNote ? `<p class="rc-note"><span class="rc-note-es">${esc(D.recipeNote.es)}</span> · ${ko(D.recipeNote.ko)}</p>` : ""}
          </div>
        </header>

        <section class="rc-sec rc-ing" aria-labelledby="h-ing">
          <h2 id="h-ing">${hd("Ingredientes", "재료")}</h2>
          ${r.ingredients ? r.ingredients.map((g) => `
            <div class="ing-group">
              <h3>${hd(g.group.es, g.group.ko)}</h3>
              <ul class="ing-table">${ingredientRows(g.items)}</ul>
            </div>`).join("") : TBD}
        </section>

        <section class="rc-sec rc-steps" aria-labelledby="h-steps">
          <h2 id="h-steps">${hd("Preparación", "조리 방법")}</h2>
          ${r.steps ? `<ol class="step-list">${r.steps.map((x, i) => `
            <li>
              <div class="step-head">
                <h3 class="step-title">${hd(x.title.es, x.title.ko)}</h3>
                ${stepTip(x, i)}
              </div>
              <p>${kf(x)}</p>
            </li>`).join("")}</ol>` : TBD}
        </section>
      </article>

      <section class="rc-card rc-pair" aria-labelledby="h-pair">
        <h2 id="h-pair">${hd("Maridaje", "음료 페어링")}</h2>
        ${r.pairing ? `
          <div class="pair-grid">
            <figure class="pair-img">${pairImg
              ? `<img src="${esc(pairImg)}" alt="${esc(r.pairing.name)}" decoding="async">`
              : `<span class="food-ph">${icon("image")}<span>${esc(r.pairing.name)}</span><small>foto en camino</small></span>`}</figure>
            <div class="pair-text">
              <p class="pair-name">${esc(r.pairing.name)}</p>
              ${r.pairing.nameKo ? ko(r.pairing.nameKo, "p", "pair-name-ko") : ""}
              ${r.pairing.base ? `<p class="pair-base">${kf(r.pairing.base)}</p>` : ""}
              <p class="pair-desc">${kf(r.pairing)}</p>
            </div>
          </div>
          ${r.pairing.ingredients ? `
          <div class="pair-recipe">
            <div class="pair-col">
              <h3 class="pair-h">${hd("Ingredientes (1 copa)", "재료 (1잔)")}</h3>
              <ul class="ing-table">${ingredientRows(r.pairing.ingredients)}</ul>
            </div>
            <div class="pair-col">
              <h3 class="pair-h">${hd("Preparación", "만드는 법")}</h3>
              <ol class="pair-steps">${r.pairing.steps.map((x) => `<li>${kf(x, "span")}</li>`).join("")}</ol>
            </div>
          </div>` : ""}` : TBD}
      </section>

      <div class="rc-foot">
        <button class="btn btn-paper" type="button" data-restart>
          ${icon("refresh")}<span class="btn-label">Repetir el test</span>${ko("테스트 다시 하기", "span", "btn-sub")}
        </button>
      </div>`;
    renderLogos();
  }

  /* step tips: hover shows (CSS), click/tap pins open, Esc / outside tap closes */
  function closeTips(except) {
    document.querySelectorAll(".tip.is-open").forEach((t) => {
      if (t === except) return;
      t.classList.remove("is-open");
      t.querySelector(".tip-btn").setAttribute("aria-expanded", "false");
    });
  }
  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".tip-btn");
    if (btn) {
      const tip = btn.parentElement;
      const open = !tip.classList.contains("is-open");
      closeTips(tip);
      tip.classList.toggle("is-open", open);
      btn.setAttribute("aria-expanded", String(open));
      return;
    }
    if (!e.target.closest(".tip-pop")) closeTips();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    closeTips();
    const focused = document.activeElement && document.activeElement.closest(".tip");
    if (focused) focused.classList.add("is-dismissed");   // keep focus, hide the tip
  });
  document.addEventListener("focusout", (e) => {
    const tip = e.target.closest && e.target.closest(".tip");
    if (tip) tip.classList.remove("is-dismissed");
  });

  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-restart]")) {
      reset();
      navigate("#/test/1");
    }
  });

  $("[data-start]").addEventListener("click", (e) => {
    // fresh start each time from the start page
    reset();
  });

  /* ---------------------------------------------------------------------
     ROUTER
     --------------------------------------------------------------------- */
  const screens = {
    start: $("#screen-start"),
    quiz: $("#screen-quiz"),
    result: $("#screen-result"),
    recipe: $("#screen-recipe"),
  };
  let currentScreen = null;

  function navigate(hash) {
    if (location.hash === hash) route();
    else location.hash = hash;
  }

  function parse() {
    const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
    if (parts[0] === "test") {
      const n = Math.min(TOTAL, Math.max(1, parseInt(parts[1], 10) || 1));
      return { screen: "quiz", q: n - 1 };
    }
    if ((parts[0] === "resultado" || parts[0] === "receta") && TYPES.includes(parts[1])) {
      return { screen: parts[0] === "resultado" ? "result" : "recipe", type: parts[1] };
    }
    return { screen: "start" };
  }

  function show(name, heat, title) {
    const changed = currentScreen !== name;
    Object.entries(screens).forEach(([k, el]) => (el.hidden = k !== name));
    document.body.dataset.screen = name;
    document.body.dataset.heat = heat;
    document.title = title;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = getComputedStyle(document.body).getPropertyValue("--field").trim() || "#FEF5F0";
    if (changed) {
      window.scrollTo(0, 0);
      const el = screens[name];
      if (!reduceMotion.matches && el.animate) {
        el.animate([{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }],
          { duration: 420, easing: "cubic-bezier(.16,1,.3,1)" });
      }
    }
    currentScreen = name;
    return changed;
  }

  function route() {
    const r = parse();

    if (r.screen === "quiz") {
      // can't skip ahead past an unanswered question
      const firstOpen = answers.findIndex((v, i) => i < r.q && !v);
      const missing = firstOpen !== -1 ? firstOpen : (answers.length < r.q ? answers.length : -1);
      if (missing !== -1) { location.replace(`#/test/${missing + 1}`); return; }

      const prev = currentScreen === "quiz" ? currentQ : -1;
      const changed = show("quiz", "none", `Pregunta ${r.q + 1} de ${TOTAL} · TTEUKKEUN 뜨끈`);
      if (changed) { currentQ = -1; stage.innerHTML = ""; renderMascot(); }
      showQuestion(r.q, r.q >= prev ? 1 : -1);
      return;
    }

    if (r.screen === "result") {
      const t = D.types[r.type];
      show("result", r.type, `${t.name} · ${t.ko} · TTEUKKEUN 뜨끈`);
      renderResult(r.type);
      $("#result-title").setAttribute("tabindex", "-1");
      $("#result-title").focus({ preventScroll: true });
      return;
    }

    if (r.screen === "recipe") {
      const t = D.types[r.type];
      show("recipe", r.type, `Receta · ${(D.recipes[r.type].name || t.food).es} · TTEUKKEUN 뜨끈`);
      renderRecipe(r.type);
      $("#recipe-title").setAttribute("tabindex", "-1");
      $("#recipe-title").focus({ preventScroll: true });
      return;
    }

    show("start", "none", "TTEUKKEUN 뜨끈 · ¿Qué nivel de picante tienes hoy?");
  }

  renderLogos();
  renderHero();
  window.addEventListener("hashchange", () => { route(); refitSoon("route"); });
  route();
})();
