const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[c]));

function flagToCode(flag) {
  const pts = [...String(flag || "")].map((ch) => ch.codePointAt(0));
  if (pts.length === 2 && pts.every((cp) => cp >= 0x1F1E6 && cp <= 0x1F1FF)) {
    return String.fromCharCode(pts[0] - 0x1F1E6 + 97, pts[1] - 0x1F1E6 + 97);
  }
  if (/^[a-zA-Z]{2}$/.test(String(flag || "").trim())) {
    return String(flag).trim().toLowerCase();
  }
  return "";
}

function codeToFlag(code) {
  const clean = String(code || "").trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(clean)) return "";
  return String.fromCodePoint(0x1F1E6 + clean.charCodeAt(0) - 65, 0x1F1E6 + clean.charCodeAt(1) - 65);
}

function renderFlag(country, size = "md", hideCodeOnFallback = false) {
  const code = flagToCode(country?.flag);
  if (!code) return `<span class="flag-wrap flag-${size}"><span class="flag-code"></span></span>`;
  const width = size === "xl" ? 160 : size === "lg" ? 160 : 80;
  const fallbackText = hideCodeOnFallback ? "?" : code.toUpperCase();
  const poster = makePlacePosterSvg(fallbackText, "Flag");
  return `<span class="flag-wrap flag-${size}"><img src="https://flagcdn.com/w${width}/${code}.png" data-poster="${poster}" alt="${esc(country.name)} bayrog‘i" loading="lazy" style="object-fit:cover" onerror="this.onerror=null;this.src=this.dataset.poster"><span class="flag-code" style="display:none">${esc(fallbackText)}</span></span>`;
}

const STORAGE_KEYS = {
  progress: "wa_progress_v2",
  favorites: "wa_favorites_v2",
  compare: "wa_compare_v2",
  user: "wa_local_user_v2",
  bestQuiz: "wa_best_quiz_v2",
  readTabs: "wa_read_tabs_v2",
  customCountries: "wa_custom_countries_v2",
  viewMode: "wa_view_mode_v2",
  theme: "wa_theme_v2",
  neon: "wa_neon_v2",
  aiKey: "wa_ai_key_v2",
  aiModel: "wa_ai_model_v2",
  learnedWords: "wa_learned_words_v1",
  writingLogs: "wa_writing_logs_v1",
  aiWords: "wa_ai_words_v1",
  uiLang: "wa_ui_lang_v1",
  subscription: "wa_subscription_v1",
  newsletter: "wa_newsletter_v1"
};

function getStoredArray(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function getStoredObject(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "{}");
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  } catch {
    return {};
  }
}

function getStoredString(key, fallback) {
  try {
    return localStorage.getItem(key) || fallback;
  } catch {
    return fallback;
  }
}

const DEFAULT_GROQ_MODEL = "llama-3.3-70b-versatile";
const GROQ_FALLBACK_MODELS = [
  "llama-3.3-70b-versatile",
  "llama-3.1-8b-instant",
  "meta-llama/llama-4-scout-17b-16e-instruct"
];

let serverAiStatus = { checked: false, ok: false, configured: false, model: DEFAULT_GROQ_MODEL };

function getCustomAiKey() {
  return (localStorage.getItem(STORAGE_KEYS.aiKey) || "").trim();
}

function getSelectedGroqModel() {
  return (localStorage.getItem(STORAGE_KEYS.aiModel) || DEFAULT_GROQ_MODEL).trim();
}

function getLearnedWordsSet() {
  try {
    return new Set(JSON.parse(localStorage.getItem(STORAGE_KEYS.learnedWords) || "[]"));
  } catch {
    return new Set();
  }
}

function saveLearnedWordsSet(set) {
  localStorage.setItem(STORAGE_KEYS.learnedWords, JSON.stringify([...set]));
}

function getWritingLogs() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.writingLogs) || "[]");
  } catch {
    return [];
  }
}

function saveWritingLog(entry) {
  const logs = getWritingLogs();
  logs.unshift({ ...entry, date: new Date().toISOString() });
  localStorage.setItem(STORAGE_KEYS.writingLogs, JSON.stringify(logs.slice(0, 30)));
}

function getCustomCountries() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.customCountries) || "[]");
  } catch {
    return [];
  }
}

let countries = [...FALLBACK_COUNTRIES, ...getCustomCountries().map((c, i) => enrichCountry(c, FALLBACK_COUNTRIES.length + i))];
let progressMap = new Map();
let favoritesSet = new Set(getStoredArray(STORAGE_KEYS.favorites));
let compareIds = getStoredArray(STORAGE_KEYS.compare).slice(0, 3);
let readTabsObj = getStoredObject(STORAGE_KEYS.readTabs);
let currentUser = null;
let visibleLimit = 24;
let authMode = "register";
let activeCountry = null;
let activeTab = "history";
let countryQuizState = null;
let globalQuizState = null;
let activeAdminTab = "overview";
let adminSearchQuery = "";
let showGlobeLines = true;
let viewMode = getStoredString(STORAGE_KEYS.viewMode, "line");
let activeTheme = getStoredString(STORAGE_KEYS.theme, "midnight");
let neonEnabled = getStoredString(STORAGE_KEYS.neon, "on") !== "off";
let aiHistory = [];

const catalogScrollBox = document.getElementById("catalogScrollBox");
const countryGrid = document.getElementById("countryGrid");
const searchInput = document.getElementById("searchInput");
const regionFilter = document.getElementById("regionFilter");
const statusFilter = document.getElementById("statusFilter");
const sortFilter = document.getElementById("sortFilter");
const resultCount = document.getElementById("resultCount");
const showMoreBtn = document.getElementById("showMoreBtn");
const showAllBtn = document.getElementById("showAllBtn");

const revealSelector = "main > section:not(.hero), .country-card, .place-card, .lang-card, .learning-card, .price-card";
let revealObserver = null;
let revealMutationObserver = null;

function observeRevealElements(root) {
  if (!revealObserver) return;
  if (root instanceof Element && root.matches(revealSelector)) {
    revealObserver.observe(root);
  }
  root.querySelectorAll?.(revealSelector).forEach((element) => revealObserver.observe(element));
}

function unobserveRevealElements(root) {
  if (!revealObserver) return;
  if (root instanceof Element && root.matches(revealSelector)) {
    revealObserver.unobserve(root);
  }
  root.querySelectorAll?.(revealSelector).forEach((element) => revealObserver.unobserve(element));
}

function initScrollReveals() {
  if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const main = document.querySelector("main");
  if (!main) return;

  revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-revealed");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08, rootMargin: "0px 0px -24px 0px" });

  observeRevealElements(main);
  revealMutationObserver = new MutationObserver((records) => {
    records.forEach((record) => {
      record.removedNodes.forEach(unobserveRevealElements);
      record.addedNodes.forEach(observeRevealElements);
    });
  });
  revealMutationObserver.observe(main, { childList: true, subtree: true });
  document.documentElement.classList.add("motion-ready");
}

initScrollReveals();

const authModal = document.getElementById("authModal");
const countryModal = document.getElementById("countryModal");
const statsModal = document.getElementById("statsModal");
const compareModal = document.getElementById("compareModal");
const globalQuizModal = document.getElementById("globalQuizModal");
const adminModal = document.getElementById("adminModal");
const aiModal = document.getElementById("aiModal");
const studioModal = document.getElementById("studioModal");
const subscribeModal = document.getElementById("subscribeModal");
const spotlightModal = document.getElementById("spotlightModal");
const lightboxModal = document.getElementById("lightboxModal");
const authForm = document.getElementById("authForm");
const authMessage = document.getElementById("authMessage");

function showToast(msg, type = "info", actionOptions = null) {
  const stack = document.getElementById("toastStack");
  if (!stack) return;
  const el = document.createElement("div");
  el.className = `toast ${type}`;
  const text = document.createElement("span");
  text.textContent = msg;
  el.appendChild(text);
  if (actionOptions?.label && typeof actionOptions.onClick === "function") {
    const action = document.createElement("button");
    action.type = "button";
    action.className = "toast-action";
    action.textContent = actionOptions.label;
    action.addEventListener("click", () => {
      actionOptions.onClick();
      el.remove();
    });
    el.appendChild(action);
  }
  stack.appendChild(el);
  setTimeout(() => {
    el.style.opacity = "0";
    el.style.transform = "translateY(-6px)";
    el.style.transition = "all 0.2s ease";
    setTimeout(() => el.remove(), 220);
  }, 2600);
}

function debounce(fn, delay = 180) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

function loadLocalProgress() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEYS.progress) || "[]");
    progressMap = new Map(raw.map((r) => [Number(r.country_id), r]));
  } catch {
    progressMap.clear();
  }
}

function persistLocalProgress() {
  localStorage.setItem(STORAGE_KEYS.progress, JSON.stringify([...progressMap.values()]));
}

function persistFavorites() {
  localStorage.setItem(STORAGE_KEYS.favorites, JSON.stringify([...favoritesSet]));
}

function persistCompare() {
  localStorage.setItem(STORAGE_KEYS.compare, JSON.stringify(compareIds));
}

async function api(url, opts = {}) {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json", ...(opts.headers || {}) },
    ...opts
  });
  const text = await res.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    const err = new Error("Server bilan aloqa mavjud emas");
    err.noBackend = true;
    throw err;
  }
  if (!res.ok) {
    const err = new Error(data.error || "Xatolik yuz berdi");
    if (res.status === 404 || res.status === 405) err.noBackend = true;
    throw err;
  }
  return data;
}

function getRank(completed) {
  if (completed >= 80) return "Dunyo Akademigi";
  if (completed >= 40) return "Bosh Tadqiqotchi";
  if (completed >= 15) return "Tajribali Sayyoh";
  if (completed >= 3) return "Kashfiyotchi";
  return "Sayohatchi";
}

function updateProgressBanner() {
  const total = countries.length || 108;
  const completed = [...progressMap.values()].filter((p) => p.completed).length;
  const totalScore = [...progressMap.values()].reduce((acc, p) => acc + (Number(p.score) || 0), 0);
  document.getElementById("progressLabel").textContent = `${completed} / ${total} davlat`;
  document.getElementById("scoreLabel").textContent = String(totalScore);
  document.getElementById("rankLabel").textContent = getRank(completed);
  document.getElementById("progressFill").style.width = `${Math.min(100, (completed / total) * 100)}%`;
  document.getElementById("favCountLabel").textContent = String(favoritesSet.size);
  document.getElementById("statCountries").textContent = String(total);
  const fc = document.getElementById("footerCount");
  if (fc) fc.textContent = String(total);

  const favBtn = document.getElementById("favFilterQuickBtn");
  favBtn.classList.toggle("active", statusFilter.value === "fav");
}

function renderCompareDock() {
  const dock = document.getElementById("compareDock");
  const itemsBox = document.getElementById("compareDockItems");
  const openBtn = document.getElementById("openCompareBtn");
  document.getElementById("navCompareCount").textContent = String(compareIds.length);

  if (!compareIds.length) {
    dock.classList.remove("visible");
    return;
  }
  dock.classList.add("visible");
  const selected = compareIds.map((id) => countries.find((c) => c.id === id)).filter(Boolean);
  itemsBox.innerHTML = `
    <span style="color:var(--text-muted);font-weight:600;">Taqqoslash (${selected.length}/3):</span>
    ${selected.map((c) => `
      <span class="dock-pill">
        ${renderFlag(c, "sm")}
        <span>${esc(c.uzName || c.name)}</span>
        <button type="button" data-remove-compare="${c.id}" aria-label="Olib tashlash">×</button>
      </span>
    `).join("")}
  `;
  openBtn.disabled = selected.length < 2;
  openBtn.textContent = selected.length < 2 ? "Yana 1 ta tanlang" : `Taqqoslash (${selected.length})`;

  itemsBox.querySelectorAll("[data-remove-compare]").forEach((btn) => {
    btn.addEventListener("click", () => toggleCompare(Number(btn.dataset.removeCompare)));
  });
}

function toggleCompare(countryId) {
  const idx = compareIds.indexOf(countryId);
  if (idx >= 0) {
    compareIds.splice(idx, 1);
  } else {
    if (compareIds.length >= 3) {
      showToast("Bir vaqtda eng ko‘pi bilan 3 ta davlatni taqqoslash mumkin.");
      return;
    }
    compareIds.push(countryId);
  }
  persistCompare();
  renderCompareDock();
  renderCountries();
  if (activeCountry && activeCountry.id === countryId) {
    updateModalToolButtons();
  }
}

function toggleFavorite(countryId) {
  if (favoritesSet.has(countryId)) {
    favoritesSet.delete(countryId);
  } else {
    favoritesSet.add(countryId);
  }
  persistFavorites();
  updateProgressBanner();
  renderCountries();
  if (activeCountry && activeCountry.id === countryId) {
    updateModalToolButtons();
  }
}

function renderHeaderActions() {
  const box = document.getElementById("topActions");
  const botUrl = window.WA_CONFIG ? window.WA_CONFIG.getTelegramBotUrl() : "https://t.me/world_academy_bot";
  const sharedBtns = `
    <a class="btn wa-btn-compact tg-btn hide-md" data-tg-bot href="${botUrl}" target="_blank" rel="noopener noreferrer">Telegram Bot</a>
    <button class="btn btn-outline wa-btn-compact" type="button" data-download-site="header" title="World Academy saytini yuklab olish"><span class="wa-btn-dl-label">Yuklab olish</span></button>
  `;
  if (currentUser) {
    box.innerHTML = `
      ${sharedBtns}
      <button class="btn btn-outline wa-btn-compact" id="openStatsBtn" type="button">${esc(currentUser.name)}</button>
      <button class="btn btn-ghost wa-btn-compact" id="logoutBtn" type="button">Chiqish</button>
      <button class="menu-btn" id="menuBtn" type="button" aria-label="Menyu" aria-controls="mainNav" aria-expanded="false">≡</button>
    `;
    document.getElementById("openStatsBtn").addEventListener("click", openStatsModal);
    document.getElementById("logoutBtn").addEventListener("click", async () => {
      await api("/api/logout", { method: "POST" }).catch(() => {});
      if (window.sendToTelegram) window.sendToTelegram("auth_logout", { login: currentUser?.email || "user" });
      localStorage.removeItem(STORAGE_KEYS.user);
      currentUser = null;
      loadLocalProgress();
      updateProgressBanner();
      renderHeaderActions();
      renderCountries();
      showToast("Hisobdan chiqdingiz.");
    });
  } else {
    box.innerHTML = `
      ${sharedBtns}
      <button class="btn btn-ghost wa-btn-compact" id="loginOpen" type="button">Kirish</button>
      <button class="btn btn-primary wa-btn-compact" id="registerOpen" type="button">Boshlash</button>
      <button class="menu-btn" id="menuBtn" type="button" aria-label="Menyu" aria-controls="mainNav" aria-expanded="false">≡</button>
    `;
    document.getElementById("loginOpen").addEventListener("click", () => openAuth("login"));
    document.getElementById("registerOpen").addEventListener("click", () => openAuth("register"));
  }
  if (window.WA_UI) {
    window.WA_UI.bindBotLinks();
    window.WA_UI.bindDownloadButtons();
    if (window.WA_UI.bindSettingsButtons) window.WA_UI.bindSettingsButtons();
  }
  const menuBtn = document.getElementById("menuBtn");
  const nav = document.getElementById("mainNav");
  if (menuBtn && nav) {
    menuBtn.onclick = () => {
      const isOpen = nav.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", String(isOpen));
    };
  }
}

async function loadSession() {
  try {
    const { user } = await api("/api/me");
    currentUser = user;
    if (user) {
      const rows = await api("/api/progress");
      progressMap = new Map(rows.map((r) => [Number(r.country_id), r]));
    } else {
      loadLocalProgress();
    }
  } catch {
    try {
      const savedUser = JSON.parse(localStorage.getItem(STORAGE_KEYS.user) || "null");
      currentUser = savedUser;
    } catch {
      currentUser = null;
    }
    loadLocalProgress();
  }
  updateProgressBanner();
  renderHeaderActions();
  renderCountries();
  renderCompareDock();
}

async function loadCountries() {
  if (window.WA_STORE) {
    countries = window.WA_STORE.getAllCountries();
  } else {
    const base = [...FALLBACK_COUNTRIES];
    const custom = getCustomCountries().map((c, i) => ({
      ...enrichCountry(c, base.length + i),
      isCustom: true
    }));
    countries = [...base, ...custom];
  }
  updateProgressBanner();
  renderCountries();
  renderCompareDock();
}

function filteredCountries() {
  const q = searchInput.value.trim().toLowerCase();
  const region = regionFilter.value;
  const status = statusFilter.value;
  const sortBy = sortFilter.value;

  const list = countries.filter((c) => {
    const hay = `${c.name} ${c.uzName} ${c.capital} ${c.region} ${c.description}`.toLowerCase();
    const okQ = !q || hay.includes(q);
    const okR = !region || c.region === region || c.region.includes(region);
    const isDone = Boolean(progressMap.get(c.id)?.completed);
    const okS =
      status === "all" ||
      (status === "done" && isDone) ||
      (status === "todo" && !isDone) ||
      (status === "fav" && favoritesSet.has(c.id));
    return okQ && okR && okS;
  });

  list.sort((a, b) => {
    if (sortBy === "name_desc") return b.name.localeCompare(a.name);
    if (sortBy === "score") {
      const sa = Number(progressMap.get(a.id)?.score) || 0;
      const sb = Number(progressMap.get(b.id)?.score) || 0;
      return sb - sa || a.name.localeCompare(b.name);
    }
    if (sortBy === "region") return a.region.localeCompare(b.region) || a.name.localeCompare(b.name);
    return a.name.localeCompare(b.name);
  });

  return list;
}

function renderCountries() {
  countryGrid.classList.toggle("line-view", viewMode === "line");
  document.querySelectorAll("#viewToggle button").forEach((b) => {
    b.classList.toggle("active", b.dataset.view === viewMode);
  });
  const list = filteredCountries();
  resultCount.textContent = `${list.length} ta davlat`;
  const slice = list.slice(0, visibleLimit);

  showMoreBtn.style.display = list.length > visibleLimit ? "inline-flex" : "none";
  showAllBtn.style.display = list.length > visibleLimit ? "inline-flex" : "none";
  showAllBtn.textContent = `Barchasini ko‘rsatish (${list.length})`;

  if (!slice.length) {
    countryGrid.innerHTML = `
      <div style="grid-column:1/-1;text-align:center;color:var(--text-muted);padding:2.5rem;">
        <div>Mos davlat topilmadi. Filtrni o‘zgartirib ko‘ring.</div>
        <button class="btn btn-outline btn-sm" id="resetFiltersBtn" type="button" style="margin-top:0.85rem;">↺ Filtrlarni tozalash</button>
      </div>
    `;
    document.getElementById("resetFiltersBtn").addEventListener("click", () => {
      searchInput.value = "";
      regionFilter.value = "";
      statusFilter.value = "all";
      sortFilter.value = "name";
      visibleLimit = 24;
      syncRegionPills();
      updateProgressBanner();
      renderCountries();
    });
    return;
  }

  countryGrid.innerHTML = slice.map((c) => {
    const p = progressMap.get(c.id);
    const done = Boolean(p && p.completed);
    const isFav = favoritesSet.has(c.id);
    const isCmp = compareIds.includes(c.id);
    return `
      <article class="country-card ${isCmp ? "selected-compare" : ""}" data-id="${c.id}" tabindex="0" aria-label="${esc(c.uzName || c.name)} darsini ochish">
        <div>
          <div class="country-top">
            <span class="badge ${done ? "done" : ""}">${done ? "✓ Yakunlangan" : esc(c.region)}</span>
            <div class="card-top-right">
              <span>#${c.id}</span>
              <button class="fav-btn ${isFav ? "active" : ""}" type="button" data-fav="${c.id}" aria-label="Sevimlilarga qo‘shish">${isFav ? "" : ""}</button>
            </div>
          </div>
          <div class="country-title-row">
            ${renderFlag(c, "md")}
            <div>
              <h3>${esc(c.name)}</h3>
              ${c.uzName && c.uzName !== c.name ? `<div class="country-uz">${esc(c.uzName)}</div>` : ""}
            </div>
          </div>
          <div class="country-capital">Poytaxt: ${esc(c.capital)}</div>
          <div class="country-greeting-line" title="Mahalliy salom"> ${esc(c.greeting)}</div>
        </div>
        <p class="country-desc">${esc(c.description)}</p>
        <div class="country-foot">
          <span>${p?.score ? ` ${p.score} ball` : "7 savolli test"}</span>
          <button class="compare-chip ${isCmp ? "active" : ""}" type="button" data-compare="${c.id}">
            ${isCmp ? "✓ Taqqosda" : "+ Taqqoslash"}
          </button>
        </div>
      </article>
    `;
  }).join("");

  countryGrid.querySelectorAll(".country-card").forEach((card) => {
    card.addEventListener("click", (e) => {
      if (e.target.closest("[data-fav]") || e.target.closest("[data-compare]")) return;
      const c = countries.find((x) => x.id === Number(card.dataset.id));
      if (c) openCountryModal(c);
    });
    card.addEventListener("keydown", (e) => {
      if ((e.key === "Enter" || e.key === " ") && !e.target.closest("button, a, input, select")) {
        e.preventDefault();
        card.click();
      }
    });
  });

  countryGrid.querySelectorAll("[data-fav]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleFavorite(Number(btn.dataset.fav));
    });
  });

  countryGrid.querySelectorAll("[data-compare]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleCompare(Number(btn.dataset.compare));
    });
  });
}

function pickDistractors(country, prop, count = 3) {
  const pool = countries.filter((x) => x.id !== country.id && x[prop] !== country[prop]);
  const picked = [];
  for (let i = 0; i < pool.length && picked.length < count; i++) {
    const item = pool[(country.id * 11 + i * 17) % pool.length];
    if (!picked.some((p) => p[prop] === item[prop])) picked.push(item);
  }
  return picked;
}

function cleanTextForSpeech(text) {
  return String(text || "")
    .replace(/\([^)]*\)/g, " ")
    .replace(/[*_`#>•🇺🇿🇬🇧🇷🇺🇹🇷]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function stopSpeaking() {
  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

function pickBestVoice(lang) {
  if (!("speechSynthesis" in window)) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  if (!voices.length) return null;
  const target = String(lang || "en-US").toLowerCase();
  const base = target.split("-")[0];
  return (
    voices.find((v) => v.lang.toLowerCase() === target) ||
    voices.find((v) => v.lang.toLowerCase().startsWith(base)) ||
    null
  );
}

function speakPhrase(text, lang = "en-US", rate = 1, callbacks = {}) {
  if (!("speechSynthesis" in window)) {
    showToast("Brauzeringiz ovozli talaffuzni qo‘llab-quvvatlamaydi.");
    callbacks.onEnd?.();
    return;
  }
  window.speechSynthesis.cancel();
  const clean = cleanTextForSpeech(text);
  if (!clean) {
    callbacks.onEnd?.();
    return;
  }
  const utter = new SpeechSynthesisUtterance(clean);
  utter.lang = lang || "en-US";
  const matchedVoice = pickBestVoice(utter.lang);
  if (matchedVoice) utter.voice = matchedVoice;
  utter.rate = rate;
  utter.onstart = () => callbacks.onStart?.();
  utter.onend = () => callbacks.onEnd?.();
  utter.onerror = () => callbacks.onEnd?.();
  window.speechSynthesis.speak(utter);
}

function detectTextLanguage(text) {
  const value = String(text || "");
  if (/[а-яё]/i.test(value)) return "ru-RU";
  if (/(?:o['‘’ʻ]zbek|uzbek|grammatika|xatolar|yaxshilangan|yozuv|fikr)/i.test(value)) return "uz-UZ";
  return "en-US";
}

const clientPhotoCache = new Map();
const PHOTO_CACHE_TTL = 15 * 60 * 1000;
const photoScopes = new Map();

function cachePhoto(key, value, ttl = PHOTO_CACHE_TTL) {
  if (clientPhotoCache.size >= 300 && !clientPhotoCache.has(key)) {
    const oldestKey = clientPhotoCache.keys().next().value;
    if (oldestKey) clientPhotoCache.delete(oldestKey);
  }
  clientPhotoCache.set(key, { value, expiresAt: Date.now() + ttl });
}

function beginPhotoScope(name) {
  photoScopes.get(name)?.abort();
  const controller = new AbortController();
  photoScopes.set(name, controller);
  return controller;
}

function abortPhotoScopes() {
  for (const controller of photoScopes.values()) controller.abort();
  photoScopes.clear();
}

function makePlacePosterSvg(title, subtitle = "World Academy") {
  const safeT = String(title || "World Place").replace(/[<>&"']/g, "");
  const safeS = String(subtitle || "").replace(/[<>&"']/g, "");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450" viewBox="0 0 800 450"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#1e3a8a"/><stop offset="55%" stop-color="#0f172a"/><stop offset="100%" stop-color="#065f46"/></linearGradient></defs><rect width="800" height="450" fill="url(#g)"/><circle cx="660" cy="95" r="120" fill="rgba(59,130,246,0.22)"/><circle cx="150" cy="360" r="140" fill="rgba(16,185,129,0.18)"/><text x="50" y="215" fill="#f8fafc" font-family="Arial,sans-serif" font-size="36" font-weight="bold">${safeT}</text><text x="50" y="262" fill="#93c5fd" font-family="Arial,sans-serif" font-size="22">${safeS}</text></svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

async function fetchLivePhoto(query, fallbackLabel = "", signal) {
  const clean = String(query || "").trim();
  if (!clean) return { url: makePlacePosterSvg(fallbackLabel || "World Academy"), title: fallbackLabel, description: "" };
  const key = clean.toLowerCase();
  const cached = clientPhotoCache.get(key);
  if (cached && cached.expiresAt > Date.now()) return cached.value;
  if (cached) clientPhotoCache.delete(key);

  try {
    const r = await fetch(`/api/place-photo?q=${encodeURIComponent(clean)}`, { signal });
    if (r.ok) {
      const d = await r.json();
      if (d?.url) {
        cachePhoto(key, d);
        return d;
      }
    }
  } catch (error) {
    if (signal?.aborted) throw error;
  }

  try {
    const r = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(clean.replace(/\s+/g, "_"))}`, { signal });
    if (r.ok) {
      const d = await r.json();
      const img = d?.originalimage?.source || d?.thumbnail?.source;
      if (img) {
        const resObj = {
          title: d.title || clean,
          url: img,
          thumb: d.thumbnail?.source || img,
          description: d.description || ""
        };
        cachePhoto(key, resObj);
        return resObj;
      }
    }
  } catch (error) {
    if (signal?.aborted) throw error;
  }

  const fallback = { url: makePlacePosterSvg(fallbackLabel || clean, "World Academy Atlas"), title: fallbackLabel || clean, description: "" };
  cachePhoto(key, fallback, 60 * 1000);
  return fallback;
}

function bindPosterFallback(img, poster = img?.dataset.poster || img?.src) {
  if (!img) return;
  img.dataset.poster = poster;
  img.style.objectFit = "cover";
  img.onerror = () => {
    img.onerror = null;
    if (img.dataset.poster) img.src = img.dataset.poster;
  };
}

function openLightbox(title, src, desc = "") {
  if (!lightboxModal) return;
  document.getElementById("lightboxTitle").textContent = title || "Rasm";
  const image = document.getElementById("lightboxImg");
  bindPosterFallback(image, makePlacePosterSvg(title || "World Academy", desc || "World Academy"));
  image.src = src || image.dataset.poster;
  document.getElementById("lightboxDesc").textContent = desc || "";
  lightboxModal.classList.add("open");
}

function launchConfetti() {
  const canvas = document.getElementById("confettiCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const colors = ["#3b82f6", "#10b981", "#f59e0b", "#a855f7", "#ec4899", "#38bdf8"];
  const pieces = Array.from({ length: 85 }, () => ({
    x: Math.random() * canvas.width,
    y: -20 - Math.random() * 140,
    w: 7 + Math.random() * 6,
    h: 5 + Math.random() * 6,
    vx: (Math.random() - 0.5) * 5,
    vy: 3 + Math.random() * 5,
    rot: Math.random() * Math.PI * 2,
    vrot: (Math.random() - 0.5) * 0.25,
    color: colors[Math.floor(Math.random() * colors.length)]
  }));

  let frame = 0;
  function tick() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let alive = false;
    for (const p of pieces) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.08;
      p.rot += p.vrot;
      if (p.y < canvas.height + 20) alive = true;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
    frame += 1;
    if (alive && frame < 145) requestAnimationFrame(tick);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  requestAnimationFrame(tick);
}

async function callExternalAiChat(messages, opts = {}) {
  const customKey = (opts.apiKey || getCustomAiKey()).trim();
  const temperature = opts.temperature ?? 0.65;
  const maxTokens = opts.maxTokens ?? 1600;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs || 28000);

  try {
    // Agar foydalanuvchi shaxsiy kalit kiritmagan bo‘lsa, .env dagi GROQ_API_KEY ishlatadigan backendga murojaat qilamiz
    if (!customKey) {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          messages,
          model: opts.model || getSelectedGroqModel(),
          temperature,
          maxTokens
        })
      });
      const text = await res.text();
      let data = {};
      try {
        data = text ? JSON.parse(text) : {};
      } catch {}
      if (!res.ok) {
        throw new Error(data.error || `Server AI HTTP ${res.status}`);
      }
      const reply = String(data.reply || "").trim();
      if (!reply) throw new Error("AI bo‘sh javob qaytardi");
      const images = Array.isArray(data.images) ? data.images : [];
      return opts.withMeta ? { reply, images, model: data.model } : reply;
    }

    if (customKey.startsWith("AIza")) {
      const systemMsg = messages.find((m) => m.role === "system")?.content || "";
      const contents = messages
        .filter((m) => m.role !== "system")
        .map((m) => ({
          role: m.role === "assistant" ? "model" : "user",
          parts: [{ text: m.content }]
        }));
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(customKey)}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: systemMsg ? { parts: [{ text: systemMsg }] } : undefined,
          contents,
          generationConfig: { temperature, maxOutputTokens: maxTokens }
        })
      });
      if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
      const data = await res.json();
      const reply = data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join("").trim();
      if (!reply) throw new Error("Bo‘sh javob");
      return reply;
    }

    if (customKey.startsWith("gsk_")) {
      const preferred = opts.model || getSelectedGroqModel();
      const modelsToTry = [preferred, ...GROQ_FALLBACK_MODELS.filter((m) => m !== preferred)];
      let lastErr = null;
      for (const model of modelsToTry) {
        try {
          const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${customKey}`
            },
            signal: controller.signal,
            body: JSON.stringify({
              model,
              messages,
              temperature,
              max_tokens: maxTokens
            })
          });
          if (!res.ok) {
            lastErr = new Error(`Groq HTTP ${res.status}`);
            continue;
          }
          const data = await res.json();
          const reply = data?.choices?.[0]?.message?.content?.trim();
          if (reply) return reply;
        } catch (err) {
          lastErr = err;
          if (err?.name === "AbortError") throw err;
        }
      }
      throw lastErr || new Error("Groq API javob bermadi");
    }

    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${customKey}`
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: opts.model || "gpt-4o-mini",
        messages,
        temperature,
        max_tokens: maxTokens
      })
    });
    if (!res.ok) throw new Error(`OpenAI HTTP ${res.status}`);
    const data = await res.json();
    const reply = data?.choices?.[0]?.message?.content?.trim();
    if (!reply) throw new Error("Bo‘sh javob");
    return reply;
  } finally {
    clearTimeout(timer);
  }
}

function buildLocalWritingFeedback(text, promptObj) {
  const words = String(text || "").trim().split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const targetWords = promptObj?.targetWords || [];
  const lower = String(text || "").toLowerCase();
  const usedCount = targetWords.filter((w) => lower.includes(w.toLowerCase())).length;
  const hasPunct = /[.!?]/.test(text);
  const minW = promptObj?.minWords || 30;
  let score = Math.min(92, 42 + Math.round((Math.min(wordCount, minW) / minW) * 28) + usedCount * 5 + (hasPunct ? 8 : 0));
  if (wordCount < 10) score = 25;

  return ` Dastlabki tahlil (Lokal): ${score}/100 ball\n` +
    `• So‘zlar soni: ${wordCount} ta (tavsiya: kamida ${minW} ta)\n` +
    `• Tayanch so‘zlardan foydalanish: ${usedCount}/${targetWords.length} ta\n` +
    `• Maslahat: Gaplarni bosh harf bilan boshlang, bog‘lovchi so‘zlar (however, because, first of all) qo‘shing va barcha tayanch so‘zlarni ishlating.`;
}

async function evaluateWritingWithAi(text, promptObj, countryContext = null) {
  const clean = String(text || "").trim();
  const cNote = countryContext ? `Davlat konteksti: ${countryContext.uzName || countryContext.name} (${countryContext.capital}, tili: ${countryContext.lang}).` : "";
  const systemPrompt =
    `Sen tajribali til va IELTS Writing ustozisan. Foydalanuvchining yozgan matnini o‘zbek tilida tahlil qil.\n` +
    `Javobni aniq 4 bo‘limda ber:\n` +
    `1.  Ball: XX/100 (Daraja: A1/A2/B1/B2/C1)\n` +
    `2.  Xatolar va tuzatishlar (grammatika, imlo, so‘z tanlash)\n` +
    `3.  Yaxshilangan variant (matnning to‘g‘ri va chiroyli yozilgan versiyasi)\n` +
    `4.  Keyingi qadam uchun 2 ta qisqa tavsiya`;

  const userPrompt =
    `Mavzu: ${promptObj?.title || "Erkin yozish"}\n` +
    `Vazifa: ${promptObj?.instruction || ""}\n` +
    `Tavsiya etilgan so‘zlar: ${(promptObj?.targetWords || []).join(", ")}\n` +
    `${cNote}\n\n` +
    `Foydalanuvchi matni:\n"${clean}"`;

  try {
    return await callExternalAiChat(
      [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      { temperature: 0.4, maxTokens: 800 }
    );
  } catch {
    return `${buildLocalWritingFeedback(clean, promptObj)}\n\n(Izoh: Internet/API ulanmagani sababli lokal tekshiruv ko‘rsatildi)`;
  }
}

async function generateAiWordsList(topicOrCountry, speechLang = "en-US") {
  const prompt =
    `Return ONLY a valid JSON array of 8 useful vocabulary words/phrases to learn for: ${topicOrCountry}.\n` +
    `Each object MUST have exact keys: "word" (in target language), "pron" (latin pronunciation), "uz" (Uzbek meaning), "cat" (one of: Kundalik, Sayohat, Taom, Xarid, Madaniyat), "ex" (short example sentence).\n` +
    `No markdown fences, only JSON array.`;
  const raw = await callExternalAiChat(
    [
      { role: "system", content: "You are a precise language vocabulary JSON generator. Output valid JSON array only." },
      { role: "user", content: prompt }
    ],
    { temperature: 0.6, maxTokens: 850 }
  );
  const match = raw.match(/\[[\s\S]*\]/);
  if (!match) throw new Error("JSON topilmadi");
  const parsed = JSON.parse(match[0]);
  if (!Array.isArray(parsed)) throw new Error("Noto‘g‘ri format");
  return parsed
    .filter((x) => x && x.word && x.uz)
    .slice(0, 10)
    .map((x) => ({
      word: String(x.word).trim(),
      pron: String(x.pron || x.word).trim(),
      uz: String(x.uz).trim(),
      cat: String(x.cat || "Kundalik").trim(),
      ex: String(x.ex || "").trim(),
      lang: speechLang || "en-US",
      isAi: true
    }));
}

function buildCountryQuiz(country) {
  const capOpts = [country.capital, ...pickDistractors(country, "capital").map((d) => d.capital)].sort((a, b) => a.localeCompare(b));
  const regList = ["Osiyo", "Yevropa", "Afrika", "Shimoliy Amerika", "Janubiy Amerika", "Okeaniya"];
  const regOthers = regList.filter((r) => !country.region.includes(r)).slice(0, 3);
  const regOpts = [country.region, ...regOthers].sort((a, b) => a.localeCompare(b));
  const nameOpts = [country.uzName || country.name, ...pickDistractors(country, "name").map((d) => d.uzName || d.name)].sort((a, b) => a.localeCompare(b));
  const langOpts = [country.lang, ...pickDistractors(country, "lang").map((d) => d.lang)].sort((a, b) => a.localeCompare(b));
  const curOpts = [country.currency, ...pickDistractors(country, "currency").map((d) => d.currency)].sort((a, b) => a.localeCompare(b));
  const greetOpts = [country.greeting, ...pickDistractors(country, "greeting").map((d) => d.greeting)].sort((a, b) => a.localeCompare(b));

  return {
    index: 0,
    results: [],
    questions: [
      {
        question: `${country.uzName || country.name} davlatining poytaxti qaysi shahar?`,
        answer: country.capital,
        options: capOpts
      },
      {
        question: `${country.uzName || country.name} qaysi mintaqada joylashgan?`,
        answer: country.region,
        options: regOpts
      },
      {
        question: `${country.uzName || country.name} davlatida asosan qaysi tilda so‘zlashiladi?`,
        answer: country.lang,
        options: langOpts
      },
      {
        question: `${country.uzName || country.name} davlatining milliy valyutasi qaysi?`,
        answer: country.currency,
        options: curOpts
      },
      {
        question: `${country.uzName || country.name} davlatida odamlar qanday salomlashadi?`,
        answer: country.greeting,
        options: greetOpts
      },
      {
        question: `Qaysi davlatning poytaxti ${country.capital} shahri hisoblanadi?`,
        answer: country.uzName || country.name,
        options: nameOpts
      },
      {
        question: `Quyidagi tavsif qaysi davlatga tegishli? "${country.description}"`,
        answer: country.uzName || country.name,
        options: nameOpts
      }
    ]
  };
}

let countryVocabState = {
  cat: "Barchasi",
  search: "",
  view: "list",
  flashIdx: 0,
  flipped: false
};
let countryWritingState = {
  promptIdx: 0,
  drafts: {},
  feedback: {}
};

function renderTabPanel() {
  const panel = document.getElementById("tabPanel");
  if (!activeCountry) return;
  photoScopes.get("countryPlaces")?.abort();

  const seenTabs = new Set(readTabsObj[activeCountry.id] || []);
  if (activeTab !== "quiz") {
    seenTabs.add(activeTab);
    readTabsObj[activeCountry.id] = [...seenTabs];
    localStorage.setItem(STORAGE_KEYS.readTabs, JSON.stringify(readTabsObj));
  }

  document.querySelectorAll("#countryTabs button").forEach((b) => {
    const t = b.dataset.tab;
    b.classList.toggle("active", t === activeTab);
    const labels = {
      history: " Tarix",
      places: " Joylar",
      culture: " Madaniyat",
      nature: " Tabiat",
      vocab: " So‘zlar",
      writing: " Writing",
      speak: " Gapirish",
      quiz: " Bilim testi"
    };
    b.textContent = t !== "quiz" && seenTabs.has(t) ? `${labels[t]} ✓` : labels[t];
  });

  if (activeTab === "places") {
    const c = activeCountry;
    const places = typeof getCountryPlaces === "function" ? getCountryPlaces(c) : [];
    panel.innerHTML = `
      <div class="country-places-grid">
        ${places.map((p, idx) => `
          <article class="place-card">
            <div class="place-thumb-wrap" data-cplace-zoom="${idx}">
              <img id="cplaceImg-${idx}" src="${makePlacePosterSvg(p.name, c.uzName || c.name)}" alt="${esc(p.name)}" loading="lazy" />
              <span class="place-thumb-badge">${esc(p.cat)}</span>
            </div>
            <div class="place-card-body">
              <h3>${esc(p.name)}</h3>
              <p>${esc(p.desc)}</p>
              <div class="place-card-actions">
                <button class="btn btn-outline btn-sm" type="button" data-cplace-zoom="${idx}">🖼️ Kattalashtirish</button>
                <button class="btn btn-primary btn-sm" type="button" data-cplace-ai="${idx}"> AI Batafsil</button>
              </div>
            </div>
          </article>
        `).join("")}
      </div>
    `;
    const photoController = beginPhotoScope("countryPlaces");
    panel.querySelectorAll(".place-thumb-wrap img").forEach((img) => bindPosterFallback(img));

    places.forEach(async (p, idx) => {
      let photo;
      try {
        photo = await fetchLivePhoto(p.wikiTitle, p.name, photoController.signal);
      } catch {
        return;
      }
      const imgEl = document.getElementById(`cplaceImg-${idx}`);
      if (!photoController.signal.aborted && imgEl?.isConnected && photo?.url) imgEl.src = photo.url;
    });

    panel.querySelectorAll("[data-cplace-zoom]").forEach((el) => {
      el.addEventListener("click", async () => {
        const p = places[Number(el.dataset.cplaceZoom)];
        if (!p) return;
        const photo = await fetchLivePhoto(p.wikiTitle, p.name);
        openLightbox(p.name, photo.url, p.desc);
      });
    });

    panel.querySelectorAll("[data-cplace-ai]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const p = places[Number(btn.dataset.cplaceAi)];
        if (!p || !window.openAiWithPrompt) return;
        window.openAiWithPrompt(`${p.name} (${c.uzName || c.name}) haqida juda batafsil tarix, qiziqarli faktlar va rasmlari bilan ma’lumot ber.`, c);
      });
    });
    return;
  }

  if (activeTab === "vocab") {
    const c = activeCountry;
    const allWords = typeof getCountryVocabulary === "function" ? getCountryVocabulary(c) : [];
    const learnedSet = getLearnedWordsSet();
    const cats = ["Barchasi", ...new Set(allWords.map((w) => w.cat).filter(Boolean))];
    if (!cats.includes(countryVocabState.cat)) countryVocabState.cat = "Barchasi";

    const filtered = allWords.filter((w) => {
      const catOk = countryVocabState.cat === "Barchasi" || w.cat === countryVocabState.cat;
      const q = countryVocabState.search.trim().toLowerCase();
      const qOk = !q || `${w.word} ${w.uz} ${w.pron} ${w.ex || ""}`.toLowerCase().includes(q);
      return catOk && qOk;
    });

    const learnedHere = allWords.filter((w) => learnedSet.has(`${c.id}:${w.word}`)).length;

    panel.innerHTML = `
      <div class="vocab-toolbar">
        <input id="cVocabSearch" class="vocab-search" type="search" value="${esc(countryVocabState.search)}" placeholder="So‘z yoki tarjima qidirish..." />
        <button class="btn btn-outline btn-sm" id="cVocabViewBtn" type="button">
          ${countryVocabState.view === "flash" ? "📋 Ro‘yxat ko‘rinishi" : " Kartochka rejimi"}
        </button>
        <button class="btn btn-primary btn-sm" id="cAiGenWordsBtn" type="button"> AI +8 yangi so‘z</button>
        <span style="font-size:0.78rem;color:var(--accent);font-weight:700;">O‘rganildi: ${learnedHere}/${allWords.length}</span>
      </div>
      <div class="vocab-cats">
        ${cats.map((cat) => `<button type="button" class="vocab-cat-btn ${countryVocabState.cat === cat ? "active" : ""}" data-cvcat="${esc(cat)}">${esc(cat)}</button>`).join("")}
      </div>
      <div id="cVocabContent"></div>
    `;

    const contentBox = document.getElementById("cVocabContent");
    if (!filtered.length) {
      contentBox.innerHTML = `<div style="color:var(--text-muted);padding:1rem 0;">Mos so‘z topilmadi.</div>`;
    } else if (countryVocabState.view === "flash") {
      if (countryVocabState.flashIdx >= filtered.length) countryVocabState.flashIdx = 0;
      const item = filtered[countryVocabState.flashIdx];
      const wordKey = `${c.id}:${item.word}`;
      const isLearned = learnedSet.has(wordKey);
      contentBox.innerHTML = `
        <div class="flashcard-wrap">
          <div style="font-size:0.8rem;color:var(--text-muted);">Kartochka ${countryVocabState.flashIdx + 1} / ${filtered.length} • Aylantirish uchun bosing</div>
          <div class="flashcard" id="cFlashcard">
            ${countryVocabState.flipped ? `
              <div>
                <div class="flashcard-meaning">${esc(item.uz)}</div>
                <div style="font-size:0.88rem;color:var(--text-soft);margin-bottom:0.4rem;">${esc(item.word)} (${esc(item.pron)})</div>
                <div style="font-size:0.8rem;color:var(--text-muted);">${esc(item.ex || "")}</div>
              </div>
            ` : `
              <div>
                <div class="vocab-tag" style="display:inline-block;margin-bottom:0.5rem;">${esc(item.cat)}</div>
                <div class="flashcard-word">${esc(item.word)}</div>
                <div class="vocab-pron">${esc(item.pron)}</div>
                <div style="font-size:0.75rem;color:var(--text-muted);margin-top:0.5rem;">Tarjimani ko‘rish uchun bosing ↻</div>
              </div>
            `}
          </div>
          <div style="display:flex;gap:0.5rem;flex-wrap:wrap;justify-content:center;">
            <button class="btn btn-outline btn-sm" id="cFlashPrev" type="button">← Oldingi</button>
            <button class="btn btn-primary btn-sm" id="cFlashSpeak" type="button"> Tinglash</button>
            <button class="btn btn-outline btn-sm" id="cFlashSlow" type="button">🐢 Sekin</button>
            <button class="btn ${isLearned ? "btn-success" : "btn-outline"} btn-sm" id="cFlashLearn" type="button">${isLearned ? "✓ O‘rgandim" : "✓ Belgilash (+15)"}</button>
            <button class="btn btn-outline btn-sm" id="cFlashNext" type="button">Keyingi →</button>
          </div>
        </div>
      `;
      document.getElementById("cFlashcard").addEventListener("click", () => {
        countryVocabState.flipped = !countryVocabState.flipped;
        renderTabPanel();
      });
      document.getElementById("cFlashSpeak").addEventListener("click", () => speakPhrase(item.word, item.lang || c.speechLang, 0.95));
      document.getElementById("cFlashSlow").addEventListener("click", () => speakPhrase(item.word, item.lang || c.speechLang, 0.7));
      document.getElementById("cFlashPrev").addEventListener("click", () => {
        countryVocabState.flashIdx = (countryVocabState.flashIdx - 1 + filtered.length) % filtered.length;
        countryVocabState.flipped = false;
        renderTabPanel();
      });
      document.getElementById("cFlashNext").addEventListener("click", () => {
        countryVocabState.flashIdx = (countryVocabState.flashIdx + 1) % filtered.length;
        countryVocabState.flipped = false;
        renderTabPanel();
      });
      document.getElementById("cFlashLearn").addEventListener("click", async () => {
        const set = getLearnedWordsSet();
        if (set.has(wordKey)) set.delete(wordKey);
        else {
          set.add(wordKey);
          await saveProgress(c.id, false, (progressMap.get(c.id)?.score || 0) + 15);
          showToast(`"${item.word}" o‘rganildi! +15 ball`, "success");
        }
        saveLearnedWordsSet(set);
        renderTabPanel();
      });
    } else {
      contentBox.innerHTML = `
        <div class="vocab-grid">
          ${filtered.map((item, idx) => {
            const wordKey = `${c.id}:${item.word}`;
            const isLearned = learnedSet.has(wordKey);
            return `
              <div class="vocab-card ${isLearned ? "learned" : ""}">
                <div class="vocab-top">
                  <div>
                    <div class="vocab-word">${esc(item.word)}</div>
                    <div class="vocab-pron">${esc(item.pron)}</div>
                  </div>
                  <span class="vocab-tag">${item.isAi ? " AI" : esc(item.cat)}</span>
                </div>
                <div class="vocab-uz">${esc(item.uz)}</div>
                ${item.ex ? `<div class="vocab-ex">${esc(item.ex)}</div>` : ""}
                <div class="vocab-actions">
                  <div style="display:flex;gap:0.3rem;">
                    <button class="btn btn-ghost btn-sm" type="button" data-vspeak="${idx}" title="Tinglash"></button>
                    <button class="btn btn-ghost btn-sm" type="button" data-vslow="${idx}" title="Sekin">🐢</button>
                  </div>
                  <button class="btn ${isLearned ? "btn-success" : "btn-outline"} btn-sm" type="button" data-vlearn="${idx}">
                    ${isLearned ? "✓ O‘rgandim" : "+ O‘rganish"}
                  </button>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      `;
      contentBox.querySelectorAll("[data-vspeak]").forEach((b) => {
        b.addEventListener("click", () => {
          const item = filtered[Number(b.dataset.vspeak)];
          if (item) speakPhrase(item.word, item.lang || c.speechLang, 0.96);
        });
      });
      contentBox.querySelectorAll("[data-vslow]").forEach((b) => {
        b.addEventListener("click", () => {
          const item = filtered[Number(b.dataset.vslow)];
          if (item) speakPhrase(item.word, item.lang || c.speechLang, 0.7);
        });
      });
      contentBox.querySelectorAll("[data-vlearn]").forEach((b) => {
        b.addEventListener("click", async () => {
          const item = filtered[Number(b.dataset.vlearn)];
          if (!item) return;
          const wordKey = `${c.id}:${item.word}`;
          const set = getLearnedWordsSet();
          if (set.has(wordKey)) {
            set.delete(wordKey);
          } else {
            set.add(wordKey);
            await saveProgress(c.id, false, (progressMap.get(c.id)?.score || 0) + 15);
            showToast(`"${item.word}" o‘rganildi! +15 ball`, "success");
          }
          saveLearnedWordsSet(set);
          renderTabPanel();
        });
      });
    }

    document.getElementById("cVocabSearch").addEventListener("input", (e) => {
      countryVocabState.search = e.target.value;
      countryVocabState.flashIdx = 0;
      renderTabPanel();
      const el = document.getElementById("cVocabSearch");
      if (el) {
        el.focus();
        el.setSelectionRange(el.value.length, el.value.length);
      }
    });
    document.getElementById("cVocabViewBtn").addEventListener("click", () => {
      countryVocabState.view = countryVocabState.view === "list" ? "flash" : "list";
      countryVocabState.flipped = false;
      renderTabPanel();
    });
    panel.querySelectorAll("[data-cvcat]").forEach((b) => {
      b.addEventListener("click", () => {
        countryVocabState.cat = b.dataset.cvcat;
        countryVocabState.flashIdx = 0;
        countryVocabState.flipped = false;
        renderTabPanel();
      });
    });
    document.getElementById("cAiGenWordsBtn").addEventListener("click", async (e) => {
      const btn = e.currentTarget;
      btn.disabled = true;
      btn.textContent = " Yaratilmoqda...";
      try {
        const newWords = await generateAiWordsList(
          `${c.name} (${c.uzName}) — language: ${c.lang}, capital: ${c.capital}`,
          c.speechLang
        );
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.aiWords) || "{}");
        const existing = Array.isArray(saved[c.id]) ? saved[c.id] : [];
        saved[c.id] = [...newWords, ...existing].slice(0, 40);
        localStorage.setItem(STORAGE_KEYS.aiWords, JSON.stringify(saved));
        showToast(`${c.uzName || c.name} uchun +${newWords.length} ta yangi AI so‘z qo‘shildi!`, "success");
        renderTabPanel();
      } catch {
        showToast("AI so‘z yaratishda xatolik yuz berdi. Internetni tekshiring.");
        btn.disabled = false;
        btn.textContent = " AI +8 yangi so‘z";
      }
    });
    return;
  }

  if (activeTab === "writing") {
    const c = activeCountry;
    const prompts = typeof getCountryWritingPrompts === "function" ? getCountryWritingPrompts(c) : [];
    if (countryWritingState.promptIdx >= prompts.length) countryWritingState.promptIdx = 0;
    const promptObj = prompts[countryWritingState.promptIdx];
    const draftKey = `${c.id}:${promptObj.id}`;
    const currentText = countryWritingState.drafts[draftKey] ?? "";
    const feedbackText = countryWritingState.feedback[draftKey] ?? "";
    const words = currentText.trim().split(/\s+/).filter(Boolean);
    const lowerText = currentText.toLowerCase();

    panel.innerHTML = `
      <div class="writing-box">
        <div class="writing-prompts">
          ${prompts.map((p, i) => `
            <button type="button" class="writing-prompt-pill ${i === countryWritingState.promptIdx ? "active" : ""}" data-cwprompt="${i}">
              ${esc(p.level)} • ${esc(p.title)}
            </button>
          `).join("")}
        </div>
        <div class="writing-task-card">
          <div style="font-size:0.88rem;font-weight:700;">${esc(promptObj.title)}</div>
          <div style="font-size:0.83rem;color:var(--text-soft);">${esc(promptObj.instruction)}</div>
          <div class="writing-target-words">
            <span style="font-size:0.75rem;color:var(--text-muted);">Tayanch so‘zlar:</span>
            ${promptObj.targetWords.map((tw) => {
              const used = tw && lowerText.includes(tw.toLowerCase());
              return `<span class="writing-chip ${used ? "used" : ""}">${used ? "✓ " : ""}${esc(tw)}</span>`;
            }).join("")}
          </div>
        </div>
        <textarea id="cWritingTextarea" class="writing-textarea" placeholder="Matningizni shu yerga yozing...">${esc(currentText)}</textarea>
        <div class="writing-meta-bar">
          <span id="cWritingWordCount">So‘zlar: <strong>${words.length}</strong> / ${promptObj.minWords}+ tavsiya</span>
          <div style="display:flex;gap:0.45rem;flex-wrap:wrap;">
            <button class="btn btn-ghost btn-sm" id="cWritingStarterBtn" type="button"> Boshlash matni</button>
            <button class="btn btn-outline btn-sm" id="cWritingSampleBtn" type="button"> AI Namuna</button>
            <button class="btn btn-primary btn-sm" id="cWritingCheckBtn" type="button"> AI Tekshirish (Groq)</button>
          </div>
        </div>
        ${feedbackText ? `<div class="writing-feedback" id="cWritingFeedback">${esc(feedbackText)}</div>` : `<div id="cWritingFeedback"></div>`}
      </div>
    `;

    panel.querySelectorAll("[data-cwprompt]").forEach((b) => {
      b.addEventListener("click", () => {
        countryWritingState.promptIdx = Number(b.dataset.cwprompt);
        renderTabPanel();
      });
    });

    const textarea = document.getElementById("cWritingTextarea");
    textarea.addEventListener("input", () => {
      countryWritingState.drafts[draftKey] = textarea.value;
      const wc = textarea.value.trim().split(/\s+/).filter(Boolean).length;
      const wcEl = document.getElementById("cWritingWordCount");
      if (wcEl) wcEl.innerHTML = `So‘zlar: <strong>${wc}</strong> / ${promptObj.minWords}+ tavsiya`;
      const low = textarea.value.toLowerCase();
      panel.querySelectorAll(".writing-chip").forEach((chip, idx) => {
        const tw = promptObj.targetWords[idx] || "";
        const used = tw && low.includes(tw.toLowerCase());
        chip.classList.toggle("used", used);
        chip.textContent = `${used ? "✓ " : ""}${tw}`;
      });
    });

    document.getElementById("cWritingStarterBtn").addEventListener("click", () => {
      textarea.value = promptObj.starter;
      countryWritingState.drafts[draftKey] = promptObj.starter;
      textarea.dispatchEvent(new Event("input"));
      textarea.focus();
    });

    document.getElementById("cWritingSampleBtn").addEventListener("click", async (e) => {
      const btn = e.currentTarget;
      btn.disabled = true;
      btn.textContent = " Yozilmoqda...";
      try {
        const sample = await callExternalAiChat([
          { role: "system", content: "You are a helpful language tutor. Write a clean, natural sample response (60-90 words) matching the prompt, followed by 2 short Uzbek tips." },
          { role: "user", content: `Prompt: ${promptObj.title}\nTask: ${promptObj.instruction}\nInclude words: ${promptObj.targetWords.join(", ")}` }
        ]);
        countryWritingState.feedback[draftKey] = ` AI Namuna:\n\n${sample}`;
        renderTabPanel();
      } catch {
        showToast("Namuna yaratishda xatolik yuz berdi.");
        btn.disabled = false;
        btn.textContent = " AI Namuna";
      }
    });

    document.getElementById("cWritingCheckBtn").addEventListener("click", async (e) => {
      const val = textarea.value.trim();
      if (val.length < 15) {
        showToast("Tekshirish uchun kamida 1-2 ta gap yozing.");
        return;
      }
      const btn = e.currentTarget;
      btn.disabled = true;
      btn.textContent = " Tekshirilmoqda...";
      const fb = await evaluateWritingWithAi(val, promptObj, c);
      countryWritingState.feedback[draftKey] = fb;
      saveWritingLog({ title: promptObj.title, country: c.uzName || c.name, words: val.split(/\s+/).length });
      await saveProgress(c.id, false, (progressMap.get(c.id)?.score || 0) + 50);
      showToast("Writing tekshirildi! +50 ball", "success");
      renderTabPanel();
    });
    return;
  }

  if (activeTab === "speak") {
    const c = activeCountry;
    const hasMic = Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
    panel.innerHTML = `
      <div class="speak-box">
        <div class="speak-hero">
          <div>
            <div style="font-size:0.75rem;text-transform:uppercase;letter-spacing:0.08em;color:var(--text-muted);">Mahalliy salomlashish</div>
            <div class="speak-phrase">${esc(c.greeting)}</div>
            <div class="speak-pron">Talaffuz: ${esc(c.pronunciation)}</div>
          </div>
          <div style="display:flex;gap:0.45rem;flex-wrap:wrap;">
            <button class="btn btn-primary btn-sm" id="speakPlayBtn" type="button"> Tinglash</button>
            <button class="btn btn-outline btn-sm" id="speakSlowBtn" type="button">🐢 Sekin</button>
          </div>
        </div>
        <div class="speak-phrases-grid">
          <div class="fact-pill" style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;">
            <div><small>Rahmat</small><strong>${esc(c.thanks)}</strong></div>
            <button class="btn btn-ghost btn-sm" id="speakThanksBtn" type="button"></button>
          </div>
          <div class="fact-pill" style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;">
            <div><small>Xayr</small><strong>${esc(c.bye)}</strong></div>
            <button class="btn btn-ghost btn-sm" id="speakByeBtn" type="button"></button>
          </div>
        </div>
        <div class="mic-status">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:0.65rem;flex-wrap:wrap;">
            <div>
              <strong> Gapirishga tayyorgarlik mashqi</strong>
              <div style="color:var(--text-muted);font-size:0.8rem;">Salomni baland ovozda talaffuz qiling (${esc(c.speechLang)})</div>
            </div>
            <div style="display:flex;gap:0.45rem;flex-wrap:wrap;">
              ${hasMic ? `<button class="btn btn-success btn-sm" id="micPracticeBtn" type="button"> Gapirib ko‘rish</button>` : ""}
              <button class="btn btn-outline btn-sm" id="speakWithAiBtn" type="button"> AI bilan ovozli mashq</button>
              <button class="btn btn-outline btn-sm" id="selfSpeakDoneBtn" type="button">✓ Mashq qildim (+40 ball)</button>
            </div>
          </div>
          <div id="micResult" style="margin-top:0.55rem;color:var(--text-muted);"></div>
        </div>
      </div>
    `;

    document.getElementById("speakPlayBtn").addEventListener("click", () => speakPhrase(c.greeting, c.speechLang, 1));
    document.getElementById("speakSlowBtn").addEventListener("click", () => speakPhrase(c.greeting, c.speechLang, 0.72));
    document.getElementById("speakThanksBtn").addEventListener("click", () => speakPhrase(c.thanks, c.speechLang, 0.95));
    document.getElementById("speakByeBtn").addEventListener("click", () => speakPhrase(c.bye, c.speechLang, 0.95));
    document.getElementById("speakWithAiBtn").addEventListener("click", () => {
      if (window.openAiVoiceForCountry) window.openAiVoiceForCountry(c);
    });
    document.getElementById("selfSpeakDoneBtn").addEventListener("click", async () => {
      await saveProgress(c.id, false, 40);
      showToast(`${c.uzName || c.name} salomini mashq qildingiz! +40 ball`, "success");
    });

    const micBtn = document.getElementById("micPracticeBtn");
    if (micBtn) {
      micBtn.addEventListener("click", () => {
        const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        const rec = new SR();
        rec.lang = c.speechLang || "en-US";
        rec.interimResults = false;
        const out = document.getElementById("micResult");
        out.style.color = "var(--primary)";
        out.textContent = "Tinglanmoqda... Salom so‘zini ayting!";
        micBtn.disabled = true;

        rec.onresult = async (ev) => {
          const heard = ev.results?.[0]?.[0]?.transcript || "";
          const norm = (s) => s.toLowerCase().replace(/[^a-z0-9\u0400-\u04FF]+/gi, " ").trim();
          const targetWord = norm(c.greeting.replace(/\([^)]*\)/g, "")).split(" ")[0];
          const ok = heard && targetWord && norm(heard).includes(targetWord.slice(0, Math.min(3, targetWord.length)));
          out.style.color = ok ? "var(--accent)" : "var(--warn)";
          out.textContent = `Eshitildi: "${heard}". ${ok ? "Ajoyib talaffuz! +60 ball qo‘shildi." : "Yana bir bor urinib ko‘ring yoki sekin tinglang."}`;
          if (ok) await saveProgress(c.id, false, 60);
          micBtn.disabled = false;
        };
        rec.onerror = () => {
          out.style.color = "var(--danger-text)";
          out.textContent = "Mikrofonga ruxsat berilmadi yoki ovoz aniqlanmadi.";
          micBtn.disabled = false;
        };
        rec.onend = () => { micBtn.disabled = false; };
        rec.start();
      });
    }
    return;
  }

  if (activeTab === "quiz") {
    if (!countryQuizState || countryQuizState.countryId !== activeCountry.id) {
      countryQuizState = { countryId: activeCountry.id, ...buildCountryQuiz(activeCountry) };
    }
    const qs = countryQuizState;
    if (qs.index >= qs.questions.length) {
      const correctCount = qs.results.filter(Boolean).length;
      const earned = Math.max(15, Math.round((correctCount / qs.questions.length) * 100));
      panel.innerHTML = `
        <div style="text-align:center;padding:0.5rem 0;">
          <div style="font-size:2rem;margin-bottom:0.35rem;">${correctCount >= 4 ? "" : ""}</div>
          <h3 style="margin-bottom:0.35rem;">Test yakunlandi: ${correctCount} / ${qs.questions.length} to‘g‘ri!</h3>
          <p style="color:var(--text-muted);margin-bottom:1rem;">Siz ushbu davlat bo‘yicha <strong>+${earned} ball</strong> oldingiz.</p>
          <button class="btn btn-outline btn-sm" id="retryCountryQuiz" type="button">↻ Qayta yechish</button>
        </div>
      `;
      document.getElementById("retryCountryQuiz").addEventListener("click", () => {
        countryQuizState = { countryId: activeCountry.id, ...buildCountryQuiz(activeCountry) };
        renderTabPanel();
      });
      return;
    }

    const q = qs.questions[qs.index];
    panel.innerHTML = `
      <div class="quiz-step-bar">
        <span>Savol ${qs.index + 1} / ${qs.questions.length}</span>
        <div class="quiz-dots">
          ${qs.questions.map((_, i) => {
            const cls = i < qs.results.length ? (qs.results[i] ? "ok" : "bad") : (i === qs.index ? "current" : "");
            return `<span class="quiz-dot ${cls}"></span>`;
          }).join("")}
        </div>
      </div>
      <div style="font-weight:700;">${esc(q.question)}</div>
      <div class="quiz-options">
        ${q.options.map((opt) => `
          <button class="quiz-opt" type="button" data-ans="${esc(opt)}">${esc(opt)}</button>
        `).join("")}
      </div>
      <div id="quizFeedback" style="margin-top:0.8rem;font-size:0.9rem;font-weight:600;"></div>
    `;

    panel.querySelectorAll(".quiz-opt").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const chosen = btn.dataset.ans;
        const fb = document.getElementById("quizFeedback");
        const isCorrect = chosen === q.answer;
        panel.querySelectorAll(".quiz-opt").forEach((x) => (x.disabled = true));
        qs.results.push(isCorrect);

        if (isCorrect) {
          btn.classList.add("correct");
          fb.style.color = "var(--accent)";
          fb.textContent = "To‘g‘ri javob!";
        } else {
          btn.classList.add("wrong");
          panel.querySelectorAll(".quiz-opt").forEach((x) => {
            if (x.dataset.ans === q.answer) x.classList.add("correct");
          });
          fb.style.color = "var(--danger-text)";
          fb.textContent = `Noto‘g‘ri. To‘g‘ri javob: ${q.answer}`;
        }

        if (qs.index + 1 >= qs.questions.length) {
          const correctCount = qs.results.filter(Boolean).length;
          const earned = Math.max(15, Math.round((correctCount / qs.questions.length) * 100));
          await saveProgress(activeCountry.id, correctCount >= 4, earned);
        }

        setTimeout(() => {
          if (activeCountry && activeCountry.id === qs.countryId && activeTab === "quiz") {
            qs.index += 1;
            renderTabPanel();
          }
        }, 780);
      });
    });
    return;
  }

  const text = activeCountry[activeTab] || activeCountry.description;
  panel.innerHTML = `<p style="line-height:1.7;">${esc(text)}</p>`;
}

function updateModalToolButtons() {
  if (!activeCountry) return;
  const favBtn = document.getElementById("modalFavBtn");
  const cmpBtn = document.getElementById("modalCompareBtn");
  const isFav = favoritesSet.has(activeCountry.id);
  const isCmp = compareIds.includes(activeCountry.id);
  favBtn.textContent = isFav ? " Sevimlida" : " Sevimli";
  favBtn.classList.toggle("active", isFav);
  cmpBtn.textContent = isCmp ? "✓ Taqqosda" : " Taqqoslash";
  cmpBtn.classList.toggle("active", isCmp);
}

function openCountryModal(country) {
  photoScopes.get("countryPlaces")?.abort();
  photoScopes.get("countryBanner")?.abort();
  activeCountry = country;
  activeTab = "history";
  countryQuizState = null;

  document.getElementById("mFlag").innerHTML = renderFlag(country, "lg");
  document.getElementById("mRegion").textContent = country.region;
  document.getElementById("mName").textContent =
    country.uzName && country.uzName !== country.name ? `${country.name} (${country.uzName})` : country.name;
  document.getElementById("mCapital").textContent = `Poytaxt: ${country.capital}`;
  document.getElementById("mGreetingBar").innerHTML = `
    <span class="country-greeting-line" style="font-size:0.84rem;padding:0.25rem 0.65rem;">
       Salomi: <strong>${esc(country.greeting)}</strong> (${esc(country.pronunciation)})
      <button type="button" id="mQuickSpeakBtn" style="background:none;border:none;color:inherit;cursor:pointer;font-size:0.95rem;margin-left:4px;" title="Tinglash"></button>
    </span>
  `;
  document.getElementById("mQuickSpeakBtn").addEventListener("click", () => {
    speakPhrase(country.greeting, country.speechLang, 0.95);
  });
  document.getElementById("mDesc").textContent = country.description;

  const photoBanner = document.getElementById("mPhotoBanner");
  if (photoBanner) {
    const capTitle = `${country.capital} — ${country.uzName || country.name}`;
    const poster = makePlacePosterSvg(country.capital, country.uzName || country.name);
    photoBanner.innerHTML = `
      <img id="mBannerImg" src="${poster}" data-poster="${poster}" alt="${esc(capTitle)}" />
      <div class="country-photo-overlay">
        <div>
          <strong> ${esc(capTitle)}</strong>
          <div style="font-size:0.75rem;color:#cbd5e1;">Haqiqiy shahar manzarasi • Bosib kattalashtiring</div>
        </div>
        <div style="display:flex;gap:0.4rem;">
          <button class="btn btn-outline btn-sm" id="mBannerPlacesBtn" type="button" style="background:rgba(7,11,20,0.65);color:#fff;"> Joylar</button>
          <button class="btn btn-primary btn-sm" id="mBannerAiBtn" type="button"> AI + Rasm</button>
        </div>
      </div>
    `;
    const bannerImg = document.getElementById("mBannerImg");
    bindPosterFallback(bannerImg, poster);
    bannerImg?.addEventListener("click", () => openLightbox(capTitle, bannerImg.src, country.description));
    document.getElementById("mBannerPlacesBtn")?.addEventListener("click", () => {
      activeTab = "places";
      renderTabPanel();
    });
    document.getElementById("mBannerAiBtn")?.addEventListener("click", () => {
      if (window.openAiWithPrompt) {
        window.openAiWithPrompt(`${country.uzName || country.name} va poytaxti ${country.capital} haqida rasmlari bilan juda batafsil ma’lumot ber.`, country);
      }
    });
    const placesList = typeof getCountryPlaces === "function" ? getCountryPlaces(country) : [];
    const primaryQuery = placesList[0]?.wikiTitle || country.capital;
    const bannerController = beginPhotoScope("countryBanner");
    fetchLivePhoto(primaryQuery, capTitle, bannerController.signal).then((photo) => {
      if (!bannerController.signal.aborted && activeCountry?.id === country.id && bannerImg?.isConnected && photo?.url) {
        bannerImg.src = photo.url;
      }
    }).catch(() => {});
  }

  document.getElementById("mFacts").innerHTML = `
    <div class="fact-pill"><small>Til</small><strong>${esc(country.lang)}</strong></div>
    <div class="fact-pill"><small>Valyuta</small><strong>${esc(country.currency)}</strong></div>
    <div class="fact-pill"><small>Koordinata</small><strong>${country.lat.toFixed(1)}°, ${country.lon.toFixed(1)}°</strong></div>
  `;

  const idx = countries.findIndex((c) => c.id === country.id);
  document.getElementById("modalIndexLabel").textContent = `${idx + 1} / ${countries.length}`;

  const done = Boolean(progressMap.get(country.id)?.completed);
  const completeBtn = document.getElementById("completeBtn");
  completeBtn.textContent = done ? "Yakunlangan ✓" : "Darsni yakunlash (+100 ball) ✓";

  document.getElementById("lockedBox").style.display = currentUser ? "none" : "block";
  updateModalToolButtons();
  renderTabPanel();
  countryModal.classList.add("open");
}

async function saveProgress(countryId, completed, score) {
  const prev = progressMap.get(countryId) || { country_id: countryId, completed: 0, score: 0 };
  const nextRow = {
    country_id: countryId,
    completed: completed || prev.completed ? 1 : 0,
    score: Math.max(Number(prev.score) || 0, score)
  };
  progressMap.set(countryId, nextRow);
  persistLocalProgress();
  updateProgressBanner();
  renderCountries();

  if (activeCountry && activeCountry.id === countryId) {
    const isDone = Boolean(nextRow.completed);
    document.getElementById("completeBtn").textContent = isDone
      ? "Yakunlangan ✓"
      : "Darsni yakunlash (+100 ball) ✓";
  }

  if (completed && !prev.completed) {
    launchConfetti();
  }

  if (currentUser) {
    try {
      await api("/api/progress", {
        method: "POST",
        body: JSON.stringify({
          countryId,
          completed: Boolean(nextRow.completed),
          score: nextRow.score,
          learnedWords: getLearnedWordsSet().size,
          writingCount: getWritingLogs().length
        })
      });
    } catch {
      // Local storage already persisted seamlessly
    }
  }
}

async function openStatsModal() {
  if (!currentUser) return openAuth("login");
  const total = countries.length || 108;
  const completed = [...progressMap.values()].filter((p) => p.completed).length;
  const totalScore = [...progressMap.values()].reduce((a, b) => a + (Number(b.score) || 0), 0);
  const subText = currentUser.hasAccess !== false ? "Faol (Sinov)" : "Tugagan";

  const learnedWordsCount = getLearnedWordsSet().size;
  const writingCount = getWritingLogs().length;

  document.getElementById("statsTitle").textContent = `${currentUser.name} — Statistika`;
  document.getElementById("statsGrid").innerHTML = `
    <div class="stat-box"><strong>${completed}/${total}</strong><span>Yakunlangan davlat</span></div>
    <div class="stat-box"><strong>${totalScore}</strong><span>Jami ball</span></div>
    <div class="stat-box"><strong>${learnedWordsCount}</strong><span>O‘rganilgan so‘z</span></div>
    <div class="stat-box"><strong>${writingCount}</strong><span>Writing mashqlari</span></div>
    <div class="stat-box"><strong>${subText}</strong><span>Obuna holati</span></div>
  `;

  const regions = ["Osiyo", "Yevropa", "Afrika", "Shimoliy Amerika", "Janubiy Amerika", "Okeaniya"];
  document.getElementById("regionStatsBox").innerHTML = `
    <div style="font-size:0.84rem;color:var(--text-muted);margin-bottom:0.5rem;">Mintaqalar bo‘yicha natija:</div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:0.5rem;">
      ${regions.map((r) => {
        const group = countries.filter((c) => c.region.includes(r));
        const doneCount = group.filter((c) => progressMap.get(c.id)?.completed).length;
        return `<div class="fact-pill"><small>${esc(r)}</small><strong>${doneCount} / ${group.length}</strong></div>`;
      }).join("")}
    </div>
  `;

  const bestQuiz = Number(localStorage.getItem(STORAGE_KEYS.bestQuiz) || "0");
  const achievements = [
    { icon: "", title: "Birinchi qadam", desc: "1+ davlat yakunlash", ok: completed >= 1 },
    { icon: "🧭", title: "Kashfiyotchi", desc: "5+ davlat yakunlash", ok: completed >= 5 },
    { icon: "", title: "Dunyo eksperti", desc: "25+ davlat yakunlash", ok: completed >= 25 },
    { icon: "", title: "Viktorina ustasi", desc: "Tezkor testda 8+/10", ok: bestQuiz >= 8 },
    { icon: "", title: "Kolleksioner", desc: "5+ sevimli davlat", ok: favoritesSet.size >= 5 }
  ];
  document.getElementById("achievementsBox").innerHTML = `
    <div style="font-size:0.84rem;color:var(--text-muted);margin-bottom:0.4rem;">Yutuqlar:</div>
    <div class="achievements-grid">
      ${achievements.map((a) => `
        <div class="ach-badge ${a.ok ? "unlocked" : ""}">
          <span style="font-size:1.3rem;">${a.icon}</span>
          <div><b>${esc(a.title)}</b><small>${esc(a.desc)}</small></div>
        </div>
      `).join("")}
    </div>
  `;

  const adminBox = document.getElementById("adminBox");
  adminBox.style.display = "none";
  try {
    const st = await api("/api/admin/stats");
    adminBox.style.display = "block";
    document.getElementById("adminStatsText").textContent =
      `Foydalanuvchilar: ${st.users} | Faol obunalar: ${st.activeSubscriptions} | Tushum: ${st.revenue} UZS`;
  } catch {}

  statsModal.classList.add("open");
}

function openCompareModal() {
  const selected = compareIds.map((id) => countries.find((c) => c.id === id)).filter(Boolean);
  if (selected.length < 2) {
    showToast("Taqqoslash uchun kamida 2 ta davlat tanlang.");
    return;
  }

  const rows = [
    ["Bayroq va nom", (c) => `<div style="margin-bottom:0.45rem;">${renderFlag(c, "lg")}</div><strong>${esc(c.name)}</strong><div style="font-size:0.82rem;color:var(--text-muted);">${esc(c.uzName)}</div>`],
    ["Poytaxt", (c) => esc(c.capital)],
    ["Mintaqa", (c) => esc(c.region)],
    ["Rasmiy til", (c) => esc(c.lang)],
    ["Valyuta", (c) => esc(c.currency)],
    ["Koordinata", (c) => `${c.lat.toFixed(1)}°, ${c.lon.toFixed(1)}°`],
    ["O‘quv holati", (c) => {
      const p = progressMap.get(c.id);
      return p?.completed ? `<span class="badge done">✓ ${p.score} ball</span>` : `<span class="badge">O‘rganilmagan</span>`;
    }],
    ["Qisqacha", (c) => `<span style="color:var(--text-soft);font-size:0.85rem;">${esc(c.description)}</span>`],
    ["Harakat", (c) => `<button class="btn btn-primary btn-sm" type="button" data-open-from-cmp="${c.id}">Darsni ochish</button>`]
  ];

  document.getElementById("compareTableWrap").innerHTML = `
    <table class="compare-table">
      <tbody>
        ${rows.map(([label, fn]) => `
          <tr>
            <th>${esc(label)}</th>
            ${selected.map((c) => `<td>${fn(c)}</td>`).join("")}
          </tr>
        `).join("")}
      </tbody>
    </table>
  `;

  compareModal.querySelectorAll("[data-open-from-cmp]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const c = countries.find((x) => x.id === Number(btn.dataset.openFromCmp));
      compareModal.classList.remove("open");
      if (c) openCountryModal(c);
    });
  });

  compareModal.classList.add("open");
}

function openGlobalQuizModal() {
  const best = Number(localStorage.getItem(STORAGE_KEYS.bestQuiz) || "0");
  document.getElementById("globalQuizBody").innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:0.75rem;flex-wrap:wrap;margin:0.5rem 0 0.75rem;">
      <p style="color:var(--text-muted);margin:0;">
        Rejim va savol sonini tanlang. Eng yaxshi natija: <strong style="color:var(--accent);">${best} ball</strong>
      </p>
      <select id="globalQuizCount" class="top-select" aria-label="Savollar soni">
        <option value="10">10 ta savol</option>
        <option value="20">20 ta savol</option>
        <option value="30">30 ta savol</option>
      </select>
    </div>
    <div class="mode-cards" style="grid-template-columns:repeat(auto-fit,minmax(160px,1fr));">
      <button class="mode-card" type="button" data-quiz-mode="capital">
        <div></div>
        <strong>Poytaxtlar</strong>
        <span>Davlat beriladi, poytaxtini toping</span>
      </button>
      <button class="mode-card" type="button" data-quiz-mode="flag">
        <div>🏳️</div>
        <strong>Bayroqlar</strong>
        <span>Bayroqqa qarab davlatni aniqlang</span>
      </button>
      <button class="mode-card" type="button" data-quiz-mode="greeting">
        <div></div>
        <strong>Salomlar</strong>
        <span>Davlatning salomlashish so‘zini toping</span>
      </button>
      <button class="mode-card" type="button" data-quiz-mode="lang">
        <div>💬</div>
        <strong>Til va Valyuta</strong>
        <span>Rasmiy til va milliy valyutalar testi</span>
      </button>
      <button class="mode-card" type="button" data-quiz-mode="mixed">
        <div>⚡</div>
        <strong>Aralash</strong>
        <span>Barcha yo‘nalishlardan savollar</span>
      </button>
    </div>
  `;
  document.querySelectorAll("[data-quiz-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const count = Number(document.getElementById("globalQuizCount")?.value || 10);
      startGlobalQuiz(btn.dataset.quizMode, count);
    });
  });
  globalQuizModal.classList.add("open");
}

function startGlobalQuiz(mode, count = 10) {
  const shuffled = [...countries].sort(() => Math.random() - 0.5).slice(0, Math.min(count, countries.length));
  const questions = shuffled.map((c, idx) => {
    const qType = mode === "mixed" ? ["capital", "flag", "region", "greeting", "lang"][idx % 5] : mode;
    if (qType === "flag") {
      const opts = [c.uzName || c.name, ...pickDistractors(c, "name").map((d) => d.uzName || d.name)].sort(() => Math.random() - 0.5);
      return {
        prompt: `Ushbu bayroq qaysi davlatga tegishli?`,
        heroCountry: c,
        inlineFlag: false,
        answer: c.uzName || c.name,
        options: opts,
        country: c
      };
    }
    if (qType === "greeting") {
      const opts = [c.greeting, ...pickDistractors(c, "greeting").map((d) => d.greeting)].sort(() => Math.random() - 0.5);
      return {
        prompt: `${c.uzName || c.name} davlatida qanday salomlashiladi?`,
        heroCountry: null,
        inlineFlag: true,
        answer: c.greeting,
        options: opts,
        country: c
      };
    }
    if (qType === "lang") {
      const useCurrency = idx % 2 === 1;
      if (useCurrency) {
        const opts = [c.currency, ...pickDistractors(c, "currency").map((d) => d.currency)].sort(() => Math.random() - 0.5);
        return {
          prompt: `${c.uzName || c.name} davlatining valyutasi qaysi?`,
          heroCountry: null,
          inlineFlag: true,
          answer: c.currency,
          options: opts,
          country: c
        };
      }
      const opts = [c.lang, ...pickDistractors(c, "lang").map((d) => d.lang)].sort(() => Math.random() - 0.5);
      return {
        prompt: `${c.uzName || countryNameFallback(c)} davlatining tili qaysi?`,
        heroCountry: null,
        inlineFlag: true,
        answer: c.lang,
        options: opts,
        country: c
      };
    }
    if (qType === "region") {
      const regs = ["Osiyo", "Yevropa", "Afrika", "Shimoliy Amerika", "Janubiy Amerika", "Okeaniya"];
      const opts = [c.region, ...regs.filter((r) => !c.region.includes(r)).slice(0, 3)].sort(() => Math.random() - 0.5);
      return {
        prompt: `${c.uzName || c.name} qaysi mintaqada joylashgan?`,
        heroCountry: null,
        inlineFlag: true,
        answer: c.region,
        options: opts,
        country: c
      };
    }
    const opts = [c.capital, ...pickDistractors(c, "capital").map((d) => d.capital)].sort(() => Math.random() - 0.5);
    return {
      prompt: `${c.uzName || c.name} davlatining poytaxti qaysi?`,
      heroCountry: null,
      inlineFlag: true,
      answer: c.capital,
      options: opts,
      country: c
    };
  });

  globalQuizState = { index: 0, score: 0, results: [], questions };
  renderGlobalQuizStep();
}

function countryNameFallback(c) {
  return c.uzName || c.name;
}

function renderGlobalQuizStep() {
  const body = document.getElementById("globalQuizBody");
  const st = globalQuizState;
  if (!st) return;

  if (st.index >= st.questions.length) {
    const prevBest = Number(localStorage.getItem(STORAGE_KEYS.bestQuiz) || "0");
    if (st.score > prevBest) localStorage.setItem(STORAGE_KEYS.bestQuiz, String(st.score));
    body.innerHTML = `
      <div class="tab-panel" style="text-align:center;margin-top:1rem;">
        <div style="font-size:2.4rem;margin-bottom:0.4rem;">${st.score >= 7 ? "" : ""}</div>
        <h3>Natija: ${st.score} / ${st.questions.length} to‘g‘ri!</h3>
        <p style="color:var(--text-muted);margin:0.5rem 0 1.1rem;">
          ${st.score >= 8 ? "Ajoyib geografik bilim!" : st.score >= 5 ? "Yaxshi natija, davom eting!" : "Davlatlar katalogini ko‘rib chiqib qayta urinib ko‘ring."}
        </p>
        <div style="display:flex;justify-content:center;gap:0.65rem;flex-wrap:wrap;">
          <button class="btn btn-primary" id="restartGlobalQuiz" type="button">↻ Yana o‘ynash</button>
          <button class="btn btn-outline" id="closeGlobalQuiz" type="button">Yopish</button>
        </div>
      </div>
    `;
    document.getElementById("restartGlobalQuiz").addEventListener("click", openGlobalQuizModal);
    document.getElementById("closeGlobalQuiz").addEventListener("click", () => globalQuizModal.classList.remove("open"));
    return;
  }

  const q = st.questions[st.index];
  body.innerHTML = `
    <div class="tab-panel" style="margin-top:1rem;">
      <div class="quiz-step-bar">
        <span>Savol ${st.index + 1} / ${st.questions.length}</span>
        <span>To‘g‘ri: <strong style="color:var(--accent);">${st.score}</strong></span>
      </div>
      ${q.heroCountry ? `<div style="display:flex;justify-content:center;margin:0.65rem 0 0.85rem;">${renderFlag(q.heroCountry, "xl", true)}</div>` : ""}
      <div style="font-weight:700;font-size:1.02rem;display:flex;align-items:center;gap:0.55rem;flex-wrap:wrap;">
        ${q.inlineFlag ? renderFlag(q.country, "sm") : ""}
        <span>${esc(q.prompt)}</span>
      </div>
      <div class="quiz-options">
        ${q.options.map((opt) => `<button class="quiz-opt" type="button" data-gopt="${esc(opt)}">${esc(opt)}</button>`).join("")}
      </div>
      <div id="globalQuizFb" style="margin-top:0.8rem;font-weight:600;font-size:0.9rem;"></div>
    </div>
  `;

  body.querySelectorAll("[data-gopt]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const chosen = btn.dataset.gopt;
      const fb = document.getElementById("globalQuizFb");
      body.querySelectorAll("[data-gopt]").forEach((x) => (x.disabled = true));
      if (chosen === q.answer) {
        btn.classList.add("correct");
        st.score += 1;
        fb.style.color = "var(--accent)";
        fb.textContent = "To‘g‘ri! +50 ball";
        await saveProgress(q.country.id, false, 50);
      } else {
        btn.classList.add("wrong");
        body.querySelectorAll("[data-gopt]").forEach((x) => {
          if (x.dataset.gopt === q.answer) x.classList.add("correct");
        });
        fb.style.color = "var(--danger-text)";
        fb.textContent = `To‘g‘ri javob: ${q.answer}`;
      }
      setTimeout(() => {
        if (globalQuizModal.classList.contains("open")) {
          st.index += 1;
          renderGlobalQuizStep();
        }
      }, 800);
    });
  });
}

function openAuth(mode = "register") {
  authMode = mode;
  authMessage.textContent = "";
  authForm.reset();
  const isReg = mode === "register";
  document.getElementById("authTitle").textContent = isReg ? "Hisob yaratish" : "Tizimga kirish";
  document.getElementById("nameWrap").style.display = isReg ? "grid" : "none";
  authForm.querySelector("[name=name]").required = isReg;
  document.getElementById("authSubmit").textContent = isReg ? "Hisob yaratish →" : "Kirish →";
  document.getElementById("switchText").textContent = isReg ? "Hisobingiz bormi?" : "Hisobingiz yo‘qmi?";
  document.getElementById("switchAuth").textContent = isReg ? "Kirish" : "Ro‘yxatdan o‘tish";
  authModal.classList.add("open");
}

authForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  authMessage.textContent = "";
  const payload = Object.fromEntries(new FormData(authForm).entries());
  try {
    const endpoint = authMode === "register" ? "/api/register" : "/api/login";
    await api(endpoint, { method: "POST", body: JSON.stringify(payload) });
    if (window.sendToTelegram) {
      window.sendToTelegram(authMode === "register" ? "auth_register" : "auth_login", {
        name: payload.name || "Foydalanuvchi",
        login: payload.email
      });
    }
    authModal.classList.remove("open");
    await loadSession();
    if (activeCountry) openCountryModal(activeCountry);
    showToast("Tizimga muvaffaqiyatli kirdingiz!", "success");
  } catch (err) {
    if (err.noBackend || err instanceof TypeError) {
      const displayName = (payload.name || payload.email.split("@")[0] || "Foydalanuvchi").trim();
      const localUser = { name: displayName, email: payload.email, hasAccess: true, local: true };
      localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(localUser));
      currentUser = localUser;
      if (window.sendToTelegram) {
        window.sendToTelegram(authMode === "register" ? "auth_register" : "auth_login", {
          name: displayName,
          login: payload.email,
          mode: "local"
        });
      }
      authModal.classList.remove("open");
      renderHeaderActions();
      if (activeCountry) openCountryModal(activeCountry);
      showToast(`Xush kelibsiz, ${displayName}! (Lokal rejim)`, "success");
    } else {
      authMessage.textContent = err.message;
    }
  }
});

document.getElementById("switchAuth").addEventListener("click", () => {
  openAuth(authMode === "register" ? "login" : "register");
});

document.querySelectorAll("#countryTabs button").forEach((btn) => {
  btn.addEventListener("click", () => {
    activeTab = btn.dataset.tab;
    renderTabPanel();
  });
});

document.getElementById("completeBtn").addEventListener("click", () => {
  if (activeCountry) {
    saveProgress(activeCountry.id, true, 100);
    showToast(`${activeCountry.uzName || activeCountry.name} yakunlandi! +100 ball`, "success");
  }
});

document.getElementById("modalFavBtn").addEventListener("click", () => {
  if (activeCountry) toggleFavorite(activeCountry.id);
});

document.getElementById("modalCompareBtn").addEventListener("click", () => {
  if (activeCountry) toggleCompare(activeCountry.id);
});

document.getElementById("prevCountryBtn").addEventListener("click", () => {
  if (!activeCountry) return;
  const idx = countries.findIndex((c) => c.id === activeCountry.id);
  const prev = countries[(idx - 1 + countries.length) % countries.length];
  if (prev) openCountryModal(prev);
});

document.getElementById("nextCountryBtn").addEventListener("click", () => {
  if (!activeCountry) return;
  const idx = countries.findIndex((c) => c.id === activeCountry.id);
  const next = countries[(idx + 1) % countries.length];
  if (next) openCountryModal(next);
});

document.getElementById("paymeBtn").addEventListener("click", () => {
  if (activeCountry && activeCountry.isPaid) {
    if (window.WA_TIMER) window.WA_TIMER.ensureTimer(activeCountry.id, activeCountry.timerMinutes || 45);
    window.location.href = `payment.html?country=${activeCountry.id}`;
    return;
  }
  countryModal.classList.remove("open");
  if (window.openSubscribeModal) window.openSubscribeModal("pass");
});

document.getElementById("lockedLoginBtn").addEventListener("click", () => {
  countryModal.classList.remove("open");
  openAuth("login");
});

["heroStart", "ctaStart", "priceFreeBtn"].forEach((id) => {
  const el = document.getElementById(id);
  if (el) {
    el.addEventListener("click", () => {
      if (currentUser) {
        document.getElementById("countries").scrollIntoView({ behavior: "smooth" });
      } else {
        openAuth("register");
      }
    });
  }
});

document.getElementById("randomCountryBtn").addEventListener("click", () => {
  const uncompleted = countries.filter((c) => !progressMap.get(c.id)?.completed);
  const pool = uncompleted.length ? uncompleted : countries;
  const pick = pool[Math.floor(Math.random() * pool.length)];
  if (pick) openCountryModal(pick);
});

document.getElementById("favFilterQuickBtn").addEventListener("click", () => {
  statusFilter.value = statusFilter.value === "fav" ? "all" : "fav";
  visibleLimit = 24;
  updateProgressBanner();
  renderCountries();
  document.getElementById("countries").scrollIntoView({ behavior: "smooth" });
});

document.getElementById("resetProgressBtn").addEventListener("click", () => {
  if (!progressMap.size) {
    showToast("Tozalanadigan natija hali yo‘q.");
    return;
  }
  if (confirm("Barcha saqlangan o‘quv natijalari tozalansinmi?")) {
    progressMap.clear();
    persistLocalProgress();
    updateProgressBanner();
    renderCountries();
    showToast("O‘quv jarayoni tozalandi.");
  }
});

document.getElementById("navQuizBtn").addEventListener("click", openGlobalQuizModal);
document.getElementById("heroQuizBtn").addEventListener("click", openGlobalQuizModal);
document.getElementById("navCompareBtn").addEventListener("click", openCompareModal);
document.getElementById("openCompareBtn").addEventListener("click", openCompareModal);
document.getElementById("clearCompareBtn").addEventListener("click", () => {
  compareIds = [];
  persistCompare();
  renderCompareDock();
  renderCountries();
});

function syncRegionPills() {
  const val = regionFilter.value;
  document.querySelectorAll("#regionPills .region-pill").forEach((pill) => {
    pill.classList.toggle("active", pill.dataset.regionPill === val);
  });
}

document.querySelectorAll("#regionPills .region-pill").forEach((pill) => {
  pill.addEventListener("click", () => {
    regionFilter.value = pill.dataset.regionPill;
    visibleLimit = 24;
    syncRegionPills();
    renderCountries();
  });
});

document.getElementById("copyStatsBtn").addEventListener("click", async () => {
  const completed = [...progressMap.values()].filter((p) => p.completed).length;
  const totalScore = [...progressMap.values()].reduce((a, b) => a + (Number(b.score) || 0), 0);
  const summary = `WORLD ACADEMY — ${currentUser?.name || "O‘quvchi"}: ${completed}/${countries.length} davlat, ${totalScore} ball (${getRank(completed)})`;
  try {
    await navigator.clipboard.writeText(summary);
    showToast("Natija nusxalandi!", "success");
  } catch {
    showToast(summary);
  }
});

function openAdminModal(tab = activeAdminTab) {
  activeAdminTab = tab;
  renderAdminPanel();
  adminModal.classList.add("open");
}

async function renderAdminPanel() {
  const authGate = document.getElementById("adminAuthGate");
  const authedWrap = document.getElementById("adminAuthedWrap");
  const isAdmin = currentUser && currentUser.role === "admin";

  if (!isAdmin) {
    if (authedWrap) authedWrap.style.display = "none";
    if (authGate) {
      authGate.style.display = "block";
      authGate.innerHTML = `
        <form class="admin-auth-card" id="adminGateLoginForm">
          <div style="font-size:1.8rem;">🛡️</div>
          <h3>Admin Panelga kirish</h3>
          <p style="font-size:0.86rem;color:var(--text-muted);margin:0;">
            Barcha qurilmalardan kirgan foydalanuvchilarni ko‘rish va boshqarish uchun Admin hisobingiz bilan kiring.
          </p>
          <label>
            Admin Email
            <input name="email" type="email" placeholder="Admin hisob emaili" autocomplete="username" required />
          </label>
          <label>
            Parol
            <input name="password" type="password" placeholder="Admin paroli" required />
          </label>
          <button class="btn btn-primary btn-full" type="submit">Admin sifatida kirish →</button>
          <div id="adminGateMsg" style="font-size:0.84rem;color:var(--danger-text);"></div>
        </form>
      `;
      document.getElementById("adminGateLoginForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = Object.fromEntries(new FormData(e.target).entries());
        const msgEl = document.getElementById("adminGateMsg");
        try {
          const data = await api("/api/login", {
            method: "POST",
            body: JSON.stringify({ email: fd.email, password: fd.password })
          });
          if (data?.user?.role !== "admin") {
            msgEl.textContent = "Bu hisob Admin huquqiga ega emas!";
            return;
          }
          currentUser = data.user;
          localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(currentUser));
          renderHeaderActions();
          showToast("Admin panelga xush kelibsiz!", "success");
          renderAdminPanel();
        } catch (err) {
          msgEl.textContent = err?.message || "Serverga ulanib bo‘lmadi (`node server.js` ni ishga tushiring).";
        }
      });
    }
    return;
  }

  if (authGate) authGate.style.display = "none";
  if (authedWrap) authedWrap.style.display = "block";

  const total = countries.length;
  const customCount = getCustomCountries().length;
  const completed = [...progressMap.values()].filter((p) => p.completed).length;
  const totalScore = [...progressMap.values()].reduce((a, b) => a + (Number(b.score) || 0), 0);
  let serverNote = "Lokal / Brauzer rejimi";
  let usersCount = currentUser ? 1 : 0;
  let serverStats = null;

  try {
    const st = await api("/api/admin/stats");
    serverStats = st;
    usersCount = st.users ?? usersCount;
    serverNote = `Server faol • Jami foydalanuvchi: ${usersCount} • Obunalar: ${st.activeSubscriptions || 0} • Tushum: ${st.revenue || 0} UZS`;
  } catch {}

  document.getElementById("adminKpis").innerHTML = `
    <div class="admin-kpi"><small>Jami foydalanuvchi</small><strong style="color:var(--primary);">${usersCount}</strong></div>
    <div class="admin-kpi"><small>Faol obunalar</small><strong style="color:var(--accent);">${serverStats?.activeSubscriptions ?? (currentUser ? 1 : 0)}</strong></div>
    <div class="admin-kpi"><small>Jami davlatlar</small><strong>${total} (+${customCount})</strong></div>
    <div class="admin-kpi"><small>Sizning natijangiz</small><strong>${completed} / ${totalScore} ball</strong></div>
  `;

  document.querySelectorAll("#adminTabs button").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.adminTab === activeAdminTab);
  });

  const body = document.getElementById("adminPanelBody");

  if (activeAdminTab === "users") {
    const list = serverStats?.usersList || [];
    const activity = serverStats?.activity || [];
    body.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;flex-wrap:wrap;margin-bottom:0.75rem;">
        <div style="font-size:0.86rem;color:var(--text-muted);">
          Barcha kompyuter va telefonlardan kirgan foydalanuvchilar (${list.length} ta):
        </div>
        <button class="btn btn-outline btn-sm" id="adminRefreshUsersBtn" type="button">↻ Yangilash</button>
      </div>
      <div class="admin-table-wrap">
        <table class="admin-table">
          <thead>
            <tr>
              <th>Ism & Email</th>
              <th>Rol / Reja</th>
              <th>Davlat / Ball</th>
              <th>So‘z / Writing</th>
              <th>Qurilma & IP</th>
              <th>Oxirgi kirish</th>
              <th>Boshqarish</th>
            </tr>
          </thead>
          <tbody>
            ${list.length ? list.map((u) => {
              const dt = u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString("uz-UZ") : "-";
              return `
                <tr>
                  <td>
                    <strong>${esc(u.name)}</strong>
                    <div style="font-size:0.76rem;color:var(--text-muted);">${esc(u.email)}</div>
                  </td>
                  <td>
                    <span class="badge ${u.role === "admin" ? "done" : ""}">${esc(u.role)}</span>
                    <div style="font-size:0.74rem;color:var(--text-muted);margin-top:2px;">${esc(u.plan)} • ${u.hasAccess ? "Faol" : "Cheklangan"}</div>
                  </td>
                  <td><strong>${u.completedCount}</strong> davlat<div style="font-size:0.75rem;color:var(--accent);">${u.totalScore} ball</div></td>
                  <td>${u.learnedWords} so‘z / ${u.writingCount} writing</td>
                  <td>${esc(u.device)}<div style="font-size:0.72rem;color:var(--text-muted);">${esc(u.lastIp)}</div></td>
                  <td style="font-size:0.75rem;color:var(--text-muted);">${esc(dt)}</td>
                  <td style="display:flex;gap:0.35rem;flex-wrap:wrap;">
                    <button class="btn btn-outline btn-sm" type="button" data-u-toggle="${u.id}" data-u-access="${u.hasAccess ? "1" : "0"}">
                      ${u.hasAccess ? "Cheklash" : "Yoqish"}
                    </button>
                    ${u.role !== "admin" ? `<button class="btn btn-ghost btn-sm" style="color:var(--danger-text);" type="button" data-u-del="${u.id}">O‘chirish</button>` : ""}
                  </td>
                </tr>
              `;
            }).join("") : `<tr><td colspan="7" style="color:var(--text-muted);">Hozircha foydalanuvchilar ro‘yxati bo‘sh.</td></tr>`}
          </tbody>
        </table>
      </div>
      ${activity.length ? `
        <div style="margin-top:1rem;">
          <h4 style="margin-bottom:0.45rem;">So‘nggi faollik jurnali</h4>
          <div style="display:grid;gap:0.35rem;max-height:170px;overflow-y:auto;">
            ${activity.map((a) => `
              <div class="fact-pill" style="display:flex;justify-content:space-between;gap:0.5rem;font-size:0.8rem;">
                <span>${esc(a.text)} <span style="color:var(--text-muted);">(${esc(a.email)})</span></span>
                <span style="color:var(--text-muted);white-space:nowrap;">${new Date(a.at).toLocaleTimeString("uz-UZ")}</span>
              </div>
            `).join("")}
          </div>
        </div>
      ` : ""}
    `;

    document.getElementById("adminRefreshUsersBtn")?.addEventListener("click", renderAdminPanel);
    body.querySelectorAll("[data-u-toggle]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const uid = Number(btn.dataset.uToggle);
        const cur = btn.dataset.uAccess === "1";
        await api("/api/admin/user-access", {
          method: "POST",
          body: JSON.stringify({ userId: uid, hasAccess: !cur })
        });
        showToast("Foydalanuvchi ruxsati yangilandi!", "success");
        renderAdminPanel();
      });
    });
    body.querySelectorAll("[data-u-del]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (!confirm("Ushbu foydalanuvchi o‘chirilsinmi?")) return;
        const uid = Number(btn.dataset.uDel);
        await api("/api/admin/user-access", {
          method: "POST",
          body: JSON.stringify({ userId: uid, action: "delete" })
        });
        showToast("Foydalanuvchi o‘chirildi.");
        renderAdminPanel();
      });
    });
    return;
  }

  if (activeAdminTab === "overview") {
    const regions = ["Osiyo", "Yevropa", "Afrika", "Shimoliy Amerika", "Janubiy Amerika", "Okeaniya"];
    const topCountries = [...progressMap.values()]
      .filter((p) => p.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 6)
      .map((p) => ({ c: countries.find((x) => x.id === Number(p.country_id)), p }))
      .filter((x) => x.c);

    body.innerHTML = `
      <div style="font-size:0.84rem;color:var(--text-muted);margin-bottom:0.85rem;">Holat: <strong style="color:var(--accent);">${esc(serverNote)}</strong></div>
      <div style="margin-bottom:1.2rem;">
        <h4 style="margin-bottom:0.6rem;">Mintaqalar bo‘yicha qamrov</h4>
        ${regions.map((r) => {
          const group = countries.filter((c) => c.region.includes(r));
          const doneCount = group.filter((c) => progressMap.get(c.id)?.completed).length;
          const pct = group.length ? Math.round((doneCount / group.length) * 100) : 0;
          return `
            <div class="region-bar-row">
              <span>${esc(r)}</span>
              <div class="region-bar-track"><div class="region-bar-fill" style="width:${pct}%"></div></div>
              <span style="text-align:right;color:var(--text-muted);">${doneCount}/${group.length}</span>
            </div>
          `;
        }).join("")}
      </div>
      <div>
        <h4 style="margin-bottom:0.5rem;">Eng yuqori ball to‘plangan davlatlar</h4>
        ${topCountries.length ? `
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:0.5rem;">
            ${topCountries.map(({ c, p }) => `
              <div class="fact-pill" style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;">
                <span style="display:flex;align-items:center;gap:0.45rem;">${renderFlag(c, "sm")} <strong>${esc(c.uzName || c.name)}</strong></span>
                <span class="badge done">${p.score} ball</span>
              </div>
            `).join("")}
          </div>
        ` : `<div style="color:var(--text-muted);font-size:0.86rem;">Hali ball to‘planmagan. Istalgan davlat darsini yakunlang.</div>`}
      </div>
    `;
    return;
  }

  if (activeAdminTab === "countries") {
    const filtered = countries.filter((c) => {
      const q = adminSearchQuery.trim().toLowerCase();
      return !q || `${c.name} ${c.uzName} ${c.capital} ${c.region}`.toLowerCase().includes(q);
    });

    body.innerHTML = `
      <form class="admin-form" id="adminAddCountryForm">
        <label>Nomi (EN) *<input name="name" placeholder="e.g. Norway" required /></label>
        <label>Nomi (UZ) *<input name="uzName" placeholder="Masalan: Norvegiya" required /></label>
        <label>ISO kodi (2 harf) *<input name="iso" maxlength="2" placeholder="UZ, FR, JP..." required /></label>
        <label>Poytaxt *<input name="capital" placeholder="Poytaxt shahri" required /></label>
        <label>Mintaqa *
          <select name="region" required>
            <option value="Osiyo">Osiyo</option>
            <option value="Yevropa">Yevropa</option>
            <option value="Afrika">Afrika</option>
            <option value="Shimoliy Amerika">Shimoliy Amerika</option>
            <option value="Janubiy Amerika">Janubiy Amerika</option>
            <option value="Okeaniya">Okeaniya</option>
          </select>
        </label>
        <label>Til *<input name="lang" placeholder="Masalan: O‘zbek tili" required /></label>
        <label>Valyuta *<input name="currency" placeholder="UZS, USD..." required /></label>
        <label>Kenglik (lat)<input name="lat" type="number" step="0.1" min="-90" max="90" value="41.3" required /></label>
        <label>Uzunlik (lon)<input name="lon" type="number" step="0.1" min="-180" max="180" value="69.2" required /></label>
        <label class="full">Tavsif *<input name="description" placeholder="Davlat haqida qisqacha ma’lumot..." required /></label>
        <div style="grid-column:1/-1;display:flex;gap:0.65rem;flex-wrap:wrap;align-items:center;">
          <button class="btn btn-primary btn-sm" type="submit">+ Yangi davlat qo‘shish</button>
          <input id="adminCountrySearch" type="search" value="${esc(adminSearchQuery)}" placeholder="Jadvaldan qidirish..." style="flex:1;min-width:190px;background:var(--surface);border:1px solid var(--border);color:var(--text);padding:0.48rem 0.75rem;border-radius:10px;font-family:inherit;font-size:0.84rem;" />
        </div>
      </form>
      <div class="admin-table-wrap">
        <table class="admin-table">
          <thead>
            <tr><th>#</th><th>Davlat</th><th>Poytaxt</th><th>Mintaqa</th><th>Harakat</th></tr>
          </thead>
          <tbody>
            ${filtered.slice(0, 60).map((c) => `
              <tr>
                <td>${c.id}</td>
                <td><span style="display:inline-flex;align-items:center;gap:0.45rem;">${renderFlag(c, "sm")} <strong>${esc(c.name)}</strong></span></td>
                <td>${esc(c.capital)}</td>
                <td>${esc(c.region)}</td>
                <td style="display:flex;gap:0.35rem;">
                  <button class="btn btn-outline btn-sm" type="button" data-admin-open="${c.id}">Ochish</button>
                  ${c.isCustom ? `<button class="btn btn-ghost btn-sm" style="color:var(--danger-text);" type="button" data-admin-del="${c.id}">O‘chirish</button>` : ""}
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;

    document.getElementById("adminAddCountryForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(e.target).entries());
      const iso = String(fd.iso || "").trim().toUpperCase();
      if (!/^[A-Z]{2}$/.test(iso)) {
        showToast("ISO kodi 2 ta lotin harfidan iborat bo‘lishi kerak (masalan: UZ).");
        return;
      }
      const nextId = countries.reduce((m, c) => Math.max(m, Number(c.id) || 0), 0) + 1;
      const newCountry = {
        id: nextId,
        name: fd.name.trim(),
        uzName: fd.uzName.trim(),
        flag: codeToFlag(iso),
        capital: fd.capital.trim(),
        region: fd.region,
        lat: Number(fd.lat) || 0,
        lon: Number(fd.lon) || 0,
        lang: fd.lang.trim(),
        currency: fd.currency.trim().toUpperCase(),
        description: fd.description.trim(),
        isCustom: true
      };
      const list = [...getCustomCountries(), newCountry];
      localStorage.setItem(STORAGE_KEYS.customCountries, JSON.stringify(list));
      const enrichedNew = enrichCountry(newCountry, countries.length);
      countries.push(enrichedNew);
      if (window.WA_FACTS) window.WA_FACTS.ensureCountryFacts(enrichedNew, true);
      if (window.sendToTelegram) {
        window.sendToTelegram("country_add", {
          id: newCountry.id,
          name: newCountry.uzName,
          capital: newCountry.capital,
          region: newCountry.region
        });
      }
      updateProgressBanner();
      renderCountries();
      renderAdminPanel();
      showToast(`${newCountry.uzName} katalogga qo‘shildi!`, "success");
    });

    document.getElementById("adminCountrySearch").addEventListener("input", (e) => {
      adminSearchQuery = e.target.value;
      renderAdminPanel();
      const inp = document.getElementById("adminCountrySearch");
      if (inp) {
        inp.focus();
        inp.setSelectionRange(inp.value.length, inp.value.length);
      }
    });

    body.querySelectorAll("[data-admin-open]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const c = countries.find((x) => x.id === Number(btn.dataset.adminOpen));
        adminModal.classList.remove("open");
        if (c) openCountryModal(c);
      });
    });

    body.querySelectorAll("[data-admin-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = Number(btn.dataset.adminDel);
        const target = countries.find((c) => c.id === id);
        if (window.WA_STORE) window.WA_STORE.deleteCountry(id);
        else {
          const nextCustom = getCustomCountries().filter((c) => c.id !== id);
          localStorage.setItem(STORAGE_KEYS.customCountries, JSON.stringify(nextCustom));
        }
        countries = countries.filter((c) => c.id !== id);
        compareIds = compareIds.filter((x) => x !== id);
        persistCompare();
        updateProgressBanner();
        renderCompareDock();
        renderCountries();
        renderAdminPanel();
        showToast(target ? `${target.uzName || target.name} o‘chirildi.` : "Qo‘shilgan davlat o‘chirildi.");
      });
    });
    return;
  }

  // settings tab
  body.innerHTML = `
    <div style="display:grid;gap:0.9rem;">
      <div class="tab-panel" style="margin-bottom:0;">
        <h4 style="margin-bottom:0.35rem;">Obuna va foydalanuvchi holati</h4>
        <p style="color:var(--text-muted);font-size:0.86rem;margin-bottom:0.75rem;">
          Joriy hisob: <strong>${esc(currentUser?.name || "Mehmon")}</strong> (${currentUser ? (currentUser.hasAccess !== false ? "Faol" : "Cheklangan") : "Tizimga kirilmagan"})
        </p>
        <div style="display:flex;gap:0.6rem;flex-wrap:wrap;">
          <button class="btn btn-primary btn-sm" id="adminToggleSubBtn" type="button">${currentUser?.hasAccess === false ? "Obunani faollashtirish" : "Obunani cheklash (Sinov)"}</button>
          <button class="btn btn-outline btn-sm" id="adminExportBtn" type="button">⬇ Ma’lumotlarni eksport (JSON)</button>
          <button class="btn btn-ghost btn-sm" id="adminClearCustomBtn" type="button" style="color:var(--danger-text);"> Qo‘shilgan davlatlarni tozalash</button>
        </div>
      </div>
    </div>
  `;

  document.getElementById("adminToggleSubBtn").addEventListener("click", () => {
    if (!currentUser) {
      adminModal.classList.remove("open");
      return openAuth("register");
    }
    currentUser.hasAccess = currentUser.hasAccess === false;
    localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(currentUser));
    renderAdminPanel();
    showToast("Obuna holati yangilandi.", "success");
  });

  document.getElementById("adminExportBtn").addEventListener("click", () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      user: currentUser,
      progress: [...progressMap.values()],
      favorites: [...favoritesSet],
      customCountries: getCustomCountries()
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "world-academy-backup.json";
    a.click();
    URL.revokeObjectURL(url);
    showToast("JSON zaxira nusxasi yuklab olindi!", "success");
  });

  document.getElementById("adminClearCustomBtn").addEventListener("click", () => {
    localStorage.removeItem(STORAGE_KEYS.customCountries);
    loadCountries().then(() => {
      renderAdminPanel();
      showToast("Qo‘shilgan davlatlar tozalandi.");
    });
  });
}

document.querySelectorAll("#adminTabs button").forEach((btn) => {
  btn.addEventListener("click", () => {
    activeAdminTab = btn.dataset.adminTab;
    renderAdminPanel();
  });
});

document.getElementById("navAdminBtn").addEventListener("click", () => openAdminModal("overview"));

document.querySelectorAll("#viewToggle button").forEach((btn) => {
  btn.addEventListener("click", () => {
    viewMode = btn.dataset.view;
    localStorage.setItem(STORAGE_KEYS.viewMode, viewMode);
    if (catalogScrollBox) catalogScrollBox.scrollTop = 0;
    renderCountries();
  });
});

const backToTopBtn = document.getElementById("backToTop");
window.addEventListener("scroll", () => {
  backToTopBtn.classList.toggle("visible", window.scrollY > 480);
}, { passive: true });
backToTopBtn.addEventListener("click", () => {
  window.scrollTo({ top: 0, behavior: "smooth" });
});

searchInput.addEventListener("input", debounce(() => {
  visibleLimit = 24;
  if (catalogScrollBox) catalogScrollBox.scrollTop = 0;
  renderCountries();
}));
regionFilter.addEventListener("change", () => {
  visibleLimit = 24;
  syncRegionPills();
  if (catalogScrollBox) catalogScrollBox.scrollTop = 0;
  renderCountries();
});
statusFilter.addEventListener("change", () => {
  visibleLimit = 24;
  updateProgressBanner();
  if (catalogScrollBox) catalogScrollBox.scrollTop = 0;
  renderCountries();
});
sortFilter.addEventListener("change", () => {
  visibleLimit = 24;
  if (catalogScrollBox) catalogScrollBox.scrollTop = 0;
  renderCountries();
});
showMoreBtn.addEventListener("click", () => {
  visibleLimit += 24;
  renderCountries();
});
showAllBtn.addEventListener("click", () => {
  visibleLimit = countries.length;
  renderCountries();
});

const ALL_MODALS = [authModal, countryModal, statsModal, compareModal, globalQuizModal, adminModal, aiModal, studioModal, subscribeModal, spotlightModal, lightboxModal].filter(Boolean);
const modalFocusReturn = new WeakMap();
const modalFocusObserver = new MutationObserver((records) => {
  for (const record of records) {
    const modal = record.target;
    const wasOpen = String(record.oldValue || "").split(/\s+/).includes("open");
    const isOpen = modal.classList.contains("open");
    if (!wasOpen && isOpen) {
      modalFocusReturn.set(modal, document.activeElement);
      setTimeout(() => {
        if (!modal.classList.contains("open")) return;
        const target = modal.querySelector("input:not([type='hidden']), button:not([disabled]), [tabindex]:not([tabindex='-1'])");
        (target || modal.querySelector(".modal"))?.focus();
      }, 0);
    } else if (wasOpen && !isOpen) {
      if (modal === countryModal) {
        photoScopes.get("countryPlaces")?.abort();
        photoScopes.get("countryBanner")?.abort();
      }
      const opener = modalFocusReturn.get(modal);
      modalFocusReturn.delete(modal);
      if (opener?.isConnected) opener.focus();
    }
  }
});
ALL_MODALS.forEach((modal) => modalFocusObserver.observe(modal, { attributes: true, attributeFilter: ["class"], attributeOldValue: true }));

function closeAllModals() {
  ALL_MODALS.forEach((m) => m.classList.remove("open"));
  abortPhotoScopes();
  if (window.stopAiVoiceEverything) window.stopAiVoiceEverything();
}

document.querySelectorAll("[data-close]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const parentModal = btn.closest(".modal-backdrop");
    if (parentModal) {
      parentModal.classList.remove("open");
      if (parentModal === aiModal && window.stopAiVoiceEverything) window.stopAiVoiceEverything();
    } else {
      closeAllModals();
    }
  });
});

ALL_MODALS.forEach((m) => {
  m.addEventListener("click", (e) => {
    if (e.target === m) {
      m.classList.remove("open");
      if (m === aiModal && window.stopAiVoiceEverything) window.stopAiVoiceEverything();
    }
  });
});

document.addEventListener("keydown", (e) => {
  const openModal = [...ALL_MODALS].reverse().find((modal) => modal.classList.contains("open"));
  if (e.key === "Tab" && openModal) {
    const focusable = [...openModal.querySelectorAll("a[href], button:not([disabled]), input:not([type='hidden']):not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])")]
      .filter((element) => element.getClientRects().length > 0);
    if (focusable.length) {
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && (document.activeElement === first || !openModal.contains(document.activeElement))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (document.activeElement === last || !openModal.contains(document.activeElement))) {
        e.preventDefault();
        first.focus();
      }
    }
    return;
  }
  if (e.key === "Escape") {
    if (openModal) {
      openModal.classList.remove("open");
      if (openModal === aiModal && window.stopAiVoiceEverything) window.stopAiVoiceEverything();
    }
  }
  if (countryModal.classList.contains("open") && activeCountry && !aiModal.classList.contains("open")) {
    if (e.key === "ArrowLeft") document.getElementById("prevCountryBtn").click();
    if (e.key === "ArrowRight") document.getElementById("nextCountryBtn").click();
  }
});

// Theme & Neon Controls
function applyTheme(theme) {
  const valid = ["midnight", "emerald", "royal", "light"].includes(theme) ? theme : "midnight";
  activeTheme = valid;
  if (valid === "midnight") {
    document.documentElement.removeAttribute("data-theme");
  } else {
    document.documentElement.setAttribute("data-theme", valid);
  }
  const sel = document.getElementById("themeSelect");
  if (sel) sel.value = valid;
  localStorage.setItem(STORAGE_KEYS.theme, valid);
}

function applyNeon(enabled) {
  neonEnabled = Boolean(enabled);
  document.body.classList.toggle("no-neon", !neonEnabled);
  const btn = document.getElementById("neonToggleBtn");
  if (btn) {
    btn.classList.toggle("active", neonEnabled);
    btn.setAttribute("aria-pressed", String(neonEnabled));
    btn.textContent = neonEnabled ? " Neon" : "○ Neon";
  }
  localStorage.setItem(STORAGE_KEYS.neon, neonEnabled ? "on" : "off");
}

document.getElementById("themeSelect")?.addEventListener("change", (e) => {
  applyTheme(e.target.value);
  const names = { midnight: "Midnight", emerald: "Emerald", royal: "Royal", light: "Yorug‘" };
  showToast(`Ko‘rinish: ${names[activeTheme] || activeTheme}`);
});

document.getElementById("neonToggleBtn")?.addEventListener("click", () => {
  applyNeon(!neonEnabled);
  showToast(neonEnabled ? "Neon effekti yoqildi." : "Neon effekti o‘chirildi.");
});

applyTheme(activeTheme);
applyNeon(neonEnabled);

// Close mobile nav drawer when selecting an item
document.querySelectorAll("#mainNav a, #mainNav button").forEach((el) => {
  el.addEventListener("click", () => {
    document.getElementById("mainNav")?.classList.remove("open");
    document.getElementById("menuBtn")?.setAttribute("aria-expanded", "false");
    document.querySelectorAll("#mainNav .nav-dropdown[open]").forEach((dropdown) => {
      dropdown.open = false;
    });
  });
});

// AI Ustoz Assistant + World Teacher + Voice Conversation
(function initAiUstoz() {
  const messagesBox = document.getElementById("aiMessages");
  const aiForm = document.getElementById("aiForm");
  const aiInput = document.getElementById("aiInput");
  const apiKeyInput = document.getElementById("aiApiKeyInput");
  const modelSelect = document.getElementById("aiModelSelect");
  const saveKeyBtn = document.getElementById("aiSaveKeyBtn");
  const resetKeyBtn = document.getElementById("aiResetKeyBtn");
  const clearChatBtn = document.getElementById("aiClearChatBtn");
  const providerBadge = document.getElementById("aiProviderBadge");
  const micBtn = document.getElementById("aiMicBtn");
  const voiceCallBtn = document.getElementById("aiVoiceCallBtn");
  const autoSpeakBtn = document.getElementById("aiAutoSpeakBtn");
  const voiceLangSelect = document.getElementById("aiVoiceLangSelect");
  const voiceStage = document.getElementById("aiVoiceStage");
  const voiceOrb = document.getElementById("aiVoiceOrb");
  const voiceStatusTitle = document.getElementById("aiVoiceStatusTitle");
  const voiceTranscript = document.getElementById("aiVoiceTranscript");
  const voiceListenNowBtn = document.getElementById("aiVoiceListenNowBtn");
  const voiceStopAllBtn = document.getElementById("aiVoiceStopAllBtn");

  let aiPendingQuiz = null;
  let aiBusy = false;
  let aiMode = "tutor";
  let autoSpeakEnabled = true;
  let voiceCallActive = false;
  let activeRecognition = null;
  let isListening = false;

  if (apiKeyInput) {
    apiKeyInput.value = localStorage.getItem(STORAGE_KEYS.aiKey) || "";
  }
  if (modelSelect) {
    modelSelect.value = getSelectedGroqModel();
  }

  function updateProviderBadge() {
    if (!providerBadge) return;
    const customKey = getCustomAiKey();
    const m = getSelectedGroqModel();
    const shortModel = m.includes("3.3") ? "Standard" : m.includes("3.1") ? "Fast" : "Pro";

    if (customKey) {
      if (customKey.startsWith("gsk_")) providerBadge.textContent = ` World Teacher • ${shortModel}`;
      else if (customKey.startsWith("AIza")) providerBadge.textContent = " Gemini AI faol";
      else providerBadge.textContent = " OpenAI API faol";
      return;
    }

    if (serverAiStatus.checked) {
      if (serverAiStatus.ok && serverAiStatus.configured) {
        providerBadge.textContent = ` World Teacher • ${shortModel}`;
      } else {
        providerBadge.textContent = " Lokal AI (Server: node server.js)";
      }
    } else {
      providerBadge.textContent = ` World Teacher • ${shortModel}`;
    }
  }

  async function refreshServerHealth() {
    try {
      const res = await fetch("/api/health");
      if (!res.ok) throw new Error("No server");
      const data = await res.json();
      serverAiStatus = {
        checked: true,
        ok: Boolean(data.ok),
        configured: Boolean(data.configured),
        model: data.model || DEFAULT_GROQ_MODEL
      };
    } catch {
      serverAiStatus = { checked: true, ok: false, configured: false, model: DEFAULT_GROQ_MODEL };
    }
    updateProviderBadge();
  }
  refreshServerHealth();

  function updateAutoSpeakUi() {
    if (!autoSpeakBtn) return;
    autoSpeakBtn.setAttribute("aria-pressed", String(autoSpeakEnabled));
    autoSpeakBtn.textContent = autoSpeakEnabled ? " Ovozli javob: Yoqilgan" : " Ovozli javob: O‘chiq";
    autoSpeakBtn.classList.toggle("active", autoSpeakEnabled);
  }

  function setVoiceStageState(state, titleText, subText) {
    if (!voiceOrb || !voiceStatusTitle || !voiceTranscript) return;
    voiceOrb.classList.remove("listening", "speaking");
    if (state === "listening") {
      voiceOrb.classList.add("listening");
      voiceOrb.innerHTML = "<span></span>";
    } else if (state === "speaking") {
      voiceOrb.classList.add("speaking");
      voiceOrb.innerHTML = "<span></span>";
    } else {
      voiceOrb.innerHTML = "<span></span>";
    }
    if (titleText) voiceStatusTitle.textContent = titleText;
    if (subText) voiceTranscript.textContent = subText;
  }

  function resolveSpeechLang() {
    const sel = voiceLangSelect?.value || "uz-UZ";
    if (sel === "auto") {
      return activeCountry?.speechLang || "en-US";
    }
    return sel;
  }

  function detectReplySpeechLang(text) {
    const sel = voiceLangSelect?.value || "uz-UZ";
    if (sel !== "auto" && sel !== "uz-UZ") return sel;
    if (/[а-яё]/i.test(text)) return "ru-RU";
    // If reply is predominantly English words, use en-US for clearer TTS on Windows
    const uzHints = /(va|uchun|bilan|davlat|poytaxt|salom|rahmat|yaxshi|so‘z|tarjima|mashq|o‘zbek)/i;
    if (!uzHints.test(text) && /^[a-z0-9\s.,!?'":;\-()]+$/i.test(text.slice(0, 80))) {
      return "en-US";
    }
    return sel === "auto" ? (activeCountry?.speechLang || "en-US") : "uz-UZ";
  }

  function stopListening() {
    if (activeRecognition) {
      try {
        activeRecognition.onresult = null;
        activeRecognition.onerror = null;
        activeRecognition.onend = null;
        activeRecognition.stop();
      } catch {}
      activeRecognition = null;
    }
    isListening = false;
    micBtn?.classList.remove("listening");
    if (voiceListenNowBtn) voiceListenNowBtn.textContent = " Gapirish";
  }

  function stopEverything() {
    voiceCallActive = false;
    if (voiceCallBtn) {
      voiceCallBtn.classList.remove("active");
      voiceCallBtn.textContent = " Ovozli suhbat";
    }
    stopListening();
    stopSpeaking();
    setVoiceStageState("idle", "Ovozli suhbat to‘xtatildi", "Yana gapirish uchun mikrofonni bosing.");
  }
  window.stopAiVoiceEverything = stopEverything;

  function speakBotText(text, forceSpeak = false) {
    if (!autoSpeakEnabled && !forceSpeak && !voiceCallActive) return;
    const lang = detectReplySpeechLang(text);
    setVoiceStageState("speaking", "AI gapiryapti...", "Javob ovozda o‘qilmoqda. To‘xtatish uchun ⏹ bosing.");
    speakPhrase(text, lang, 1.0, {
      onEnd: () => {
        if (voiceCallActive && aiModal.classList.contains("open")) {
          setVoiceStageState("idle", "Navbat sizda!", "Tinglash avtomatik boshlanmoqda...");
          setTimeout(() => {
            if (voiceCallActive && !aiBusy && !isListening) startVoiceInput();
          }, 350);
        } else {
          setVoiceStageState("idle", "Ovozli suhbat tayyor", "Gapirish uchun mikrofonni bosing.");
        }
      }
    });
  }

  function startVoiceInput() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      showToast("Brauzeringiz ovozli kiritishni qo‘llab-quvvatlamaydi (Chrome/Edge tavsiya etiladi).");
      return;
    }
    if (isListening) {
      stopListening();
      setVoiceStageState("idle", "Tinglash to‘xtatildi", "Gapirish uchun mikrofonni bosing.");
      return;
    }

    stopSpeaking();
    const rec = new SR();
    const lang = resolveSpeechLang();
    rec.lang = lang;
    rec.interimResults = true;
    rec.continuous = false;
    activeRecognition = rec;
    isListening = true;
    micBtn?.classList.add("listening");
    if (voiceStage) voiceStage.style.display = "flex";
    if (voiceListenNowBtn) voiceListenNowBtn.textContent = "⏹ Tinglanmoqda...";
    setVoiceStageState("listening", `Tinglayapman (${lang})...`, "Hozir gapiring — matn avtomatik yoziladi.");

    let finalTranscript = "";
    rec.onresult = (ev) => {
      let interim = "";
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const piece = ev.results[i][0]?.transcript || "";
        if (ev.results[i].isFinal) finalTranscript += `${piece} `;
        else interim += piece;
      }
      const combined = `${finalTranscript}${interim}`.trim();
      if (aiInput && combined) aiInput.value = combined;
      if (voiceTranscript && combined) voiceTranscript.textContent = `"${combined}"`;
    };

    rec.onerror = (ev) => {
      const msg = ev?.error === "not-allowed"
        ? "Mikrofonga ruxsat berilmadi. Brauzer sozlamasidan ruxsat bering."
        : "Ovoz aniqlanmadi, qaytadan gapirib ko‘ring.";
      setVoiceStageState("idle", "Mikrofon xatosi", msg);
      stopListening();
    };

    rec.onend = () => {
      const spoken = (finalTranscript || aiInput?.value || "").trim();
      stopListening();
      if (spoken) {
        sendPrompt(spoken, { fromVoice: true });
      } else {
        setVoiceStageState("idle", "Ovozli suhbat tayyor", "Hech narsa eshitilmadi. Qayta urinib ko‘ring.");
      }
    };

    try {
      rec.start();
    } catch {
      stopListening();
    }
  }

  function formatAiHtml(raw) {
    let safe = esc(raw);
    safe = safe.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    safe = safe.replace(/`([^`]+)`/g, "<code>$1</code>");
    return safe;
  }

  const norm = (s) =>
    String(s || "")
      .toLowerCase()
      .replace(/['‘’`ʻʼ]/g, "")
      .replace(/[^\p{L}\p{N}\s-]/gu, " ")
      .replace(/\s+/g, " ")
      .trim();

  function matchCountries(query) {
    const q = norm(query);
    if (!q) return [];
    const matches = [];
    for (const c of countries) {
      const candidates = [c.name, c.uzName, c.capital].map(norm).filter(Boolean);
      const hit = candidates.some((term) => {
        if (term.length <= 4) {
          return new RegExp(`(^|\\s)${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(\\s|$)`).test(q);
        }
        return q.includes(term);
      });
      if (hit) matches.push(c);
    }
    return matches;
  }

  function renderMessages() {
    if (!messagesBox) return;
    messagesBox.innerHTML = aiHistory
      .map((m, idx) => {
        const cls = `ai-msg ${m.role === "user" ? "user" : "bot"}${m.typing ? " typing" : ""}`;
        if (m.role === "user" || m.typing) {
          return `<div class="${cls}">${esc(m.text)}</div>`;
        }
        const imgsHtml = Array.isArray(m.images) && m.images.length
          ? `<div class="ai-images-grid">
              ${m.images.map((im, iIdx) => `
                <div class="ai-image-card" data-ai-img="${idx}:${iIdx}">
                  <img src="${esc(im.thumb || im.url)}" alt="${esc(im.title)}" loading="lazy" />
                  <span> ${esc(im.title)}</span>
                </div>
              `).join("")}
            </div>`
          : "";
        return `
          <div class="${cls}">
            <div class="ai-msg-body">${formatAiHtml(m.text)}</div>
            ${imgsHtml}
            <div class="ai-msg-actions">
              <button class="ai-msg-speak-btn" type="button" data-ai-speak="${idx}"> Tinglash</button>
              <button class="ai-msg-speak-btn" type="button" data-ai-copy="${idx}">📋 Nusxalash</button>
              <button class="ai-msg-speak-btn" type="button" data-ai-more="${idx}"> Batafsil</button>
            </div>
          </div>
        `;
      })
      .join("");

    messagesBox.querySelectorAll("[data-ai-img]").forEach((card) => {
      card.addEventListener("click", () => {
        const [mIdx, iIdx] = card.dataset.aiImg.split(":").map(Number);
        const im = aiHistory[mIdx]?.images?.[iIdx];
        if (im) openLightbox(im.title, im.url || im.thumb, im.description || "");
      });
    });

    messagesBox.querySelectorAll("[data-ai-more]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const msg = aiHistory[Number(btn.dataset.aiMore)];
        if (msg && !aiBusy) sendPrompt("Shu mavzu bo‘yicha yanada batafsil ma’lumot, tarixiy faktlar va rasmlarini ham ko‘rsatib ber.");
      });
    });

    messagesBox.querySelectorAll("[data-ai-speak]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const msg = aiHistory[Number(btn.dataset.aiSpeak)];
        if (msg) speakBotText(msg.text, true);
      });
    });

    messagesBox.querySelectorAll("[data-ai-copy]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const msg = aiHistory[Number(btn.dataset.aiCopy)];
        if (!msg) return;
        try {
          await navigator.clipboard.writeText(msg.text);
          showToast("Javob nusxalandi!", "success");
        } catch {}
      });
    });

    messagesBox.scrollTop = messagesBox.scrollHeight;
  }

  function addWelcome(countryContext = null) {
    if (countryContext) {
      aiHistory.push({
        role: "bot",
        text: `Assalomu alaykum! Hozir **${countryContext.uzName || countryContext.name}** (${countryContext.capital}) darsidasiz.\nUshbu davlat haqida ham, yoki **boshqa istalgan mavzuda** (ingliz tili, fan, dasturlash, matematika, writing, kundalik savollar) bemalol so‘rashingiz mumkin. Mikrofon () tugmasini bosib ovozda ham gaplashing!`
      });
    } else {
      aiHistory.push({
        role: "bot",
        text: `Assalomu alaykum! Men **World Academy Universal AI** yordamchisiman (.env Groq API ulangan).\nMen **har qanday savolingizga** javob beraman:\n•  108 ta davlat, tarix, geografiya va madaniyat\n•  So‘zlar o‘rgatish, tarjima va grammatika\n•  Writing / insho yozish va xatolarni tekshirish\n•  Fan, matematika, dasturlash, biznes va kundalik savollar\n•  Jonli ovozli suhbat\n\nIstalgan savolingizni yozing yoki  tugmasini bosib gapiring!`
      });
    }
  }

  function buildLocalAiReply(prompt) {
    const q = norm(prompt);

    if (aiPendingQuiz && !/\b(savol|test|taqqosla|tavsiya|boshla)\b/.test(q)) {
      const pq = aiPendingQuiz;
      const letterMap = { a: 0, b: 1, c: 2, d: 3, "1": 0, "2": 1, "3": 2, "4": 3 };
      let isCorrect = false;
      if (q in letterMap && pq.options[letterMap[q]] === pq.answer) isCorrect = true;
      else if (q.length >= 2 && norm(pq.answer).includes(q)) isCorrect = true;
      else if (norm(pq.answer) === q) isCorrect = true;
      aiPendingQuiz = null;
      if (isCorrect) {
        saveProgress(pq.country.id, false, (progressMap.get(pq.country.id)?.score || 0) + 30);
        return ` Barakalla! To‘g‘ri javob: ${pq.answer}. (+30 ball qo‘shildi!)`;
      }
      return ` Yaqin keldingiz, lekin to‘g‘ri javob: ${pq.answer}.`;
    }

    const matched = matchCountries(prompt);
    if (matched.length >= 2 || ((q.includes("taqqos") || q.includes("farq") || q.includes("vs")) && matched.length >= 1)) {
      let list = matched.slice(0, 3);
      if (list.length === 1 && activeCountry && activeCountry.id !== list[0].id) list.push(activeCountry);
      if (list.length >= 2) {
        return ` Taqqoslash:\n\n${list
          .map((c) => `• ${c.uzName || c.name}: Poytaxt ${c.capital} | Til: ${c.lang} | Valyuta: ${c.currency} | Salom: "${c.greeting}"`)
          .join("\n")}`;
      }
    }

    if (/\b(savol|test|viktorina|sinov)\b/.test(q)) {
      const c = matched[0] || activeCountry || countries[Math.floor(Math.random() * countries.length)];
      const opts = [c.capital, ...pickDistractors(c, "capital").map((d) => d.capital)].sort(() => Math.random() - 0.5);
      aiPendingQuiz = { answer: c.capital, options: opts, country: c };
      const letters = ["A", "B", "C", "D"];
      return ` Savol:\n${c.uzName || c.name} davlatining poytaxti qaysi shahar?\n\n${opts.map((o, i) => `${letters[i]}) ${o}`).join("\n")}`;
    }

    if (matched.length >= 1) {
      const c = matched[0];
      return ` ${c.uzName || c.name} (${c.name})\n• Poytaxt: ${c.capital} | Mintaqa: ${c.region}\n• Til: ${c.lang} | Valyuta: ${c.currency}\n• Salom: "${c.greeting}" (${c.pronunciation})\n\n${c.description}`;
    }

    const completed = [...progressMap.values()].filter((p) => p.completed).length;
    return `Siz hozirgacha ${completed}/${countries.length} ta davlatni yakunladingiz. Istalgan davlat haqida so‘rang, so‘z o‘rganing yoki Writing matn yuboring!`;
  }

  function buildSystemPrompt(fromVoice = false) {
    const completed = [...progressMap.values()].filter((p) => p.completed).length;
    const learnedWords = getLearnedWordsSet().size;
    const ctxCountry = activeCountry
      ? `Foydalanuvchi hozir "${activeCountry.uzName || activeCountry.name}" (${activeCountry.capital}, ${activeCountry.region}, tili: ${activeCountry.lang}, salomi: "${activeCountry.greeting}") darsini ko‘rmoqda.`
      : "";

    const modeInstructions = {
      tutor:
        "Sen bilimli, universal, har qanday mavzuda mukammal javob bera oladigan AI yordamchisan. " +
        "Foydalanuvchi nima so‘rasa — fan, matematika, dasturlash, tarix, geografiya, til o‘rganish, tarjima, kundalik maslahat, hayotiy savollar yoki 108 ta davlat haqida — barcha savollarga aniq, foydali va to‘liq javob ber.",
      vocab:
        "So‘z o‘rgatish rejimidasan: foydalanuvchi so‘ragan mavzu yoki tilda yangi so‘zlarni (so‘z — talaffuz — o‘zbekcha tarjima — qisqa misol gap) ko‘rinishida aniq va chiroyli o‘rgat. Boshqa savol bersa ham to‘liq javob ber.",
      writing:
        "Writing tekshiruv rejimidasan: foydalanuvchi yozgan matnni grammatika, imlo va uslub bo‘yicha tekshir, 100 ballik baho qo‘y, xatolarni tushuntir va yaxshilangan variantini yozib ber. Boshqa savollarga ham bemalol javob ber.",
      speaking:
        "Talaffuz va Jonli dialog rejimidasan: foydalanuvchi bilan tanlangan tilda (yoki ingliz/o‘zbek tilida) tabiiy suhbat olib bor, talaffuz bo‘yicha maslahat ber va suhbatni davom ettir."
    };

    const voiceHint = fromVoice || voiceCallActive
      ? "MUHIM: Foydalanuvchi sen bilan OVOZLI suhbat qilmoqda. Javobingni tabiiy, qisqa va ravon (2–4 ta gap), ortiqcha belgilarsiz ber, toki ovozda eshitish yoqimli bo‘lsin."
      : "Javobni aniq, tushunarli, tuzilgan va to‘liq formatda ber.";

    return `${modeInstructions[aiMode] || modeInstructions.tutor}\n` +
      `Kontekst (agar kerak bo‘lsa): World Academy platformasi (${countries.length} davlat, foydalanuvchi natijasi: ${completed}/${countries.length} davlat, ${learnedWords} o‘rganilgan so‘z). ${ctxCountry}\n` +
      `${voiceHint}\nFoydalanuvchi qaysi tilda yozsa/gapirsa, shu tilda (odatda o‘zbek tilida, yoki so‘ralgan tilda) aniq javob ber.`;
  }

  async function sendPrompt(rawText, opts = {}) {
    const prompt = String(rawText || "").trim();
    if (!prompt || aiBusy) return;
    aiBusy = true;
    if (aiInput) aiInput.value = "";

    if (!opts.retry) aiHistory.push({ role: "user", text: prompt });
    aiHistory.push({ role: "bot", text: "World Teacher o‘ylamoqda...", typing: true });
    renderMessages();
    if (voiceCallActive || opts.fromVoice) {
      setVoiceStageState("idle", "AI javob tayyorlamoqda...", `"${prompt}"`);
    }

    const customKey = getCustomAiKey();
    let finalReply = "";
    let replyImages = [];
    try {
      const messages = [
        { role: "system", content: buildSystemPrompt(Boolean(opts.fromVoice)) },
        ...aiHistory
          .filter((m) => !m.typing)
          .slice(-12)
          .map((m) => ({ role: m.role === "user" ? "user" : "assistant", content: m.text }))
      ];
      const aiRes = await callExternalAiChat(messages, {
        apiKey: customKey,
        temperature: 0.65,
        maxTokens: 1600,
        withMeta: true
      });
      if (typeof aiRes === "string") {
        finalReply = aiRes;
      } else {
        finalReply = aiRes.reply;
        replyImages = Array.isArray(aiRes.images) ? aiRes.images : [];
      }
      aiHistory = aiHistory.filter((m) => !m.typing);
      aiHistory.push({ role: "bot", text: finalReply, images: replyImages });
    } catch (err) {
      aiHistory = aiHistory.filter((m) => !m.typing);
      finalReply = buildLocalAiReply(prompt);
      const hint = !serverAiStatus.ok && !customKey
        ? "Server ishga tushirilmagan (terminalda `node server.js` buyrug‘ini bering) — vaqtincha lokal AI javobi ko‘rsatildi."
        : `Groq API ga ulanishda xatolik (${err?.message || "tarmoq xatosi"}) — vaqtincha lokal AI javobi ko‘rsatildi.`;
      aiHistory.push({
        role: "bot",
        text: `${finalReply}\n\n(${hint})`
      });
      showToast("AI xizmatiga ulanib bo‘lmadi.", "error", {
        label: "Qayta urinish",
        onClick: () => {
          if (aiHistory.at(-1)?.role === "bot") aiHistory.pop();
          sendPrompt(prompt, { ...opts, retry: true });
        }
      });
    }

    renderMessages();
    aiBusy = false;
    speakBotText(finalReply, Boolean(opts.fromVoice));
    if (!voiceCallActive) aiInput?.focus();
  }

  function openAiModal(countryContext = null, startVoiceMode = false) {
    if (!aiHistory.length) {
      addWelcome(countryContext);
    } else if (countryContext) {
      aiHistory.push({
        role: "bot",
        text: ` Hozir tanlangan davlat: **${countryContext.uzName || countryContext.name}** (${countryContext.capital}, tili: ${countryContext.lang}). So‘zlar, tarix yoki ovozli mashq haqida so‘rang!`
      });
    }
    updateProviderBadge();
    updateAutoSpeakUi();
    renderMessages();
    aiModal.classList.add("open");

    if (startVoiceMode) {
      if (voiceStage) voiceStage.style.display = "flex";
      voiceCallActive = true;
      if (voiceCallBtn) {
        voiceCallBtn.classList.add("active");
        voiceCallBtn.textContent = " Ovozli suhbat faol";
      }
      setTimeout(() => startVoiceInput(), 180);
    } else {
      setTimeout(() => aiInput?.focus(), 60);
    }
  }

  window.openAiVoiceForCountry = (countryContext) => {
    aiMode = "speaking";
    document.querySelectorAll("#aiModeBar .ai-mode-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.aiMode === "speaking");
    });
    if (voiceLangSelect) voiceLangSelect.value = "auto";
    openAiModal(countryContext, true);
  };

  window.openAiWithPrompt = (promptText, countryContext = null) => {
    if (countryContext) activeCountry = countryContext;
    openAiModal(countryContext, false);
    setTimeout(() => sendPrompt(promptText), 80);
  };

  document.getElementById("navAiBtn")?.addEventListener("click", () => openAiModal(null, false));
  document.getElementById("modalAiBtn")?.addEventListener("click", () => openAiModal(activeCountry, false));
  document.getElementById("heroAiVoiceBtn")?.addEventListener("click", () => openAiModal(null, true));

  document.querySelectorAll("#aiModeBar .ai-mode-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      aiMode = btn.dataset.aiMode || "tutor";
      document.querySelectorAll("#aiModeBar .ai-mode-btn").forEach((b) => b.classList.toggle("active", b === btn));
      const placeholders = {
        tutor: "Davlat, sayohat, madaniyat haqida so‘rang...",
        vocab: "Masalan: 'Koreys tilidan 10 ta sayohat so‘zi o‘rgat'...",
        writing: "Tekshirish uchun ingliz/o‘zbekcha matningizni yuboring...",
        speaking: "Mikrofonni bosing yoki dialog mavzusini yozing..."
      };
      if (aiInput) aiInput.placeholder = placeholders[aiMode] || placeholders.tutor;
    });
  });

  autoSpeakBtn?.addEventListener("click", () => {
    autoSpeakEnabled = !autoSpeakEnabled;
    if (!autoSpeakEnabled) stopSpeaking();
    updateAutoSpeakUi();
  });

  voiceCallBtn?.addEventListener("click", () => {
    if (voiceCallActive) {
      stopEverything();
      if (voiceStage) voiceStage.style.display = "none";
    } else {
      voiceCallActive = true;
      autoSpeakEnabled = true;
      updateAutoSpeakUi();
      voiceCallBtn.classList.add("active");
      voiceCallBtn.textContent = " Ovozli suhbat faol";
      if (voiceStage) voiceStage.style.display = "flex";
      startVoiceInput();
    }
  });

  micBtn?.addEventListener("click", startVoiceInput);
  voiceListenNowBtn?.addEventListener("click", startVoiceInput);
  voiceStopAllBtn?.addEventListener("click", stopEverything);

  document.querySelectorAll("#aiQuickChips .ai-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      sendPrompt(chip.dataset.aiPrompt || chip.textContent);
    });
  });

  aiForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    sendPrompt(aiInput?.value);
  });

  clearChatBtn?.addEventListener("click", () => {
    stopSpeaking();
    stopListening();
    aiHistory = [];
    aiPendingQuiz = null;
    addWelcome(countryModal.classList.contains("open") ? activeCountry : null);
    renderMessages();
    showToast("Yangi suhbat boshlandi.");
  });

  saveKeyBtn?.addEventListener("click", () => {
    const key = (apiKeyInput?.value || "").trim();
    if (key) {
      localStorage.setItem(STORAGE_KEYS.aiKey, key);
      showToast("Shaxsiy API kaliti saqlandi!", "success");
    } else {
      localStorage.removeItem(STORAGE_KEYS.aiKey);
      showToast("Standart API kaliti faollashtirildi.");
    }
    if (modelSelect) localStorage.setItem(STORAGE_KEYS.aiModel, modelSelect.value);
    updateProviderBadge();
  });

  modelSelect?.addEventListener("change", () => {
    localStorage.setItem(STORAGE_KEYS.aiModel, modelSelect.value);
    updateProviderBadge();
    showToast(`Model tanlandi: ${modelSelect.options[modelSelect.selectedIndex].text}`);
  });

  resetKeyBtn?.addEventListener("click", () => {
    localStorage.removeItem(STORAGE_KEYS.aiKey);
    localStorage.setItem(STORAGE_KEYS.aiModel, DEFAULT_GROQ_MODEL);
    if (apiKeyInput) apiKeyInput.value = "";
    if (modelSelect) modelSelect.value = DEFAULT_GROQ_MODEL;
    updateProviderBadge();
    showToast("Standart World Teacher sozlamalari tiklandi!", "success");
  });

  updateProviderBadge();
  updateAutoSpeakUi();
})();

// Global So‘zlar & Writing Studio Modal
(function initStudioModal() {
  if (!studioModal) return;
  const body = document.getElementById("studioBody");
  const statsPill = document.getElementById("studioStatsPill");

  let studioTab = "words";
  let wordSource = "global"; // "global" or country id
  let wordCat = "Barchasi";
  let wordLevel = "Barchasi";
  let wordSearch = "";
  let flashIndex = 0;
  let flashFlipped = false;
  let flashFilterTodo = false;
  let wordQuiz = null;

  let writingPromptIdx = 0;
  let writingDrafts = {};
  let writingFeedbacks = {};

  function getCustomGlobalWords() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.aiWords) || "{}");
      return Array.isArray(saved.global) ? saved.global : [];
    } catch {
      return [];
    }
  }

  function getActiveWordDeck() {
    if (wordSource === "global") {
      const base = typeof GLOBAL_WORD_BANK !== "undefined" ? GLOBAL_WORD_BANK : [];
      return [...getCustomGlobalWords(), ...base].map((w, i) => ({
        ...w,
        key: `global:${w.word}`,
        lang: w.lang || "en-US",
        level: w.level || "B1",
        idx: i
      }));
    }
    const c = countries.find((x) => x.id === Number(wordSource));
    if (!c) return [];
    const list = typeof getCountryVocabulary === "function" ? getCountryVocabulary(c) : [];
    return list.map((w, i) => ({
      ...w,
      key: `${c.id}:${w.word}`,
      lang: w.lang || c.speechLang || "en-US",
      level: w.level || "A2",
      idx: i
    }));
  }

  function updateStudioHeaderStats() {
    if (!statsPill) return;
    const learnedCount = getLearnedWordsSet().size;
    const wLogs = getWritingLogs().length;
    statsPill.textContent = `O‘rganilgan: ${learnedCount} so‘z • Writing: ${wLogs}`;
  }

  function renderStudio() {
    updateStudioHeaderStats();
    document.querySelectorAll("#studioTabs button").forEach((b) => {
      b.classList.toggle("active", b.dataset.studioTab === studioTab);
    });

    const deck = getActiveWordDeck();
    const learnedSet = getLearnedWordsSet();

    if (studioTab === "words") {
      const cats = ["Barchasi", ...new Set(deck.map((w) => w.cat).filter(Boolean))];
      if (!cats.includes(wordCat)) wordCat = "Barchasi";
      const levels = ["Barchasi", "A1", "A2", "B1", "B2", "C1"];

      const filtered = deck.filter((w) => {
        const cOk = wordCat === "Barchasi" || w.cat === wordCat;
        const lOk = wordLevel === "Barchasi" || w.level === wordLevel;
        const q = wordSearch.trim().toLowerCase();
        const qOk = !q || `${w.word} ${w.uz} ${w.pron} ${w.ex || ""}`.toLowerCase().includes(q);
        return cOk && lOk && qOk;
      });

      body.innerHTML = `
        <div class="vocab-toolbar">
          <select id="stSourceSelect" class="top-select" aria-label="Lug‘at manbasi">
            <option value="global" ${wordSource === "global" ? "selected" : ""}> Global Inglizcha & IELTS (${(typeof GLOBAL_WORD_BANK !== "undefined" ? GLOBAL_WORD_BANK.length : 0) + getCustomGlobalWords().length} so‘z)</option>
            ${countries.map((c) => `<option value="${c.id}" ${String(wordSource) === String(c.id) ? "selected" : ""}>${esc(c.uzName || c.name)} (${esc(c.lang)})</option>`).join("")}
          </select>
          <select id="stLevelSelect" class="top-select" aria-label="Daraja">
            ${levels.map((lv) => `<option value="${lv}" ${wordLevel === lv ? "selected" : ""}>Daraja: ${lv}</option>`).join("")}
          </select>
          <input id="stWordSearch" class="vocab-search" type="search" value="${esc(wordSearch)}" placeholder="So‘z yoki ma’no qidirish..." />
          <button class="btn btn-primary btn-sm" id="stAiGenWordsBtn" type="button"> AI bilan +8 yangi so‘z</button>
        </div>
        <div class="vocab-cats">
          ${cats.map((cat) => `<button type="button" class="vocab-cat-btn ${wordCat === cat ? "active" : ""}" data-stcat="${esc(cat)}">${esc(cat)}</button>`).join("")}
        </div>
        <div style="font-size:0.78rem;color:var(--text-muted);margin-bottom:0.55rem;">Ko‘rsatilmoqda: <strong>${filtered.length}</strong> ta so‘z</div>
        <div class="vocab-grid" style="max-height:380px;">
          ${filtered.map((item, idx) => {
            const isLearned = learnedSet.has(item.key);
            return `
              <div class="vocab-card ${isLearned ? "learned" : ""}">
                <div class="vocab-top">
                  <div>
                    <div class="vocab-word">${esc(item.word)}</div>
                    <div class="vocab-pron">${esc(item.pron)}</div>
                  </div>
                  <span class="vocab-tag">${item.isAi ? " AI" : esc(item.level || item.cat)}</span>
                </div>
                <div class="vocab-uz">${esc(item.uz)}</div>
                ${item.ex ? `<div class="vocab-ex">${esc(item.ex)}</div>` : ""}
                <div class="vocab-actions">
                  <div style="display:flex;gap:0.25rem;">
                    <button class="btn btn-ghost btn-sm" type="button" data-stspeak="${idx}" title="Tinglash"></button>
                    <button class="btn btn-ghost btn-sm" type="button" data-stslow="${idx}" title="Sekin">🐢</button>
                  </div>
                  <button class="btn ${isLearned ? "btn-success" : "btn-outline"} btn-sm" type="button" data-stlearn="${idx}">
                    ${isLearned ? "✓ O‘rgandim" : "+ O‘rganish"}
                  </button>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      `;

      document.getElementById("stSourceSelect").addEventListener("change", (e) => {
        wordSource = e.target.value;
        wordCat = "Barchasi";
        flashIndex = 0;
        renderStudio();
      });
      document.getElementById("stLevelSelect").addEventListener("change", (e) => {
        wordLevel = e.target.value;
        renderStudio();
      });
      document.getElementById("stWordSearch").addEventListener("input", (e) => {
        wordSearch = e.target.value;
        renderStudio();
        const inp = document.getElementById("stWordSearch");
        if (inp) {
          inp.focus();
          inp.setSelectionRange(inp.value.length, inp.value.length);
        }
      });
      body.querySelectorAll("[data-stcat]").forEach((b) => {
        b.addEventListener("click", () => {
          wordCat = b.dataset.stcat;
          renderStudio();
        });
      });
      body.querySelectorAll("[data-stspeak]").forEach((b) => {
        b.addEventListener("click", () => {
          const item = filtered[Number(b.dataset.stspeak)];
          if (item) speakPhrase(item.word, item.lang, 0.96);
        });
      });
      body.querySelectorAll("[data-stslow]").forEach((b) => {
        b.addEventListener("click", () => {
          const item = filtered[Number(b.dataset.stslow)];
          if (item) speakPhrase(item.word, item.lang, 0.7);
        });
      });
      body.querySelectorAll("[data-stlearn]").forEach((b) => {
        b.addEventListener("click", () => {
          const item = filtered[Number(b.dataset.stlearn)];
          if (!item) return;
          const set = getLearnedWordsSet();
          if (set.has(item.key)) set.delete(item.key);
          else {
            set.add(item.key);
            showToast(`"${item.word}" o‘rganildi!`, "success");
          }
          saveLearnedWordsSet(set);
          renderStudio();
        });
      });
      document.getElementById("stAiGenWordsBtn").addEventListener("click", async (e) => {
        const btn = e.currentTarget;
        btn.disabled = true;
        btn.textContent = " Yaratilmoqda...";
        try {
          const c = wordSource === "global" ? null : countries.find((x) => x.id === Number(wordSource));
          const topic = c ? `${c.name} (${c.lang})` : `Useful English vocabulary (${wordCat !== "Barchasi" ? wordCat : "Daily & IELTS"})`;
          const newWords = await generateAiWordsList(topic, c?.speechLang || "en-US");
          const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.aiWords) || "{}");
          const bucket = wordSource === "global" ? "global" : String(c.id);
          const existing = Array.isArray(saved[bucket]) ? saved[bucket] : [];
          saved[bucket] = [...newWords, ...existing].slice(0, 60);
          localStorage.setItem(STORAGE_KEYS.aiWords, JSON.stringify(saved));
          showToast(`+${newWords.length} ta yangi AI so‘z qo‘shildi!`, "success");
          renderStudio();
        } catch {
          showToast("AI so‘z yaratishda xatolik yuz berdi.");
          btn.disabled = false;
          btn.textContent = " AI bilan +8 yangi so‘z";
        }
      });
      return;
    }

    if (studioTab === "flashcards") {
      const pool = flashFilterTodo ? deck.filter((w) => !learnedSet.has(w.key)) : deck;
      if (!pool.length) {
        body.innerHTML = `
          <div style="text-align:center;padding:2rem 0;">
            <div style="font-size:2.2rem;"></div>
            <h3>Ushbu to‘plamdagi barcha so‘zlarni o‘rgandingiz!</h3>
            <button class="btn btn-outline btn-sm" id="stShowAllCardsBtn" type="button" style="margin-top:0.75rem;">Barcha kartochkalarni ko‘rsatish</button>
          </div>
        `;
        document.getElementById("stShowAllCardsBtn").addEventListener("click", () => {
          flashFilterTodo = false;
          renderStudio();
        });
        return;
      }
      if (flashIndex >= pool.length) flashIndex = 0;
      const item = pool[flashIndex];
      const isLearned = learnedSet.has(item.key);

      body.innerHTML = `
        <div class="vocab-toolbar" style="justify-content:space-between;">
          <select id="stFlashSource" class="top-select">
            <option value="global" ${wordSource === "global" ? "selected" : ""}> Global Inglizcha (${(typeof GLOBAL_WORD_BANK !== "undefined" ? GLOBAL_WORD_BANK.length : 0) + getCustomGlobalWords().length})</option>
            ${countries.map((c) => `<option value="${c.id}" ${String(wordSource) === String(c.id) ? "selected" : ""}>${esc(c.uzName || c.name)}</option>`).join("")}
          </select>
          <div style="display:flex;gap:0.45rem;flex-wrap:wrap;">
            <button class="btn btn-outline btn-sm ${flashFilterTodo ? "active" : ""}" id="stToggleTodoCards" type="button">
              ${flashFilterTodo ? "Faqat o‘rganilmaganlar" : "Barcha so‘zlar"}
            </button>
            <button class="btn btn-ghost btn-sm" id="stShuffleCards" type="button"> Tasodifiy</button>
          </div>
        </div>
        <div class="flashcard-wrap">
          <div style="font-size:0.82rem;color:var(--text-muted);">Kartochka ${flashIndex + 1} / ${pool.length} • Aylantirish uchun ustiga bosing</div>
          <div class="flashcard" id="stFlashcard">
            ${flashFlipped ? `
              <div>
                <div class="flashcard-meaning">${esc(item.uz)}</div>
                <div style="font-size:0.94rem;color:var(--text-soft);margin-bottom:0.45rem;">${esc(item.word)} • ${esc(item.pron)}</div>
                <div style="font-size:0.84rem;color:var(--text-muted);max-width:380px;">${esc(item.ex || "")}</div>
              </div>
            ` : `
              <div>
                <div class="vocab-tag" style="display:inline-block;margin-bottom:0.55rem;">${esc(item.cat)} ${item.level ? `• ${esc(item.level)}` : ""}</div>
                <div class="flashcard-word">${esc(item.word)}</div>
                <div class="vocab-pron">${esc(item.pron)}</div>
                <div style="font-size:0.78rem;color:var(--text-muted);margin-top:0.6rem;">Tarjima va misolni ko‘rish uchun bosing ↻</div>
              </div>
            `}
          </div>
          <div style="display:flex;gap:0.5rem;flex-wrap:wrap;justify-content:center;">
            <button class="btn btn-outline btn-sm" id="stCardPrev" type="button">← Oldingi</button>
            <button class="btn btn-primary btn-sm" id="stCardSpeak" type="button"> Tinglash</button>
            <button class="btn btn-outline btn-sm" id="stCardSlow" type="button">🐢 Sekin</button>
            <button class="btn ${isLearned ? "btn-success" : "btn-outline"} btn-sm" id="stCardLearn" type="button">${isLearned ? "✓ O‘rgandim" : "✓ Bilaman"}</button>
            <button class="btn btn-outline btn-sm" id="stCardNext" type="button">Keyingi →</button>
          </div>
        </div>
      `;

      document.getElementById("stFlashSource").addEventListener("change", (e) => {
        wordSource = e.target.value;
        flashIndex = 0;
        flashFlipped = false;
        renderStudio();
      });
      document.getElementById("stToggleTodoCards").addEventListener("click", () => {
        flashFilterTodo = !flashFilterTodo;
        flashIndex = 0;
        flashFlipped = false;
        renderStudio();
      });
      document.getElementById("stShuffleCards").addEventListener("click", () => {
        flashIndex = Math.floor(Math.random() * pool.length);
        flashFlipped = false;
        renderStudio();
      });
      document.getElementById("stFlashcard").addEventListener("click", () => {
        flashFlipped = !flashFlipped;
        renderStudio();
      });
      document.getElementById("stCardSpeak").addEventListener("click", () => speakPhrase(item.word, item.lang, 0.96));
      document.getElementById("stCardSlow").addEventListener("click", () => speakPhrase(item.word, item.lang, 0.7));
      document.getElementById("stCardPrev").addEventListener("click", () => {
        flashIndex = (flashIndex - 1 + pool.length) % pool.length;
        flashFlipped = false;
        renderStudio();
      });
      document.getElementById("stCardNext").addEventListener("click", () => {
        flashIndex = (flashIndex + 1) % pool.length;
        flashFlipped = false;
        renderStudio();
      });
      document.getElementById("stCardLearn").addEventListener("click", () => {
        const set = getLearnedWordsSet();
        if (set.has(item.key)) set.delete(item.key);
        else {
          set.add(item.key);
          showToast(`"${item.word}" o‘rganildi!`, "success");
        }
        saveLearnedWordsSet(set);
        flashIndex = (flashIndex + 1) % Math.max(1, pool.length);
        flashFlipped = false;
        renderStudio();
      });
      return;
    }

    if (studioTab === "wordquiz") {
      if (!wordQuiz) {
        const shuffled = [...deck].sort(() => Math.random() - 0.5).slice(0, 10);
        const questions = shuffled.map((item) => {
          const distractors = deck
            .filter((d) => d.uz !== item.uz)
            .sort(() => Math.random() - 0.5)
            .slice(0, 3)
            .map((d) => d.uz);
          const options = [item.uz, ...distractors].sort(() => Math.random() - 0.5);
          return { item, answer: item.uz, options };
        });
        wordQuiz = { index: 0, score: 0, questions };
      }

      if (wordQuiz.index >= wordQuiz.questions.length) {
        body.innerHTML = `
          <div class="tab-panel" style="text-align:center;">
            <div style="font-size:2.3rem;margin-bottom:0.4rem;">${wordQuiz.score >= 7 ? "" : ""}</div>
            <h3>So‘z testi yakunlandi: ${wordQuiz.score} / ${wordQuiz.questions.length}</h3>
            <p style="color:var(--text-muted);margin:0.5rem 0 1rem;">So‘z boyligingiz kundan-kunga oshmoqda!</p>
            <button class="btn btn-primary" id="stRestartWordQuiz" type="button">↻ Yangi test boshlash</button>
          </div>
        `;
        document.getElementById("stRestartWordQuiz").addEventListener("click", () => {
          wordQuiz = null;
          renderStudio();
        });
        return;
      }

      const q = wordQuiz.questions[wordQuiz.index];
      body.innerHTML = `
        <div class="tab-panel">
          <div class="quiz-step-bar">
            <span>Savol ${wordQuiz.index + 1} / ${wordQuiz.questions.length}</span>
            <span>To‘g‘ri: <strong style="color:var(--accent);">${wordQuiz.score}</strong></span>
          </div>
          <div style="display:flex;align-items:center;gap:0.65rem;flex-wrap:wrap;margin-bottom:0.4rem;">
            <span style="font-size:1.35rem;font-weight:800;">${esc(q.item.word)}</span>
            <button class="btn btn-outline btn-sm" id="stQuizSpeakBtn" type="button"> Tinglash</button>
          </div>
          <div style="font-size:0.84rem;color:var(--text-muted);margin-bottom:0.8rem;">Talaffuzi: ${esc(q.item.pron)} — ushbu so‘zning ma’nosini toping:</div>
          <div class="quiz-options">
            ${q.options.map((opt) => `<button class="quiz-opt" type="button" data-wqopt="${esc(opt)}">${esc(opt)}</button>`).join("")}
          </div>
          <div id="stWordQuizFb" style="margin-top:0.75rem;font-weight:600;"></div>
        </div>
      `;
      document.getElementById("stQuizSpeakBtn").addEventListener("click", () => speakPhrase(q.item.word, q.item.lang, 0.95));
      body.querySelectorAll("[data-wqopt]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const chosen = btn.dataset.wqopt;
          const fb = document.getElementById("stWordQuizFb");
          body.querySelectorAll("[data-wqopt]").forEach((x) => (x.disabled = true));
          if (chosen === q.answer) {
            btn.classList.add("correct");
            wordQuiz.score += 1;
            const set = getLearnedWordsSet();
            set.add(q.item.key);
            saveLearnedWordsSet(set);
            fb.style.color = "var(--accent)";
            fb.textContent = "To‘g‘ri javob!";
          } else {
            btn.classList.add("wrong");
            body.querySelectorAll("[data-wqopt]").forEach((x) => {
              if (x.dataset.wqopt === q.answer) x.classList.add("correct");
            });
            fb.style.color = "var(--danger-text)";
            fb.textContent = `To‘g‘ri javob: ${q.answer}`;
          }
          setTimeout(() => {
            if (studioModal.classList.contains("open") && studioTab === "wordquiz") {
              wordQuiz.index += 1;
              renderStudio();
            }
          }, 760);
        });
      });
      return;
    }

    // Writing Studio Tab
    const prompts = typeof GLOBAL_WRITING_PROMPTS !== "undefined" ? GLOBAL_WRITING_PROMPTS : [];
    if (writingPromptIdx >= prompts.length) writingPromptIdx = 0;
    const pObj = prompts[writingPromptIdx] || { id: "free", level: "B1", title: "Erkin yozish", instruction: "Istalgan mavzuda matn yozing.", targetWords: [], minWords: 25, starter: "" };
    const draft = writingDrafts[pObj.id] ?? "";
    const fbText = writingFeedbacks[pObj.id] ?? "";
    const wordsCount = draft.trim().split(/\s+/).filter(Boolean).length;
    const lowerDraft = draft.toLowerCase();
    const recentLogs = getWritingLogs().slice(0, 3);

    body.innerHTML = `
      <div class="writing-box">
        <div class="writing-prompts">
          ${prompts.map((p, idx) => `
            <button type="button" class="writing-prompt-pill ${idx === writingPromptIdx ? "active" : ""}" data-stwp="${idx}">
              ${esc(p.level)} • ${esc(p.title)}
            </button>
          `).join("")}
        </div>
        <div class="writing-task-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;flex-wrap:wrap;">
            <strong>${esc(pObj.title)}</strong>
            <span class="vocab-tag">${esc(pObj.lang)} • ${esc(pObj.level)}</span>
          </div>
          <div style="font-size:0.85rem;color:var(--text-soft);">${esc(pObj.instruction)}</div>
          <div class="writing-target-words">
            <span style="font-size:0.76rem;color:var(--text-muted);">Tavsiya so‘zlar:</span>
            ${(pObj.targetWords || []).map((tw) => {
              const used = tw && lowerDraft.includes(tw.toLowerCase());
              return `<span class="writing-chip ${used ? "used" : ""}">${used ? "✓ " : ""}${esc(tw)}</span>`;
            }).join("")}
          </div>
        </div>
        <textarea id="stWritingArea" class="writing-textarea" placeholder="Matningizni bu yerga yozing (ingliz yoki o‘zbek tilida)...">${esc(draft)}</textarea>
        <div class="writing-meta-bar">
          <span id="stWritingWc">So‘zlar: <strong>${wordsCount}</strong> / ${pObj.minWords}+ tavsiya</span>
          <div style="display:flex;gap:0.45rem;flex-wrap:wrap;">
            <button class="btn btn-ghost btn-sm" id="stWritingStarter" type="button"> Boshlash namunasi</button>
            <button class="btn btn-outline btn-sm" id="stWritingSample" type="button"> AI Namuna</button>
            <button class="btn btn-primary btn-sm" id="stWritingCheck" type="button"> AI Tekshirish (Groq)</button>
          </div>
        </div>
        ${fbText ? `
          <div class="writing-feedback">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.4rem;">
              <strong> World Teacher Tahlili</strong>
              <button class="btn btn-ghost btn-sm" id="stWritingSpeakFb" type="button"> Tinglash</button>
            </div>
            <div>${esc(fbText)}</div>
          </div>
        ` : ""}
        ${recentLogs.length ? `
          <div style="font-size:0.78rem;color:var(--text-muted);">
            Oxirgi mashqlar: ${recentLogs.map((l) => `${esc(l.title)} (${l.words} so‘z)`).join(" • ")}
          </div>
        ` : ""}
      </div>
    `;

    body.querySelectorAll("[data-stwp]").forEach((b) => {
      b.addEventListener("click", () => {
        writingPromptIdx = Number(b.dataset.stwp);
        renderStudio();
      });
    });

    const area = document.getElementById("stWritingArea");
    area.addEventListener("input", () => {
      writingDrafts[pObj.id] = area.value;
      const wc = area.value.trim().split(/\s+/).filter(Boolean).length;
      const wcEl = document.getElementById("stWritingWc");
      if (wcEl) wcEl.innerHTML = `So‘zlar: <strong>${wc}</strong> / ${pObj.minWords}+ tavsiya`;
      const low = area.value.toLowerCase();
      body.querySelectorAll(".writing-chip").forEach((chip, idx) => {
        const tw = pObj.targetWords[idx] || "";
        const used = tw && low.includes(tw.toLowerCase());
        chip.classList.toggle("used", used);
        chip.textContent = `${used ? "✓ " : ""}${tw}`;
      });
    });

    document.getElementById("stWritingStarter").addEventListener("click", () => {
      area.value = pObj.starter || "";
      writingDrafts[pObj.id] = area.value;
      area.dispatchEvent(new Event("input"));
      area.focus();
    });

    document.getElementById("stWritingSample").addEventListener("click", async (e) => {
      const btn = e.currentTarget;
      btn.disabled = true;
      btn.textContent = " Yozilmoqda...";
      try {
        const sample = await callExternalAiChat([
          { role: "system", content: "Write a clean, well-structured model answer (70-100 words) for the writing prompt, followed by 2 short Uzbek vocabulary tips." },
          { role: "user", content: `Title: ${pObj.title}\nTask: ${pObj.instruction}\nTarget words: ${(pObj.targetWords || []).join(", ")}` }
        ]);
        writingFeedbacks[pObj.id] = ` AI Namuna:\n\n${sample}`;
        renderStudio();
      } catch {
        showToast("Namuna yaratishda xatolik yuz berdi.");
        btn.disabled = false;
        btn.textContent = " AI Namuna";
      }
    });

    document.getElementById("stWritingCheck").addEventListener("click", async (e) => {
      const val = area.value.trim();
      if (val.length < 15) {
        showToast("Tekshirish uchun kamida 1-2 ta gap yozing.");
        return;
      }
      const btn = e.currentTarget;
      btn.disabled = true;
      btn.textContent = " Tekshirilmoqda...";
      const fb = await evaluateWritingWithAi(val, pObj);
      writingFeedbacks[pObj.id] = fb;
      saveWritingLog({ title: pObj.title, country: "Global Studio", words: val.split(/\s+/).length });
      showToast("Writing World Teacher bilan tekshirildi!", "success");
      renderStudio();
    });

    document.getElementById("stWritingSpeakFb")?.addEventListener("click", () => {
      speakPhrase(fbText, detectTextLanguage(fbText), 1);
    });
  }

  document.querySelectorAll("#studioTabs button").forEach((btn) => {
    btn.addEventListener("click", () => {
      studioTab = btn.dataset.studioTab;
      if (studioTab === "wordquiz") wordQuiz = null;
      renderStudio();
    });
  });

  function openStudioModal(initialTab = "words", sourceOverride = null) {
    studioTab = initialTab;
    if (sourceOverride !== null) wordSource = String(sourceOverride);
    renderStudio();
    studioModal.classList.add("open");
  }

  window.openStudioForCountry = (countryId) => openStudioModal("words", countryId);

  document.getElementById("navStudioBtn")?.addEventListener("click", () => openStudioModal("words"));
  document.getElementById("heroStudioBtn")?.addEventListener("click", () => openStudioModal("words"));
  document.getElementById("footerStudioLink")?.addEventListener("click", () => openStudioModal("words"));
  document.getElementById("footerAiLink")?.addEventListener("click", () => document.getElementById("navAiBtn")?.click());
  document.getElementById("footerQuizLink")?.addEventListener("click", openGlobalQuizModal);
})();

// Interactive 3D Orthographic Globe with real country coordinates
(function initGlobe() {
  const canvas = document.getElementById("globeCanvas");
  const tooltip = document.getElementById("globeTooltip");
  const ctx = canvas.getContext("2d");

  let rotLon = -1.1;
  let rotLat = 0.45;
  let velLon = 0.0022;
  let targetRotLon = null;
  let targetRotLat = null;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let downX = 0;
  let downY = 0;
  let hoveredCountry = null;
  let projectedPins = [];

  const WORLD_LANDMASSES = [
    // North America
    [[70,-162],[71,-130],[68,-95],[60,-78],[53,-56],[45,-63],[35,-75],[25,-80],[29,-90],[20,-97],[15,-87],[8,-78],[14,-92],[23,-106],[32,-117],[48,-125],[58,-137],[61,-152]],
    // Greenland
    [[82,-35],[81,-18],[71,-22],[60,-44],[67,-53],[77,-68],[81,-52]],
    // South America
    [[11,-74],[10,-62],[4,-51],[-5,-35],[-16,-39],[-24,-46],[-35,-57],[-52,-68],[-54,-73],[-42,-74],[-20,-70],[-5,-81],[5,-77]],
    // Europe
    [[71,26],[68,45],[60,56],[48,40],[42,29],[38,24],[40,16],[44,8],[36,-6],[43,-9],[49,-4],[54,8],[58,5],[65,12]],
    // UK & Ireland
    [[58,-5],[56,-2],[51,1],[50,-5],[54,-8]],
    // Africa
    [[36,-6],[37,10],[32,15],[31,32],[20,38],[12,44],[11,51],[2,45],[-10,40],[-25,35],[-34,20],[-22,14],[-5,12],[4,9],[5,-7],[14,-17],[25,-15]],
    // Madagascar
    [[-12,49],[-18,50],[-25,47],[-24,44],[-16,45]],
    // Asia
    [[72,60],[74,105],[70,145],[66,178],[60,162],[52,141],[40,130],[32,122],[22,114],[15,109],[8,105],[2,103],[10,98],[21,91],[16,80],[8,77],[23,68],[25,58],[29,48],[13,44],[28,34],[36,36],[41,29],[45,38],[52,55]],
    // Japan
    [[45,142],[40,142],[35,140],[33,131],[36,136],[42,140]],
    // Indonesia / Maritime SE Asia
    [[5,96],[-6,105],[-8,115],[-6,120],[1,117],[4,104]],
    // Australia
    [[-12,131],[-12,142],[-20,149],[-28,153],[-38,147],[-35,137],[-32,126],[-34,115],[-22,114],[-15,124]]
  ];

  document.querySelectorAll("#globeNav button[data-focus-lon]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const lon = Number(btn.dataset.focusLon);
      const lat = Number(btn.dataset.focusLat);
      targetRotLon = -(lon * Math.PI) / 180;
      targetRotLat = (lat * Math.PI) / 180;
      velLon = 0;
    });
  });

  const toggleLinesBtn = document.getElementById("toggleLinesBtn");
  if (toggleLinesBtn) {
    toggleLinesBtn.addEventListener("click", () => {
      showGlobeLines = !showGlobeLines;
      toggleLinesBtn.classList.toggle("active", showGlobeLines);
    });
  }

  const ROUTE_PAIRS = [
    ["Uzbekistan", "Turkey"],
    ["Uzbekistan", "China"],
    ["Uzbekistan", "United Arab Emirates"],
    ["Turkey", "Italy"],
    ["Italy", "United Kingdom"],
    ["United Kingdom", "United States"],
    ["United States", "Brazil"],
    ["China", "Japan"],
    ["Japan", "Australia"],
    ["United Arab Emirates", "India"],
    ["Egypt", "South Africa"]
  ];

  function toUnitVec(latDeg, lonDeg) {
    const phi = (latDeg * Math.PI) / 180;
    const lam = (lonDeg * Math.PI) / 180;
    return [
      Math.cos(phi) * Math.sin(lam),
      Math.sin(phi),
      Math.cos(phi) * Math.cos(lam)
    ];
  }

  function projectVec(vx, vy, vz, cx, cy, r, scale = 1) {
    const cosLon = Math.cos(rotLon);
    const sinLon = Math.sin(rotLon);
    const rx = vx * cosLon + vz * sinLon;
    const rz0 = -vx * sinLon + vz * cosLon;

    const cosRot = Math.cos(rotLat);
    const sinRot = Math.sin(rotLat);
    const ry = vy * cosRot - rz0 * sinRot;
    const rz = vy * sinRot + rz0 * cosRot;

    return { x: cx + rx * r * scale, y: cy - ry * r * scale, z: rz };
  }

  function drawCountryArc(c1, c2, cx, cy, r, color, pulseColor, phase) {
    const [x1, y1, z1] = toUnitVec(c1.lat, c1.lon);
    const [x2, y2, z2] = toUnitVec(c2.lat, c2.lon);
    const dot = Math.max(-0.999, Math.min(0.999, x1 * x2 + y1 * y2 + z1 * z2));
    const omega = Math.acos(dot);
    const sinO = Math.sin(omega) || 1;
    const liftMax = Math.min(0.22, 0.05 + omega * 0.09);

    const steps = 26;
    ctx.beginPath();
    let started = false;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const a = Math.sin((1 - t) * omega) / sinO;
      const b = Math.sin(t * omega) / sinO;
      const lift = 1 + Math.sin(t * Math.PI) * liftMax;
      const p = projectVec(a * x1 + b * x2, a * y1 + b * y2, a * z1 + b * z2, cx, cy, r, lift);
      if (p.z > 0.02) {
        if (!started) { ctx.moveTo(p.x, p.y); started = true; }
        else ctx.lineTo(p.x, p.y);
      } else {
        started = false;
      }
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Animated traveling pulse along arc
    const t = phase % 1;
    const a = Math.sin((1 - t) * omega) / sinO;
    const b = Math.sin(t * omega) / sinO;
    const lift = 1 + Math.sin(t * Math.PI) * liftMax;
    const pt = projectVec(a * x1 + b * x2, a * y1 + b * y2, a * z1 + b * z2, cx, cy, r, lift);
    if (pt.z > 0.05) {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 2.3, 0, Math.PI * 2);
      ctx.fillStyle = pulseColor;
      ctx.fill();
    }
  }

  const stars = Array.from({ length: 55 }, (_, i) => ({
    x: ((i * 97) % 100) / 100,
    y: ((i * 53) % 100) / 100,
    r: (i % 3) * 0.6 + 0.6,
    a: 0.2 + (i % 5) * 0.12
  }));

  function resize() {
    const rect = canvas.parentElement.getBoundingClientRect();
    canvas.width = rect.width * devicePixelRatio;
    canvas.height = rect.height * devicePixelRatio;
    ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  }
  window.addEventListener("resize", resize);
  resize();

  function project(latDeg, lonDeg, cx, cy, r) {
    const phi = (latDeg * Math.PI) / 180;
    const lam = (lonDeg * Math.PI) / 180;
    const dLam = lam + rotLon;

    const cosPhi = Math.cos(phi);
    const sinPhi = Math.sin(phi);
    const cosRot = Math.cos(rotLat);
    const sinRot = Math.sin(rotLat);

    const x3 = cosPhi * Math.sin(dLam);
    const y3 = sinPhi * cosRot - cosPhi * Math.cos(dLam) * sinRot;
    const z3 = sinPhi * sinRot + cosPhi * Math.cos(dLam) * cosRot;

    return {
      x: cx + x3 * r,
      y: cy - y3 * r,
      z: z3
    };
  }

  canvas.addEventListener("pointerdown", (e) => {
    dragging = true;
    targetRotLon = null;
    targetRotLat = null;
    lastX = e.clientX;
    lastY = e.clientY;
    downX = e.clientX;
    downY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener("pointermove", (e) => {
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    if (dragging) {
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      rotLon += dx * 0.007;
      rotLat = Math.max(-1.05, Math.min(1.05, rotLat + dy * 0.007));
      velLon = dx * 0.0025;
      lastX = e.clientX;
      lastY = e.clientY;
    }

    let closest = null;
    let minDist = 14;
    for (const pin of projectedPins) {
      const dist = Math.hypot(mx - pin.x, my - pin.y);
      if (dist < minDist) {
        minDist = dist;
        closest = pin.country;
      }
    }
    hoveredCountry = closest;
    canvas.style.cursor = dragging ? "grabbing" : hoveredCountry ? "pointer" : "grab";

    if (hoveredCountry) {
      tooltip.innerHTML = `${renderFlag(hoveredCountry, "sm")}<div><b>${esc(hoveredCountry.uzName || hoveredCountry.name)}</b><div style="font-size:0.75rem;color:var(--text-muted);">${esc(hoveredCountry.capital)}</div></div>`;
      tooltip.classList.add("visible");
    } else {
      tooltip.classList.remove("visible");
    }
  });

  canvas.addEventListener("pointerup", (e) => {
    const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
    dragging = false;
    if (moved < 6 && hoveredCountry) {
      openCountryModal(hoveredCountry);
    }
  });

  canvas.addEventListener("pointerleave", () => {
    dragging = false;
    hoveredCountry = null;
    tooltip.classList.remove("visible");
  });

  function draw() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const cx = w / 2;
    const cy = h / 2;
    const r = Math.min(w, h) * 0.36;

    ctx.clearRect(0, 0, w, h);

    // Starfield
    for (const s of stars) {
      ctx.fillStyle = `rgba(148, 163, 184, ${s.a})`;
      ctx.beginPath();
      ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Atmosphere glow
    const halo = ctx.createRadialGradient(cx, cy, r * 0.85, cx, cy, r * 1.28);
    halo.addColorStop(0, "rgba(59, 130, 246, 0.22)");
    halo.addColorStop(1, "rgba(59, 130, 246, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.28, 0, Math.PI * 2);
    ctx.fill();

    // Sphere body
    const grad = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.35, r * 0.08, cx, cy, r);
    grad.addColorStop(0, "#2563eb");
    grad.addColorStop(0.55, "#11244d");
    grad.addColorStop(1, "#070e1f");

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "rgba(147, 197, 253, 0.42)";
    ctx.stroke();

    // Graticule lines
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();

    ctx.strokeStyle = "rgba(255, 255, 255, 0.09)";
    ctx.lineWidth = 1;
    for (let lat = -60; lat <= 60; lat += 30) {
      ctx.beginPath();
      let started = false;
      for (let lon = -180; lon <= 180; lon += 10) {
        const p = project(lat, lon, cx, cy, r);
        if (p.z > 0) {
          if (!started) { ctx.moveTo(p.x, p.y); started = true; }
          else ctx.lineTo(p.x, p.y);
        } else {
          started = false;
        }
      }
      ctx.stroke();
    }

    for (let lon = -180; lon < 180; lon += 30) {
      ctx.beginPath();
      let started = false;
      for (let lat = -85; lat <= 85; lat += 8) {
        const p = project(lat, lon, cx, cy, r);
        if (p.z > 0) {
          if (!started) { ctx.moveTo(p.x, p.y); started = true; }
          else ctx.lineTo(p.x, p.y);
        } else {
          started = false;
        }
      }
      ctx.stroke();
    }

    // Continents (3D orthographic projection with limb clamping)
    ctx.fillStyle = "rgba(30, 82, 136, 0.58)";
    ctx.strokeStyle = "rgba(96, 165, 250, 0.36)";
    ctx.lineWidth = 1.1;
    for (const poly of WORLD_LANDMASSES) {
      const pts = [];
      let anyFront = false;
      for (const [lat, lon] of poly) {
        const p = project(lat, lon, cx, cy, r);
        if (p.z > 0) anyFront = true;
        if (p.z < 0) {
          const dx = p.x - cx;
          const dy = p.y - cy;
          const d = Math.hypot(dx, dy) || 1;
          pts.push({ x: cx + (dx / d) * r, y: cy + (dy / d) * r });
        } else {
          pts.push({ x: p.x, y: p.y });
        }
      }
      if (!anyFront || pts.length < 3) continue;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // Country Connection Lines (Geodesic Arcs)
    if (showGlobeLines) {
      const nowSec = performance.now() * 0.00035;
      const byName = new Map(countries.map((c) => [c.name, c]));
      ROUTE_PAIRS.forEach(([n1, n2], idx) => {
        const c1 = byName.get(n1);
        const c2 = byName.get(n2);
        if (c1 && c2) {
          drawCountryArc(c1, c2, cx, cy, r, "rgba(96, 165, 250, 0.34)", "#93c5fd", nowSec + idx * 0.17);
        }
      });
      if (compareIds.length >= 2) {
        const cmpList = compareIds.map((id) => countries.find((c) => c.id === id)).filter(Boolean);
        for (let i = 0; i < cmpList.length - 1; i++) {
          drawCountryArc(cmpList[i], cmpList[i + 1], cx, cy, r, "rgba(245, 158, 11, 0.72)", "#fcd34d", nowSec * 1.4 + i * 0.3);
        }
      }
      const doneList = countries.filter((c) => progressMap.get(c.id)?.completed);
      for (let i = 0; i < doneList.length - 1 && i < 12; i++) {
        drawCountryArc(doneList[i], doneList[i + 1], cx, cy, r, "rgba(16, 185, 129, 0.52)", "#6ee7b7", nowSec * 1.2 + i * 0.23);
      }
    }

    // Country Pins
    projectedPins = [];
    for (const c of countries) {
      const p = project(c.lat, c.lon, cx, cy, r);
      if (p.z <= 0.05) continue;

      const isDone = Boolean(progressMap.get(c.id)?.completed);
      const isCmp = compareIds.includes(c.id);
      const isHover = hoveredCountry && hoveredCountry.id === c.id;

      projectedPins.push({ country: c, x: p.x, y: p.y, z: p.z });

      const radius = isHover ? 6.5 : isDone || isCmp ? 4.2 : 2.9;
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      ctx.fillStyle = isHover
        ? "#ffffff"
        : isDone
        ? "#10b981"
        : isCmp
        ? "#f59e0b"
        : `rgba(147, 197, 253, ${0.45 + p.z * 0.55})`;
      ctx.fill();

      if (isHover || isDone) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius + 3.5, 0, Math.PI * 2);
        ctx.strokeStyle = isHover ? "rgba(255,255,255,0.65)" : "rgba(16,185,129,0.45)";
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    }

    if (!dragging) {
      if (targetRotLon !== null && targetRotLat !== null) {
        const diffLon = Math.atan2(Math.sin(targetRotLon - rotLon), Math.cos(targetRotLon - rotLon));
        const diffLat = targetRotLat - rotLat;
        rotLon += diffLon * 0.12;
        rotLat += diffLat * 0.12;
        if (Math.abs(diffLon) < 0.01 && Math.abs(diffLat) < 0.01) {
          targetRotLon = null;
          targetRotLat = null;
          velLon = 0.0018;
        }
      } else {
        rotLon += velLon;
        velLon = velLon * 0.96 + 0.0022 * 0.04;
      }
    }
    requestAnimationFrame(draw);
  }
  draw();
})();

// UI Language Switcher (UZ / EN / RU)
(function initI18n() {
  const UI_I18N = {
    uz: {
      nav_countries: "Davlatlar",
      nav_places: "Joylar",
      nav_languages: "Tillar",
      nav_how: "Yo‘nalishlar",
      nav_pricing: "Obuna",
      nav_sections: "Bo‘limlar",
      nav_tools: "Vositalar",
      places_eyebrow: "DUNYO MO‘JIZALARI VA SHAHARLAR",
      places_title: "Mashhur joylar<br /><span>jonli rasmlarda.</span>",
      places_desc: "Toshkent, Samarqand, Istanbul, Parij, Tokio, Dubay va boshqa mashhur shaharlarning haqiqiy rasmlari, ma’lumotlari va AI gid.",
      nav_quiz: " Viktorina",
      nav_studio: " So‘zlar & Writing",
      nav_compare: " Taqqoslash",
      nav_ai: " AI Ustoz ",
      nav_admin: "🛡️ Admin",
      hero_eyebrow: "BILIM CHEGARASIZ • 108 MAMLAKAT",
      hero_title: "Dunyoni <span>o‘rgan.</span><br />Chegaralarni<br />unut.",
      hero_text: "108 ta davlat bo‘yicha tarix, madaniyat, geografiya va tabiat darslari, interaktiv 3D globus hamda bilim testlari. Har bir davlatni kashf eting va ball to‘plang.",
      hero_start: "Bepul boshlash →",
      hero_studio: " So‘zlar & Writing",
      hero_voice: " AI Ovozli Ustoz",
      hero_quiz: " Viktorina",
      lang_eyebrow: "TILLAR AKADEMIYASI",
      lang_title: "Dunyo tillarini<br /><span>oson o‘rganing.</span>",
      lang_desc: "Har bir tilning jonli salomlashishi, talaffuzi, 20+ kundalik so‘zlari va World Teacher bilan ovozli mashqlar.",
      lang_all: " Barchasi",
      lang_popular: " Mashhur tillar",
      lang_europe: " Yevropa",
      lang_asia: " Osiyo va Sharq",
      lang_turkic: " Turk tillari",
      sub_eyebrow: "OBUNA REJALARI",
      sub_title: "Bilimga yo‘l<br /><span>ochiq.</span>",
      sub_desc: "Ro‘yxatdan o‘tgach 30 kun bepul foydalaning. O‘zingizga mos reja tanlang va barcha funksiyalarni oching.",
      sub_monthly: "Oylik",
      sub_yearly: "Yillik",
      sub_free_tag: "BEPUL",
      sub_free_cap: "Doimiy bepul kirish",
      sub_f1: "108 ta davlat katalogi va 3D globus",
      sub_f2: "Tarix, madaniyat va tabiat darslari",
      sub_f3: "Asosiy so‘zlar va talaffuz tinglash",
      sub_f4: "Brauzerda avtomatik saqlash",
      sub_btn_free: "Bepul boshlash →",
      sub_pop_tag: "30 KUN BEPUL",
      sub_pass_cap: "Promo kod orqali chegirma imkoniyati",
      sub_p1: "Barcha 2 900+ so‘z va Flashcards",
      sub_p2: "756+ bilim testi va Tezkor viktorina",
      sub_p3: "3 tagacha davlatni yonma-yon taqqoslash",
      sub_p4: "Payme, Click va karta orqali tezkor to‘lov",
      sub_btn_pass: "Obuna bo‘lish (30 kun bepul) →",
      sub_pro_tag: "ENG TO‘LIQ",
      sub_pro_cap: "Cheksiz World Teacher & Writing Studiyasi",
      sub_r1: "Cheksiz AI Ovozli Ustoz va jonli dialog",
      sub_r2: "AI Writing 100 ballik tekshiruv va tahlil",
      sub_r3: "AI bilan istalgan tilda yangi so‘z yaratish",
      sub_r4: "Barcha qurilmalarda profil sinxronizatsiyasi",
      sub_btn_pro: "Pro obunani tanlash →",
      sub_note: "✓ 108 ta davlat • ✓ 20+ til • ✓ Payme / Click / Uzcard • ✓ Istalgan vaqtda bekor qilish",
      cta_eyebrow: "YANGILIKLAR VA DARS REJALARI",
      cta_title: "Dunyo seni kutmoqda.",
      cta_desc: "Haftalik yangi so‘zlar to‘plami, til maslahatlari va maxsus chegirmalar uchun obuna bo‘ling.",
      cta_sub_btn: "Obuna bo‘lish ",
      cta_account_btn: "Hisob yaratish ↗",
      cta_pass_btn: " Obunani faollashtirish",
      footer_about: "108 ta davlat, 20+ til, interaktiv 3D globus, Writing studiyasi va World Teacher Ovozli Ustoz platformasi.",
      footer_nav: "Bo‘limlar",
      footer_tools: "O‘quv vositalari"
    },
    en: {
      nav_countries: "Countries",
      nav_places: "Places",
      nav_languages: "Languages",
      nav_how: "Tracks",
      nav_pricing: "Subscribe",
      nav_sections: "Sections",
      nav_tools: "Tools",
      places_eyebrow: "WORLD WONDERS & CITIES",
      places_title: "Famous places<br /><span>in real photos.</span>",
      places_desc: "Real photos, stories, and AI guide for Tashkent, Samarkand, Istanbul, Paris, Tokyo, Dubai, and world landmarks.",
      nav_quiz: " Quiz",
      nav_studio: " Words & Writing",
      nav_compare: " Compare",
      nav_ai: " AI Tutor ",
      nav_admin: "🛡️ Admin",
      hero_eyebrow: "KNOWLEDGE WITHOUT BORDERS • 108 COUNTRIES",
      hero_title: "Explore the <span>world.</span><br />Forget every<br />border.",
      hero_text: "Interactive 3D globe, history, culture, nature lessons across 108 countries, multi-language vocabulary, writing studio, and voice AI tutor.",
      hero_start: "Start Free →",
      hero_studio: " Words & Writing",
      hero_voice: " AI Voice Tutor",
      hero_quiz: " Quick Quiz",
      lang_eyebrow: "LANGUAGES ACADEMY",
      lang_title: "Learn world<br /><span>languages easily.</span>",
      lang_desc: "Native greetings, phonetic pronunciation, 20+ essential words per language, and live World Teacher voice practice.",
      lang_all: " All",
      lang_popular: " Popular",
      lang_europe: " European",
      lang_asia: " Asian & Eastern",
      lang_turkic: " Turkic",
      sub_eyebrow: "SUBSCRIPTION PLANS",
      sub_title: "Open your path<br /><span>to knowledge.</span>",
      sub_desc: "Enjoy 30 days free after signing up. Pick the plan that fits your learning goals.",
      sub_monthly: "Monthly",
      sub_yearly: "Yearly",
      sub_free_tag: "FREE",
      sub_free_cap: "Always free access",
      sub_f1: "108-country atlas & interactive 3D globe",
      sub_f2: "History, culture, and nature lessons",
      sub_f3: "Essential phrases & audio pronunciation",
      sub_f4: "Automatic browser progress saving",
      sub_btn_free: "Start Free →",
      sub_pop_tag: "30 DAYS FREE",
      sub_pass_cap: "First 30 days free trial • WORLD30 promo",
      sub_p1: "All 2,900+ words & interactive Flashcards",
      sub_p2: "756+ quiz questions & Global challenge",
      sub_p3: "Side-by-side comparison of up to 3 countries",
      sub_p4: "Fast checkout via Payme, Click, or card",
      sub_btn_pass: "Subscribe (30 Days Free) →",
      sub_pro_tag: "ALL ACCESS",
      sub_pro_cap: "Unlimited World Teacher & Writing Studio",
      sub_r1: "Unlimited AI Voice Tutor & live conversation",
      sub_r2: "AI Writing 100-point grading & corrections",
      sub_r3: "Generate custom AI word lists in any language",
      sub_r4: "Cross-device profile & progress sync",
      sub_btn_pro: "Choose Pro Plan →",
      sub_note: "✓ 108 countries • ✓ 20+ languages • ✓ Payme / Click / Card • ✓ Cancel anytime",
      cta_eyebrow: "NEWSLETTER & STUDY PLANS",
      cta_title: "The world awaits you.",
      cta_desc: "Subscribe for weekly vocabulary packs, study tips, and exclusive membership offers.",
      cta_sub_btn: "Subscribe ",
      cta_account_btn: "Create Account ↗",
      cta_pass_btn: " Activate Subscription",
      footer_about: "108 countries, 20+ languages, interactive 3D globe, Writing studio, and World Teacher Voice Tutor.",
      footer_nav: "Sections",
      footer_tools: "Learning Tools"
    },
    ru: {
      nav_countries: "Страны",
      nav_places: "Места",
      nav_languages: "Языки",
      nav_how: "Направления",
      nav_pricing: "Подписка",
      nav_sections: "Разделы",
      nav_tools: "Инструменты",
      places_eyebrow: "ЧУДЕСА СВЕТА И ГОРОДА",
      places_title: "Знаменитые места<br /><span>в реальных фото.</span>",
      places_desc: "Реальные фото, факты и AI-гид по Ташкенту, Самарканду, Стамбулу, Парижу, Токио, Дубаю и другим городам.",
      nav_quiz: " Викторина",
      nav_studio: " Слова & Writing",
      nav_compare: " Сравнение",
      nav_ai: " AI Учитель ",
      nav_admin: "🛡️ Админ",
      hero_eyebrow: "ЗНАНИЯ БЕЗ ГРАНИЦ • 108 СТРАН",
      hero_title: "Изучай <span>мир.</span><br />Забудь про<br />границы.",
      hero_text: "Интерактивный 3D-глобус, уроки истории, культуры и природы по 108 странам, словари, Writing-студия и голосовой AI-наставник.",
      hero_start: "Начать бесплатно →",
      hero_studio: " Слова & Writing",
      hero_voice: " Голосовой AI",
      hero_quiz: " Викторина",
      lang_eyebrow: "АКАДЕМИЯ ЯЗЫКОВ",
      lang_title: "Изучайте языки мира<br /><span>легко и быстро.</span>",
      lang_desc: "Живые приветствия, произношение, 20+ базовых слов для каждого языка и голосовой диалог с World Teacher.",
      lang_all: " Все",
      lang_popular: " Популярные",
      lang_europe: " Европейские",
      lang_asia: " Азия и Восток",
      lang_turkic: " Тюркские",
      sub_eyebrow: "ТАРИФЫ ПОДПИСКИ",
      sub_title: "Путь к знаниям<br /><span>открыт.</span>",
      sub_desc: "Получите 30 дней бесплатно после регистрации. Выберите удобный тариф и откройте все возможности.",
      sub_monthly: "Ежемесячно",
      sub_yearly: "Ежегодно",
      sub_free_tag: "БЕСПЛАТНО",
      sub_free_cap: "Базовый доступ навсегда",
      sub_f1: "Атлас 108 стран и 3D-глобус",
      sub_f2: "Уроки истории, культуры и природы",
      sub_f3: "Базовые фразы и озвучка произношения",
      sub_f4: "Автосохранение прогресса в браузере",
      sub_btn_free: "Начать бесплатно →",
      sub_pop_tag: "30 ДНЕЙ БЕСПЛАТНО",
      sub_pass_cap: "Пробный период 30 дней • Промо WORLD30",
      sub_p1: "Более 2 900 слов и флэш-карточки",
      sub_p2: "756+ вопросов и быстрая викторина",
      sub_p3: "Сравнение до 3 стран одновременно",
      sub_p4: "Быстрая оплата через Payme, Click или карту",
      sub_btn_pass: "Подписаться (30 дней бесплатно) →",
      sub_pro_tag: "ВСЁ ВКЛЮЧЕНО",
      sub_pro_cap: "Безлимитный World Teacher и Writing-студия",
      sub_r1: "Безлимитный голосовой AI-учитель и диалоги",
      sub_r2: "Проверка эссе и Writing на 100 баллов",
      sub_r3: "Генерация новых слов через AI на любом языке",
      sub_r4: "Синхронизация прогресса между устройствами",
      sub_btn_pro: "Выбрать Pro тариф →",
      sub_note: "✓ 108 стран • ✓ 20+ языков • ✓ Payme / Click / Карта • ✓ Отмена в любой момент",
      cta_eyebrow: "РАССЫЛКА И УЧЕБНЫЕ ПЛАНЫ",
      cta_title: "Весь мир ждёт тебя.",
      cta_desc: "Подпишитесь на еженедельные подборки слов, советы по обучению и специальные скидки.",
      cta_sub_btn: "Подписаться ",
      cta_account_btn: "Создать аккаунт ↗",
      cta_pass_btn: " Активировать подписку",
      footer_about: "108 стран, 20+ языков, интерактивный 3D-глобус, Writing-студия и голосовой World Teacher.",
      footer_nav: "Разделы",
      footer_tools: "Инструменты"
    }
  };

  const langSelect = document.getElementById("uiLangSelect");
  let activeUiLang = localStorage.getItem(STORAGE_KEYS.uiLang) || "uz";
  if (!UI_I18N[activeUiLang]) activeUiLang = "uz";

  function applyUiLanguage(lang) {
    const dict = UI_I18N[lang] || UI_I18N.uz;
    activeUiLang = lang;
    localStorage.setItem(STORAGE_KEYS.uiLang, lang);
    document.documentElement.lang = lang;
    if (langSelect) langSelect.value = lang;

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const k = el.dataset.i18n;
      if (dict[k]) el.textContent = dict[k];
    });
    document.querySelectorAll("[data-i18n-html]").forEach((el) => {
      const k = el.dataset.i18nHtml;
      if (dict[k]) el.innerHTML = dict[k];
    });
  }

  langSelect?.addEventListener("change", (e) => {
    applyUiLanguage(e.target.value);
    const labels = { uz: "O‘zbekcha", en: "English", ru: "Русский" };
    showToast(`Til: ${labels[e.target.value] || e.target.value}`);
  });

  applyUiLanguage(activeUiLang);
})();

// World Languages Academy Explorer
(function initLanguagesSection() {
  const grid = document.getElementById("languagesGrid");
  const searchEl = document.getElementById("langSearchInput");
  const moreBtn = document.getElementById("showMoreLanguagesBtn");
  if (!grid) return;

  const LANGUAGE_CATALOG = [
    { code: "en", name: "Ingliz tili (English)", native: "English", flag: "🇬🇧", greeting: "Hello! How are you?", pron: "Hel-lo! Hau ar yu?", speechLang: "en-US", sampleCountry: "United Kingdom", cat: ["popular", "europe"] },
    { code: "uz", name: "O‘zbek tili", native: "O‘zbekcha", flag: "🇺🇿", greeting: "Assalomu alaykum!", pron: "As-sa-lo-mu a-lay-kum", speechLang: "uz-UZ", sampleCountry: "Uzbekistan", cat: ["popular", "asia", "turkic"] },
    { code: "tr", name: "Turk tili (Türkçe)", native: "Türkçe", flag: "🇹🇷", greeting: "Merhaba! Nasılsınız?", pron: "Mer-ha-ba! Na-sil-si-niz", speechLang: "tr-TR", sampleCountry: "Turkey", cat: ["popular", "turkic", "europe", "asia"] },
    { code: "ar", name: "Arab tili (العربية)", native: "العربية", flag: "🇸🇦", greeting: "Marhaban! Kayfa haluk?", pron: "Mar-ha-ban! Kay-fa ha-luk", speechLang: "ar-SA", sampleCountry: "Saudi Arabia", cat: ["popular", "asia"] },
    { code: "ja", name: "Yapon tili (日本語)", native: "日本語", flag: "🇯🇵", greeting: "Konnichiwa! (こんにちは)", pron: "Kon-ni-chi-wa", speechLang: "ja-JP", sampleCountry: "Japan", cat: ["popular", "asia"] },
    { code: "ko", name: "Koreys tili (한국어)", native: "한국어", flag: "🇰🇷", greeting: "Annyeonghaseyo! (안녕하세요)", pron: "An-nyong-ha-se-yo", speechLang: "ko-KR", sampleCountry: "South Korea", cat: ["popular", "asia"] },
    { code: "zh", name: "Xitoy tili (中文)", native: "中文", flag: "🇨🇳", greeting: "Nǐ hǎo! (你好)", pron: "Ni xao", speechLang: "zh-CN", sampleCountry: "China", cat: ["popular", "asia"] },
    { code: "ru", name: "Rus tili (Русский)", native: "Русский", flag: "🇷🇺", greeting: "Здравствуйте!", pron: "Zdrast-vuy-te", speechLang: "ru-RU", sampleCountry: "Russia", cat: ["popular", "europe", "asia"] },
    { code: "fr", name: "Fransuz tili (Français)", native: "Français", flag: "🇫🇷", greeting: "Bonjour! Ça va?", pron: "Bon-jur! Sa va?", speechLang: "fr-FR", sampleCountry: "France", cat: ["popular", "europe"] },
    { code: "de", name: "Nemis tili (Deutsch)", native: "Deutsch", flag: "🇩🇪", greeting: "Guten Tag!", pron: "Gu-ten tag", speechLang: "de-DE", sampleCountry: "Germany", cat: ["popular", "europe"] },
    { code: "es", name: "Ispan tili (Español)", native: "Español", flag: "🇪🇸", greeting: "¡Hola! ¿Qué tal?", pron: "O-la! Ke tal?", speechLang: "es-ES", sampleCountry: "Spain", cat: ["popular", "europe"] },
    { code: "it", name: "Italyan tili (Italiano)", native: "Italiano", flag: "🇮🇹", greeting: "Ciao! Buongiorno!", pron: "Chao! Buon-jor-no", speechLang: "it-IT", sampleCountry: "Italy", cat: ["europe"] },
    { code: "pt", name: "Portugal tili (Português)", native: "Português", flag: "🇵🇹", greeting: "Olá! Tudo bem?", pron: "O-la! Tu-du bem?", speechLang: "pt-PT", sampleCountry: "Portugal", cat: ["europe"] },
    { code: "fa", name: "Fors tili (فارسی)", native: "فارسی", flag: "🇮🇷", greeting: "Salām! Khosh āmadid!", pron: "Sa-lom! Xosh o-ma-did", speechLang: "fa-IR", sampleCountry: "Iran", cat: ["asia"] },
    { code: "hi", name: "Hind tili (हिन्दी)", native: "हिन्दी", flag: "🇮🇳", greeting: "Namaste! (नमस्ते)", pron: "Na-mas-te", speechLang: "hi-IN", sampleCountry: "India", cat: ["asia"] },
    { code: "kk", name: "Qozoq tili (Қазақша)", native: "Қазақша", flag: "🇰🇿", greeting: "Sälemetsiz be!", pron: "Sa-le-met-siz be", speechLang: "kk-KZ", sampleCountry: "Kazakhstan", cat: ["asia", "turkic"] },
    { code: "az", name: "Ozarbayjon tili", native: "Azərbaycanca", flag: "🇦🇿", greeting: "Salam! Necəsiniz?", pron: "Sa-lam! Ne-ja-si-niz", speechLang: "az-AZ", sampleCountry: "Azerbaijan", cat: ["asia", "turkic"] },
    { code: "id", name: "Indonez tili", native: "Bahasa Indonesia", flag: "🇮🇩", greeting: "Selamat pagi!", pron: "Se-la-mat pa-gi", speechLang: "id-ID", sampleCountry: "Indonesia", cat: ["asia"] }
  ];

  let activeCat = "all";
  let searchQuery = "";
  let visibleCount = 8;

  function renderLanguages() {
    const filtered = LANGUAGE_CATALOG.filter((item) => {
      const catOk = activeCat === "all" || item.cat.includes(activeCat);
      const q = searchQuery.trim().toLowerCase();
      const qOk = !q || `${item.name} ${item.native} ${item.greeting} ${item.code}`.toLowerCase().includes(q);
      return catOk && qOk;
    });
    const visible = filtered.slice(0, visibleCount);
    if (moreBtn) {
      moreBtn.hidden = filtered.length <= visibleCount;
      moreBtn.textContent = `Yana ${Math.max(0, Math.min(8, filtered.length - visibleCount))} ta ko‘rsatish`;
    }

    grid.innerHTML = visible.map((item) => {
      const sampleC = countries.find((c) => c.name === item.sampleCountry) || countries[0];
      const speakersCount = countries.filter((c) => String(c.speechLang || "").toLowerCase().startsWith(item.code)).length || 1;
      const wordCount = typeof getCountryVocabulary === "function" && sampleC ? getCountryVocabulary(sampleC).length : 20;

      return `
        <article class="lang-card">
          <div class="lang-card-head">
            <div class="lang-card-title">
              ${sampleC ? renderFlag(sampleC, "sm") : `<span>${item.flag}</span>`}
              <div>
                <h3>${esc(item.name)}</h3>
                <div class="lang-card-meta">${speakersCount} davlat • ${wordCount}+ so‘z</div>
              </div>
            </div>
            <span class="vocab-tag">${esc(item.native)}</span>
          </div>
          <div class="lang-greeting-box">
            <div>
              <strong>${esc(item.greeting)}</strong>
              <small>${esc(item.pron)}</small>
            </div>
            <button class="btn btn-ghost btn-sm" type="button" data-lang-speak="${esc(item.code)}" title="Tinglash"></button>
          </div>
          <div class="lang-card-actions">
            <button class="btn btn-primary btn-sm" type="button" data-lang-study="${sampleC?.id || 1}"> So‘zlar</button>
            <button class="btn btn-outline btn-sm" type="button" data-lang-voice="${sampleC?.id || 1}"> AI Mashq</button>
          </div>
        </article>
      `;
    }).join("") || `<div style="color:var(--text-muted);padding:1rem;">Mos til topilmadi.</div>`;

    grid.querySelectorAll("[data-lang-speak]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = LANGUAGE_CATALOG.find((x) => x.code === btn.dataset.langSpeak);
        if (item) speakPhrase(item.greeting, item.speechLang, 0.94);
      });
    });

    grid.querySelectorAll("[data-lang-study]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const cid = Number(btn.dataset.langStudy);
        if (window.openStudioForCountry) window.openStudioForCountry(cid);
      });
    });

    grid.querySelectorAll("[data-lang-voice]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const c = countries.find((x) => x.id === Number(btn.dataset.langVoice));
        if (c && window.openAiVoiceForCountry) window.openAiVoiceForCountry(c);
      });
    });
  }

  document.querySelectorAll("#langFilterPills [data-lang-cat]").forEach((pill) => {
    pill.addEventListener("click", () => {
      activeCat = pill.dataset.langCat;
      visibleCount = 8;
      document.querySelectorAll("#langFilterPills [data-lang-cat]").forEach((p) => p.classList.toggle("active", p === pill));
      renderLanguages();
    });
  });

  searchEl?.addEventListener("input", debounce(() => {
    searchQuery = searchEl.value;
    visibleCount = 8;
    renderLanguages();
  }));
  moreBtn?.addEventListener("click", () => {
    visibleCount += 8;
    renderLanguages();
  });

  renderLanguages();
})();

// Subscription Plans, Checkout Modal & Newsletter Subscribe
(function initSubscribeAndNewsletter() {
  const passPriceEl = document.getElementById("passPriceValue");
  const passUnitEl = document.getElementById("passPriceUnit");
  const proPriceEl = document.getElementById("proPriceValue");
  const proUnitEl = document.getElementById("proPriceUnit");
  const subPlanSelect = document.getElementById("subPlanSelect");
  const subPromoInput = document.getElementById("subPromoInput");
  const subTotalLabel = document.getElementById("subTotalLabel");
  const subForm = document.getElementById("subscribeForm");
  const subMsg = document.getElementById("subscribeMessage");
  const subContactInput = document.getElementById("subContactInput");
  const footerSubBadge = document.getElementById("footerSubBadge");

  let billingCycle = "monthly"; // "monthly" | "yearly"

  function updateBillingUi() {
    if (!passPriceEl || !proPriceEl) return;
    if (billingCycle === "yearly") {
      passPriceEl.textContent = "27 000";
      passUnitEl.textContent = "UZS / yil";
      proPriceEl.textContent = "81 000";
      proUnitEl.textContent = "UZS / yil";
      if (subPlanSelect) {
        subPlanSelect.options[0].textContent = "World Academy Pass — 27 000 UZS / yil (-25%)";
        subPlanSelect.options[1].textContent = "Pro Polyglot + AI — 81 000 UZS / yil (-25%)";
      }
    } else {
      passPriceEl.textContent = "3 000";
      passUnitEl.textContent = "UZS / oy";
      proPriceEl.textContent = "9 000";
      proUnitEl.textContent = "UZS / oy";
      if (subPlanSelect) {
        subPlanSelect.options[0].textContent = "World Academy Pass — 3 000 UZS / oy";
        subPlanSelect.options[1].textContent = "Pro Polyglot + AI — 9 000 UZS / oy";
      }
    }
    updateSubSummary();
  }

  function updateSubSummary() {
    if (!subTotalLabel || !subPlanSelect) return;
    const promo = String(subPromoInput?.value || "").trim().toUpperCase();
    const isPro = subPlanSelect.value === "pro";
    if (promo === "WORLD30") {
      subTotalLabel.textContent = "0 UZS (30 kun bepul sinov!)";
      return;
    }
    if (billingCycle === "yearly") {
      subTotalLabel.textContent = isPro ? "81 000 UZS / yil" : "27 000 UZS / yil";
    } else {
      subTotalLabel.textContent = isPro ? "9 000 UZS / oy" : "3 000 UZS / oy";
    }
  }

  function renderFooterSubBadge() {
    if (!footerSubBadge) return;
    try {
      const sub = JSON.parse(localStorage.getItem(STORAGE_KEYS.subscription) || "null");
      if (sub?.active) {
        footerSubBadge.innerHTML = `<span class="badge done">✓ Obuna faol: ${esc(sub.plan === "pro" ? "Pro Polyglot + AI" : "World Academy Pass")}</span>`;
        return;
      }
    } catch {}
    footerSubBadge.textContent = "30 kunlik bepul sinov mavjud";
  }

  window.openSubscribeModal = (defaultPlan = "pass") => {
    if (!subscribeModal) return;
    if (subPlanSelect) subPlanSelect.value = defaultPlan;
    if (subContactInput && currentUser?.email && !subContactInput.value) {
      subContactInput.value = currentUser.email;
    }
    if (subMsg) subMsg.textContent = "";
    updateSubSummary();
    subscribeModal.classList.add("open");
  };

  document.querySelectorAll("#billingToggle button").forEach((btn) => {
    btn.addEventListener("click", () => {
      billingCycle = btn.dataset.billing || "monthly";
      document.querySelectorAll("#billingToggle button").forEach((b) => b.classList.toggle("active", b === btn));
      updateBillingUi();
    });
  });

  document.querySelectorAll(".subscribe-trigger").forEach((btn) => {
    btn.addEventListener("click", () => window.openSubscribeModal(btn.dataset.plan || "pass"));
  });

  document.getElementById("ctaSubModalBtn")?.addEventListener("click", () => window.openSubscribeModal("pass"));
  document.getElementById("footerSubLink")?.addEventListener("click", () => window.openSubscribeModal("pass"));
  subPlanSelect?.addEventListener("change", updateSubSummary);
  subPromoInput?.addEventListener("input", updateSubSummary);

  subForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = Object.fromEntries(new FormData(subForm).entries());
    const submitButton = subForm.querySelector('button[type="submit"]');
    if (submitButton) submitButton.disabled = true;
    try {
      const order = await submitWorldAcademyOrder({
        plan: fd.plan || "pass",
        method: fd.method || "payme",
        billing: billingCycle,
        contact: String(fd.contact || "").trim(),
        promo: String(fd.promo || "").trim().toUpperCase()
      });
      if (subMsg) {
        subMsg.style.color = "var(--accent)";
        subMsg.textContent = `Buyurtma ${order.orderId} tekshiruv uchun yuborildi. Tasdiqlanmaguncha obuna faollashmaydi.`;
      }
      showToast("Buyurtma tekshiruv uchun yuborildi.", "success");
      setTimeout(() => subscribeModal?.classList.remove("open"), 1500);
    } catch (error) {
      if (subMsg) {
        subMsg.style.color = "var(--danger)";
        subMsg.textContent = error.message || "Buyurtmani yuborib bo‘lmadi.";
      }
      showToast(error.message || "Buyurtmani yuborib bo‘lmadi.", "error");
    } finally {
      if (submitButton) submitButton.disabled = false;
    }
  });

  const newsletterForm = document.getElementById("newsletterForm");
  const newsletterEmail = document.getElementById("newsletterEmail");
  const newsletterStatus = document.getElementById("newsletterStatus");

  const savedNews = localStorage.getItem(STORAGE_KEYS.newsletter);
  if (savedNews && newsletterStatus) {
    newsletterStatus.textContent = `✓ Obuna faol: ${savedNews}`;
  }

  newsletterForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = String(newsletterEmail?.value || "").trim();
    if (!email) return;
    try {
      await api("/api/subscribe", {
        method: "POST",
        body: JSON.stringify({ type: "newsletter", email })
      });
      localStorage.setItem(STORAGE_KEYS.newsletter, email);
      if (newsletterStatus) newsletterStatus.textContent = `✓ Rahmat! ${email} yangiliklarga obuna qilindi.`;
      if (newsletterEmail) newsletterEmail.value = "";
      showToast("Yangiliklarga muvaffaqiyatli obuna bo‘ldingiz!", "success");
    } catch (error) {
      if (newsletterStatus) newsletterStatus.textContent = error.message || "Obuna bo‘lmadi. Qaytadan urinib ko‘ring.";
      showToast(error.message || "Yangiliklarga obuna bo‘lmadi.", "error");
    }
  });

  updateBillingUi();
  renderFooterSubBadge();
})();

// Famous Places & Real Landmark Photos Gallery
(function initPlacesGallery() {
  const grid = document.getElementById("placesGrid");
  const searchEl = document.getElementById("placesSearchInput");
  const moreBtn = document.getElementById("showMorePlacesBtn");
  if (!grid || typeof FEATURED_PLACES === "undefined") return;

  let activeCat = "all";
  let query = "";
  let visibleCount = 8;

  function renderPlaces() {
    const filtered = FEATURED_PLACES.filter((p) => {
      const cOk = activeCat === "all" || p.cat === activeCat;
      const q = query.trim().toLowerCase();
      const qOk = !q || `${p.title} ${p.subtitle} ${p.countryName} ${p.wikiTitle}`.toLowerCase().includes(q);
      return cOk && qOk;
    });
    const visible = filtered.slice(0, visibleCount);
    const photoController = beginPhotoScope("featuredPlaces");
    if (moreBtn) {
      moreBtn.hidden = filtered.length <= visibleCount;
      moreBtn.textContent = `Yana ${Math.max(0, Math.min(8, filtered.length - visibleCount))} ta ko‘rsatish`;
    }

    grid.innerHTML = visible.map((p, idx) => {
      const poster = makePlacePosterSvg(p.title, p.subtitle);
      return `
        <article class="place-card">
          <div class="place-thumb-wrap" data-pzoom="${idx}">
            <img id="fplaceImg-${idx}" src="${poster}" alt="${esc(p.title)}" loading="lazy" />
            <span class="place-thumb-badge">${esc(p.badge)}</span>
          </div>
          <div class="place-card-body">
            <h3>${esc(p.title)}</h3>
            <p>${esc(p.subtitle)}</p>
            <div class="place-card-actions">
              <button class="btn btn-outline btn-sm" type="button" data-pcountry="${esc(p.countryName)}"> Dars</button>
              <button class="btn btn-primary btn-sm" type="button" data-pai="${idx}"> AI + Rasm</button>
            </div>
          </div>
        </article>
      `;
    }).join("") || `<div style="color:var(--text-muted);padding:1rem;">Mos joy topilmadi.</div>`;
    grid.querySelectorAll(".place-thumb-wrap img").forEach((img) => bindPosterFallback(img));

    visible.forEach(async (p, idx) => {
      let photo;
      try {
        photo = await fetchLivePhoto(p.wikiTitle, p.title, photoController.signal);
      } catch {
        return;
      }
      const imgEl = document.getElementById(`fplaceImg-${idx}`);
      if (!photoController.signal.aborted && imgEl?.isConnected && photo?.url) imgEl.src = photo.url;
    });

    grid.querySelectorAll("[data-pzoom]").forEach((el) => {
      el.addEventListener("click", async () => {
        const p = filtered[Number(el.dataset.pzoom)];
        if (!p) return;
        const photo = await fetchLivePhoto(p.wikiTitle, p.title);
        openLightbox(p.title, photo.url, p.subtitle);
      });
    });

    grid.querySelectorAll("[data-pcountry]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const c = countries.find((x) => x.name === btn.dataset.pcountry);
        if (c) openCountryModal(c);
      });
    });

    grid.querySelectorAll("[data-pai]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const p = filtered[Number(btn.dataset.pai)];
        if (!p || !window.openAiWithPrompt) return;
        const c = countries.find((x) => x.name === p.countryName) || null;
        window.openAiWithPrompt(`${p.title} haqida juda batafsil tarix, qiziqarli faktlar va rasmlari bilan ma’lumot ber.`, c);
      });
    });
  }

  document.querySelectorAll("#placesFilterPills [data-place-cat]").forEach((pill) => {
    pill.addEventListener("click", () => {
      activeCat = pill.dataset.placeCat;
      visibleCount = 8;
      document.querySelectorAll("#placesFilterPills [data-place-cat]").forEach((p) => p.classList.toggle("active", p === pill));
      renderPlaces();
    });
  });

  searchEl?.addEventListener("input", debounce(() => {
    query = searchEl.value;
    visibleCount = 8;
    renderPlaces();
  }));
  moreBtn?.addEventListener("click", () => {
    visibleCount += 8;
    renderPlaces();
  });

  renderPlaces();
})();

// Spotlight Quick Search (Ctrl+K)
(function initSpotlightSearch() {
  if (!spotlightModal) return;
  const inp = document.getElementById("spotlightInput");
  const resultsBox = document.getElementById("spotlightResults");

  function renderResults(rawQ) {
    const q = String(rawQ || "").trim().toLowerCase();
    const items = [];

    // Countries match
    const cMatches = countries.filter((c) => !q || `${c.name} ${c.uzName} ${c.capital} ${c.lang}`.toLowerCase().includes(q)).slice(0, 6);
    for (const c of cMatches) {
      items.push({
        icon: "",
        title: `${c.uzName || c.name} — ${c.capital}`,
        sub: `${c.region} • ${c.lang} • Salom: "${c.greeting}"`,
        action: () => {
          spotlightModal.classList.remove("open");
          openCountryModal(c);
        }
      });
    }

    // Famous places match
    if (typeof FEATURED_PLACES !== "undefined") {
      const pMatches = FEATURED_PLACES.filter((p) => !q || `${p.title} ${p.subtitle}`.toLowerCase().includes(q)).slice(0, 3);
      for (const p of pMatches) {
        items.push({
          icon: "",
          title: p.title,
          sub: p.subtitle,
          action: () => {
            spotlightModal.classList.remove("open");
            if (window.openAiWithPrompt) window.openAiWithPrompt(`${p.title} haqida rasmlari bilan batafsil ma’lumot ber.`);
          }
        });
      }
    }

    // Always offer direct AI ask option
    if (q) {
      items.push({
        icon: "",
        title: `AI Ustozdan so‘rash: "${rawQ}"`,
        sub: "World Teacher orqali batafsil javob va rasmlar olish",
        action: () => {
          spotlightModal.classList.remove("open");
          if (window.openAiWithPrompt) window.openAiWithPrompt(rawQ);
        }
      });
    }

    resultsBox.innerHTML = items.map((it, i) => `
      <button class="spotlight-item" type="button" data-spot="${i}">
        <div>
          <strong>${it.icon} ${esc(it.title)}</strong>
          <div style="font-size:0.78rem;color:var(--text-muted);">${esc(it.sub)}</div>
        </div>
        <span style="color:var(--primary);font-weight:700;">↗</span>
      </button>
    `).join("");

    resultsBox.querySelectorAll("[data-spot]").forEach((btn) => {
      btn.addEventListener("click", () => items[Number(btn.dataset.spot)]?.action());
    });
  }

  function openSpotlight() {
    if (inp) inp.value = "";
    renderResults("");
    spotlightModal.classList.add("open");
    setTimeout(() => inp?.focus(), 50);
  }

  document.getElementById("navSpotlightBtn")?.addEventListener("click", openSpotlight);
  inp?.addEventListener("input", debounce(() => renderResults(inp.value)));
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      openSpotlight();
    }
  });
})();

renderHeaderActions();
loadCountries();
loadSession();

const API_BASE = window.WORLD_ACADEMY_API_BASE || "";

async function submitWorldAcademyOrder(orderData) {
  const res = await fetch(`${API_BASE}/api/orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(orderData)
  });
  let data;
  try {
    data = await res.json();
  } catch {
    throw new Error("Buyurtma xizmati noto‘g‘ri javob qaytardi.");
  }
  if (!res.ok || !data.ok) throw new Error(data.error || "Buyurtma yuborilmadi.");
  return data;
}

window.addEventListener("offline", () => showToast("Internet aloqasi uzildi.", "error"));
window.addEventListener("online", () => showToast("Internet aloqasi tiklandi.", "success"));