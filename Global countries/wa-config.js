/* World Academy — Central Config, Telegram Logging, Paid Places, Timers, Promo Validation & Smart Search */
(function () {
  "use strict";

  const TELEGRAM_BOT_USERNAME = "world_academy_bot";
  const PAYME_MERCHANT_ID = ""; // Set in .env / Netlify Environment Variables when ready
  const SITE_URL = "https://subtle-sunburst-ad563f.netlify.app";
  const SITE_NAME = "World Academy";
  const NOTIFY_ENDPOINT = "/.netlify/functions/telegram-notify";

  const KEYS = {
    customCountries: "wa_custom_countries_v2",
    countryOverrides: "wa_country_overrides_v1",
    deletedCountries: "wa_country_deleted_v1",
    paidTimers: "wa_paid_timers_v1",
    tgLog: "wa_tg_log_v1",
    user: "wa_local_user_v2",
    progress: "wa_progress_v2",
    favorites: "wa_favorites_v2",
    adminSession: "wa_admin_session_v1",
    adminToken: "wa_admin_token_v1",
    theme: "wa_theme_v2",
    settings: "wa_site_settings_v1",
    paymentHistory: "wa_payment_history_v1",
    paidPlacesLocal: "wa_paid_places_v1",
    promosLocal: "wa_promo_codes_v1",
    adminsLocal: "wa_admins_local_v1"
  };

  const DEFAULT_PAID_PRICES = {
    "United States": 19000,
    "United Kingdom": 15000,
    "Japan": 15000,
    "South Korea": 12000,
    "France": 14000,
    "Germany": 14000,
    "Italy": 12000,
    "Switzerland": 18000,
    "United Arab Emirates": 15000,
    "Canada": 15000,
    "Australia": 14000,
    "Singapore": 13000,
    "Norway": 16000,
    "Sweden": 13000,
    "Netherlands": 12000,
    "Spain": 11000,
    "Turkey": 9000,
    "China": 11000,
    "New Zealand": 14000,
    "Qatar": 13000,
    "Saudi Arabia": 12000,
    "Iceland": 15000,
    "Austria": 11000,
    "Maldives": 10000
  };
  const DEFAULT_PAID_TIMER_MINUTES = 45;

  const DEFAULT_PAID_PLACES = [
    {
      id: 1,
      slug: "registan-night",
      title: "Registon tungi nurlari",
      country_name: "Uzbekistan",
      category: "Tarixiy tajriba",
      price: 12000,
      timer_minutes: 45,
      image_path: "assets/place-registan.jpg",
      summary: "Samarqanddagi Registon maydonining tungi chiroqlari, Ulug'bek, Sherdor va Tillakori madrasalarining tarixiy sirlari.",
      highlights: "Tungi yorug'lik shousi|3 ta madrasa arxitekturasi|Ipak yo'li tarixiy hikoyalari"
    },
    {
      id: 2,
      slug: "cappadocia-balloons",
      title: "Kapadokiya havo sharlari",
      country_name: "Turkey",
      category: "Sarguzasht",
      price: 15000,
      timer_minutes: 45,
      image_path: "assets/place-cappadocia.jpg",
      summary: "Tong saharda yuzlab havo sharlari ostidagi vulqon vodiylari va qadimiy yerosti shaharlari bo'ylab sayohat.",
      highlights: "Tonggi parvoz marshruti|Yerosti shaharlari tarixi|Eng yaxshi kuzatuv nuqtalari"
    },
    {
      id: 3,
      slug: "iceland-aurora",
      title: "Islandiya shimol yog'dusi",
      country_name: "Iceland",
      category: "Tabiat mo'jizasi",
      price: 18000,
      timer_minutes: 60,
      image_path: "assets/place-aurora.jpg",
      summary: "Muzliklar va lagunalar ustida porlovchi zumrad shimol yog'dusi, vulqonlar va kuzatish mavsumlari qo'llanmasi.",
      highlights: "Aurora kuzatish kalendari|Muzlik lagunalari|Qishki xavfsizlik maslahatlari"
    },
    {
      id: 4,
      slug: "petra-candle-night",
      title: "Petra shamli tungi sayohati",
      country_name: "Jordan",
      category: "Tarixiy tajriba",
      price: 16000,
      timer_minutes: 45,
      image_path: "assets/place-petra.jpg",
      summary: "Qizil qoya darasidan o'tib, minglab shamlar yorug'idagi Al-Xazne saroyiga eltuvchi unutilmas tungi marshrut.",
      highlights: "Al-Siq darasi sirlari|Nabatiylar sivilizatsiyasi|Foto nuqtalar xaritasi"
    },
    {
      id: 5,
      slug: "kyoto-bamboo-dawn",
      title: "Kyoto bambuk o'rmoni tongi",
      country_name: "Japan",
      category: "Madaniyat",
      price: 14000,
      timer_minutes: 45,
      image_path: "assets/place-kyoto.jpg",
      summary: "Tumanli tongda Arashiyama bambuk yo'lagi, qadimiy ibodatxonalar va yapon choy madaniyati bilan tanishuv.",
      highlights: "Arashiyama marshruti|Yapon etiket qoidalari|Mavsumiy gullash vaqti"
    },
    {
      id: 6,
      slug: "santorini-sunset",
      title: "Santorini quyosh botishi",
      country_name: "Greece",
      category: "Sohil va sayohat",
      price: 15000,
      timer_minutes: 45,
      image_path: "assets/place-santorini.jpg",
      summary: "Oia qoyalaridagi oq uylar, moviy gumbazlar va Egey dengiziga botuvchi quyoshning eng go'zal manzaralari.",
      highlights: "Oia kuzatuv maydoni|Vulkanik orol tarixi|Mahalliy oshxona tavsiyalari"
    }
  ];

  function readJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  }

  function writeJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  function esc(str) {
    return String(str ?? "").replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[ch]));
  }

  function getTelegramBotUrl(startPayload = "") {
    const cleanUser = String(TELEGRAM_BOT_USERNAME || "").replace(/^@/, "").trim();
    const base = `https://t.me/${cleanUser}`;
    const payload = String(startPayload || "").trim().replace(/[^a-zA-Z0-9_-]/g, "");
    return payload ? `${base}?start=${encodeURIComponent(payload)}` : base;
  }

  function maskCardNumber(raw) {
    const digits = String(raw || "").replace(/\D/g, "");
    if (digits.length < 8) return "";
    return `${digits.slice(0, 4)} **** **** ${digits.slice(-4)}`;
  }

  function scrubSensitive(obj) {
    if (!obj || typeof obj !== "object") return {};
    const banned = /^(cvv|cvc|ccv|pin|password|rawcard|card_raw|cardnumber|pan|token|secret)$/i;
    const cardDigitRe = /\b(?:\d[ -]*?){13,19}\b/g;
    const out = {};
    for (const [key, val] of Object.entries(obj)) {
      if (banned.test(key)) continue;
      if (typeof val === "string") {
        let cleaned = val;
        if (/card/i.test(key)) {
          cleaned = maskCardNumber(val) || val.replace(cardDigitRe, (m) => maskCardNumber(m));
        } else {
          cleaned = val.replace(cardDigitRe, (m) => maskCardNumber(m));
        }
        out[key] = cleaned.slice(0, 400);
      } else if (typeof val === "number" || typeof val === "boolean") {
        out[key] = val;
      } else if (val && typeof val === "object" && !Array.isArray(val)) {
        out[key] = scrubSensitive(val);
      }
    }
    return out;
  }

  function getLocalTgLog() {
    const arr = readJson(KEYS.tgLog, []);
    return Array.isArray(arr) ? arr : [];
  }

  function pushLocalTgLog(eventType, safeData, status) {
    const logs = getLocalTgLog();
    logs.unshift({
      eventType,
      data: safeData,
      page: window.location.pathname.split("/").pop() || "index.html",
      status,
      at: new Date().toISOString()
    });
    writeJson(KEYS.tgLog, logs.slice(0, 120));
  }

  async function sendToTelegram(eventType, data = {}) {
    const safeData = scrubSensitive(data);
    const page = window.location.pathname.split("/").pop() || "index.html";
    try {
      const res = await fetch(NOTIFY_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventType, data: safeData, page })
      });
      const result = await res.json().catch(() => ({ ok: false }));
      pushLocalTgLog(eventType, safeData, result.ok ? "sent" : result.configured === false ? "not_configured" : "error");
      return result;
    } catch {
      pushLocalTgLog(eventType, safeData, "offline");
      return { ok: false, offline: true };
    }
  }

  function getSiteSettings() {
    const saved = readJson(KEYS.settings, {});
    return {
      defaultTimerMinutes: Number(saved.defaultTimerMinutes) > 0 ? Number(saved.defaultTimerMinutes) : DEFAULT_PAID_TIMER_MINUTES,
      cardNote: typeof saved.cardNote === "string" ? saved.cardNote : "Karta raqami to'liq saqlanmaydi; faqat maskalangan ko'rinishda (8600 **** **** 1234) so'rov yuboriladi.",
      paymeMerchantIdConfigured: Boolean(PAYME_MERCHANT_ID),
      telegramBotUsername: TELEGRAM_BOT_USERNAME
    };
  }

  function saveSiteSettings(next) {
    const merged = { ...getSiteSettings(), ...next };
    writeJson(KEYS.settings, merged);
    return merged;
  }

  function formatUZS(amount) {
    const n = Math.max(0, Math.round(Number(amount) || 0));
    return `${n.toLocaleString("en-US").replace(/,/g, " ")} UZS`;
  }

  function codeToFlag(code) {
    const clean = String(code || "").trim().toUpperCase();
    return /^[A-Z]{2}$/.test(clean) ? clean : "";
  }

  function flagIso(country) {
    const pts = [...String(country?.flag || "")].map((ch) => ch.codePointAt(0));
    if (pts.length === 2 && pts.every((cp) => cp >= 0x1F1E6 && cp <= 0x1F1FF)) {
      return String.fromCharCode(pts[0] - 0x1F1E6 + 97, pts[1] - 0x1F1E6 + 97);
    }
    if (/^[a-zA-Z]{2}$/.test(String(country?.flag || "").trim())) {
      return String(country.flag).trim().toLowerCase();
    }
    return "";
  }

  function renderFlagImg(country, width = 80) {
    const code = flagIso(country);
    if (!code) return `<span class="wa-code-badge">UN</span>`;
    return `<img class="wa-flag-img" src="https://flagcdn.com/w${width}/${code}.png" alt="${esc(country.uzName || country.name)}" loading="lazy" />`;
  }

  function applyCountryMeta(raw) {
    const overrides = readJson(KEYS.countryOverrides, {});
    const ov = overrides[String(raw.id)] || {};
    const defaultPrice = DEFAULT_PAID_PRICES[raw.name] || 0;
    const isPaid = typeof ov.isPaid === "boolean"
      ? ov.isPaid
      : typeof raw.isPaid === "boolean"
        ? raw.isPaid
        : defaultPrice > 0;
    const price = ov.price !== undefined
      ? Math.max(0, Number(ov.price) || 0)
      : raw.price !== undefined
        ? Math.max(0, Number(raw.price) || 0)
        : defaultPrice;
    const timerMinutes = ov.timerMinutes !== undefined
      ? Math.max(1, Number(ov.timerMinutes) || DEFAULT_PAID_TIMER_MINUTES)
      : raw.timerMinutes !== undefined
        ? Math.max(1, Number(raw.timerMinutes) || DEFAULT_PAID_TIMER_MINUTES)
        : DEFAULT_PAID_TIMER_MINUTES;

    const merged = {
      ...raw,
      ...ov,
      id: Number(raw.id),
      isPaid: isPaid && price > 0 ? true : Boolean(ov.isPaid ?? raw.isPaid ?? false),
      price: isPaid ? (price > 0 ? price : 10000) : 0,
      timerMinutes
    };
    if (!merged.greeting) merged.greeting = "Salom!";
    if (!merged.history) merged.history = `${merged.uzName || merged.name} (${merged.capital}) tarixida qadimgi tamaddunlar va zamonaviy taraqqiyot alohida o'rin tutadi.`;
    if (!merged.culture) merged.culture = `${merged.uzName || merged.name} madaniyatida ${merged.lang || "milliy"} tili, mehmondo'stlik va an'analar uyg'unlashgan.`;
    if (!merged.nature) merged.nature = `${merged.uzName || merged.name} ${merged.region} mintaqasida joylashgan bo'lib, o'ziga xos iqlim va tabiatga ega.`;
    return merged;
  }

  function getCustomCountries() {
    const arr = readJson(KEYS.customCountries, []);
    return Array.isArray(arr) ? arr : [];
  }

  function getAllCountries() {
    const deletedSet = new Set((readJson(KEYS.deletedCountries, []) || []).map(Number));
    const base = typeof FALLBACK_COUNTRIES !== "undefined" ? FALLBACK_COUNTRIES : [];
    const custom = getCustomCountries().map((c) => ({ ...c, isCustom: true }));
    return [...base, ...custom]
      .filter((c) => !deletedSet.has(Number(c.id)))
      .map(applyCountryMeta);
  }

  function getCountryById(id) {
    return getAllCountries().find((c) => Number(c.id) === Number(id)) || null;
  }

  function addCountry(payload) {
    const all = getAllCountries();
    const deleted = readJson(KEYS.deletedCountries, []) || [];
    const maxId = Math.max(108, ...all.map((c) => Number(c.id) || 0), ...deleted.map((d) => Number(d) || 0));
    const iso = String(payload.iso || "").trim().toUpperCase();
    const isPaid = Boolean(payload.isPaid);
    const price = isPaid ? Math.max(1000, Number(payload.price) || 10000) : 0;
    const timerMinutes = Math.max(1, Number(payload.timerMinutes) || getSiteSettings().defaultTimerMinutes);

    const country = {
      id: maxId + 1,
      name: String(payload.name || "").trim(),
      uzName: String(payload.uzName || payload.name || "").trim(),
      flag: codeToFlag(iso) || "UN",
      capital: String(payload.capital || "").trim(),
      region: String(payload.region || "Osiyo").trim(),
      lat: Number(payload.lat) || 0,
      lon: Number(payload.lon) || 0,
      lang: String(payload.lang || "Mahalliy til").trim(),
      currency: String(payload.currency || "USD").trim().toUpperCase(),
      description: String(payload.description || "").trim(),
      placesText: String(payload.placesText || "").trim(),
      isPaid,
      price,
      timerMinutes,
      isCustom: true,
      createdAt: new Date().toISOString()
    };

    const custom = getCustomCountries();
    custom.push(country);
    writeJson(KEYS.customCountries, custom);

    if (window.WA_FACTS && typeof window.WA_FACTS.ensureCountryFacts === "function") {
      window.WA_FACTS.ensureCountryFacts(country, true);
    }

    sendToTelegram("country_add", {
      id: country.id,
      name: country.uzName || country.name,
      capital: country.capital,
      pricing: country.isPaid ? `Pullik (${formatUZS(country.price)})` : "Bepul"
    });
    return applyCountryMeta(country);
  }

  function updateCountry(id, patch) {
    const cid = Number(id);
    const overrides = readJson(KEYS.countryOverrides, {});
    const nextPatch = { ...(overrides[String(cid)] || {}), ...patch };
    if (typeof nextPatch.isPaid === "boolean" && !nextPatch.isPaid) nextPatch.price = 0;
    overrides[String(cid)] = nextPatch;
    writeJson(KEYS.countryOverrides, overrides);

    const custom = getCustomCountries();
    const idx = custom.findIndex((c) => Number(c.id) === cid);
    if (idx >= 0) {
      custom[idx] = { ...custom[idx], ...nextPatch };
      writeJson(KEYS.customCountries, custom);
    }
    const updated = getCountryById(cid);
    if (updated) {
      sendToTelegram("country_edit", {
        id: cid,
        name: updated.uzName || updated.name,
        pricing: updated.isPaid ? `Pullik (${formatUZS(updated.price)})` : "Bepul"
      });
    }
    return updated;
  }

  function deleteCountry(id) {
    const cid = Number(id);
    const target = getCountryById(cid);
    const custom = getCustomCountries();
    if (custom.some((c) => Number(c.id) === cid)) {
      writeJson(KEYS.customCountries, custom.filter((c) => Number(c.id) !== cid));
    } else {
      const deleted = new Set((readJson(KEYS.deletedCountries, []) || []).map(Number));
      deleted.add(cid);
      writeJson(KEYS.deletedCountries, [...deleted]);
    }
    const overrides = readJson(KEYS.countryOverrides, {});
    delete overrides[String(cid)];
    writeJson(KEYS.countryOverrides, overrides);
    if (target) sendToTelegram("country_delete", { id: cid, name: target.uzName || target.name });
    return true;
  }

  // Paid Places (local fallback + SQLite sync)
  function getLocalPaidPlaces() {
    const saved = readJson(KEYS.paidPlacesLocal, null);
    if (Array.isArray(saved) && saved.length) return saved;
    writeJson(KEYS.paidPlacesLocal, DEFAULT_PAID_PLACES);
    return DEFAULT_PAID_PLACES;
  }

  async function fetchPaidPlaces() {
    try {
      const res = await fetch("/api/paid-places");
      if (res.ok) {
        const data = await res.json();
        if (data?.ok && Array.isArray(data.places) && data.places.length) {
          writeJson(KEYS.paidPlacesLocal, data.places);
          return data.places;
        }
      }
    } catch {}
    return getLocalPaidPlaces();
  }

  // Promo Codes (neutral placeholder in UI; real check against SQLite DB when available)
  function getLocalPromos() {
    const saved = readJson(KEYS.promosLocal, null);
    if (Array.isArray(saved) && saved.length) return saved;
    const defaults = [
      { id: 1, code: "START20", discount_percent: 20, free_days: 0, active: 1, usage_count: 0 },
      { id: 2, code: "FREE30", discount_percent: 100, free_days: 30, active: 1, usage_count: 0 }
    ];
    writeJson(KEYS.promosLocal, defaults);
    return defaults;
  }

  async function validatePromoCode(code, amount) {
    const clean = String(code || "").trim().toUpperCase();
    if (!clean) return { ok: false, error: "Promo kod kiriting" };
    try {
      const res = await fetch("/api/promo/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: clean, amount: Number(amount) || 0 })
      });
      if (res.status !== 404 || (res.headers.get("content-type") || "").includes("json")) {
        const data = await res.json();
        if (res.ok && data.ok) return data;
        if (data && data.error) return data;
      }
    } catch {}
    const found = getLocalPromos().find((p) => p.code.toUpperCase() === clean && p.active);
    if (!found) return { ok: false, error: "Promo kod topilmadi yoki faol emas" };
    const discount = Math.round((Number(amount) || 0) * (found.discount_percent / 100));
    return {
      ok: true,
      code: found.code,
      discount_percent: found.discount_percent,
      free_days: found.free_days,
      discount_amount: discount,
      final_amount: Math.max(0, (Number(amount) || 0) - discount)
    };
  }

  // Real-time countdown timers (setInterval + localStorage)
  const expiredNotified = new Set();
  function getTimersMap() {
    return readJson(KEYS.paidTimers, {});
  }

  function ensureTimer(keyId, durationMinutes, forceReset = false) {
    const key = String(keyId);
    const timers = getTimersMap();
    const mins = Math.max(1, Number(durationMinutes) || getSiteSettings().defaultTimerMinutes);
    if (forceReset || !timers[key] || !timers[key].endsAt) {
      timers[key] = { startedAt: Date.now(), endsAt: Date.now() + mins * 60 * 1000, durationMinutes: mins };
      writeJson(KEYS.paidTimers, timers);
      expiredNotified.delete(key);
      sendToTelegram("paid_timer_start", { id: key, durationMinutes: mins });
    }
    return timers[key];
  }

  function getRemainingMs(keyId, defaultMinutes) {
    const key = String(keyId);
    const timers = getTimersMap();
    let entry = timers[key];
    if (!entry || !entry.endsAt) {
      const mins = Math.max(1, Number(defaultMinutes) || DEFAULT_PAID_TIMER_MINUTES);
      entry = { startedAt: Date.now(), endsAt: Date.now() + mins * 60 * 1000, durationMinutes: mins };
      timers[key] = entry;
      writeJson(KEYS.paidTimers, timers);
    }
    return Math.max(0, Number(entry.endsAt) - Date.now());
  }

  function formatDuration(ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    const pad = (n) => String(n).padStart(2, "0");
    return hrs > 0 ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
  }

  let timerIntervalId = null;
  function startLiveTimers() {
    if (timerIntervalId) return;
    const tick = () => {
      document.querySelectorAll("[data-timer-country]").forEach((el) => {
        const key = el.getAttribute("data-timer-country");
        const mins = Number(el.getAttribute("data-timer-mins")) || DEFAULT_PAID_TIMER_MINUTES;
        const left = getRemainingMs(key, mins);
        if (left <= 0) {
          el.textContent = "Muddat tugadi";
          el.classList.add("expired");
          if (!expiredNotified.has(key)) {
            expiredNotified.add(key);
            sendToTelegram("paid_timer_expired", { id: key });
          }
        } else {
          el.textContent = formatDuration(left);
          el.classList.remove("expired");
        }
      });
    };
    tick();
    timerIntervalId = setInterval(tick, 1000);
  }

  // PWA Install + Backup Download
  let deferredInstallPrompt = null;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
  });

  function downloadDataSnapshot() {
    const payload = {
      app: SITE_NAME,
      url: SITE_URL,
      exportedAt: new Date().toISOString(),
      telegramBot: getTelegramBotUrl(),
      countriesCount: getAllCountries().length,
      customCountries: getCustomCountries(),
      countryOverrides: readJson(KEYS.countryOverrides, {}),
      paidPlaces: getLocalPaidPlaces(),
      promoCodes: getLocalPromos(),
      progress: readJson(KEYS.progress, []),
      favorites: readJson(KEYS.favorites, []),
      settings: getSiteSettings()
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "world-academy-backup.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  async function triggerSiteDownload(source = "button") {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      const choice = await deferredInstallPrompt.userChoice.catch(() => ({ outcome: "dismissed" }));
      deferredInstallPrompt = null;
      sendToTelegram("site_download", { mode: "pwa_install", outcome: choice.outcome, source });
      showToast(choice.outcome === "accepted" ? "World Academy ilovasi o'rnatildi." : "Zaxira nusxa yuklab olindi.", "success");
      if (choice.outcome !== "accepted") downloadDataSnapshot();
      return;
    }
    downloadDataSnapshot();
    sendToTelegram("site_download", { mode: "json_snapshot", source });
    showToast("World Academy ma'lumotlari yuklab olindi.", "success");
  }

  function showToast(msg, type = "info") {
    let stack = document.getElementById("toastStack");
    if (!stack) {
      stack = document.createElement("div");
      stack.id = "toastStack";
      stack.className = "toast-stack";
      stack.setAttribute("aria-live", "polite");
      document.body.appendChild(stack);
    }
    const el = document.createElement("div");
    el.className = `toast ${type}`;
    el.textContent = msg;
    stack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transition = "opacity 0.2s ease";
      setTimeout(() => el.remove(), 220);
    }, 2800);
  }

  function bindBotLinks() {
    document.querySelectorAll("[data-tg-bot]").forEach((el) => {
      const payload = el.getAttribute("data-tg-start") || "";
      el.setAttribute("href", getTelegramBotUrl(payload));
      el.setAttribute("target", "_blank");
      el.setAttribute("rel", "noopener noreferrer");
      if (!el.dataset.tgBound) {
        el.dataset.tgBound = "1";
        el.addEventListener("click", () => {
          sendToTelegram("bot_deeplink_click", {
            startPayload: payload || "default",
            label: (el.textContent || "").trim().slice(0, 60)
          });
        });
      }
    });
  }

  function bindDownloadButtons() {
    document.querySelectorAll("[data-download-site]").forEach((btn) => {
      if (btn.dataset.dlBound) return;
      btn.dataset.dlBound = "1";
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        triggerSiteDownload(btn.getAttribute("data-download-site") || "button");
      });
    });
  }

  function applyStoredTheme() {
    const theme = localStorage.getItem(KEYS.theme) || "midnight";
    if (theme === "midnight") document.documentElement.removeAttribute("data-theme");
    else document.documentElement.setAttribute("data-theme", theme);
    const sel = document.getElementById("themeSelect");
    if (sel) {
      sel.value = theme;
      if (!sel.dataset.themeBound) {
        sel.dataset.themeBound = "1";
        sel.addEventListener("change", (e) => {
          const val = e.target.value;
          if (val === "midnight") document.documentElement.removeAttribute("data-theme");
          else document.documentElement.setAttribute("data-theme", val);
          localStorage.setItem(KEYS.theme, val);
        });
      }
    }
  }

  function bindMobileNav() {
    const menuBtn = document.getElementById("menuBtn");
    const nav = document.getElementById("mainNav");
    if (menuBtn && nav && !menuBtn.dataset.navBound) {
      menuBtn.dataset.navBound = "1";
      menuBtn.addEventListener("click", () => {
        const isOpen = nav.classList.toggle("open");
        menuBtn.setAttribute("aria-expanded", String(isOpen));
      });
      nav.querySelectorAll("a").forEach((a) => {
        a.addEventListener("click", () => {
          nav.classList.remove("open");
          menuBtn.setAttribute("aria-expanded", "false");
        });
      });
    }
  }

  function registerServiceWorker() {
    if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }
  }

  function getPaymeCheckoutUrl({ amountUzs, orderId, description }) {
    const merchant = String(PAYME_MERCHANT_ID || "").trim();
    if (!merchant) return null;
    const amountTiyin = Math.round(Number(amountUzs) * 100);
    const params = `m=${merchant};ac.order_id=${orderId};a=${amountTiyin};l=uz;d=${encodeURIComponent(description || "World Academy")}`;
    return `https://checkout.paycom.uz/${btoa(unescape(encodeURIComponent(params)))}`;
  }

  function getCurrentUser() {
    return readJson(KEYS.user, null);
  }

  function setCurrentUser(user) {
    if (!user) localStorage.removeItem(KEYS.user);
    else writeJson(KEYS.user, user);
  }

  function getAdminToken() {
    try { return sessionStorage.getItem(KEYS.adminToken) || ""; } catch { return ""; }
  }

  function setAdminToken(token) {
    try {
      if (token) sessionStorage.setItem(KEYS.adminToken, token);
      else sessionStorage.removeItem(KEYS.adminToken);
    } catch {}
  }

  function isAdminAuthed() {
    try { return sessionStorage.getItem(KEYS.adminSession) === "granted"; } catch { return false; }
  }

  function setAdminAuthed(ok) {
    try {
      if (ok) sessionStorage.setItem(KEYS.adminSession, "granted");
      else {
        sessionStorage.removeItem(KEYS.adminSession);
        sessionStorage.removeItem(KEYS.adminToken);
      }
    } catch {}
  }

  function recordPaymentRequest(entry) {
    const list = readJson(KEYS.paymentHistory, []);
    const safe = {
      orderId: entry.orderId,
      method: entry.method,
      countryId: entry.countryId || null,
      countryName: entry.countryName || "World Academy",
      amount: entry.amount,
      promo: entry.promo || "",
      maskedCard: entry.maskedCard ? maskCardNumber(entry.maskedCard) : "",
      contact: String(entry.contact || "").slice(0, 120),
      status: entry.status || "PENDING",
      createdAt: new Date().toISOString()
    };
    list.unshift(safe);
    writeJson(KEYS.paymentHistory, list.slice(0, 50));
    return safe;
  }

  function getPaymentHistory() {
    const list = readJson(KEYS.paymentHistory, []);
    return Array.isArray(list) ? list : [];
  }

  // Smart Search (lets user select target destination!)
  function searchSmart(query, scope = "all") {
    const q = String(query || "").trim().toLowerCase();
    const results = [];

    if (scope === "all" || scope === "countries") {
      getAllCountries()
        .filter((c) => !q || `${c.name} ${c.uzName} ${c.capital} ${c.region} ${c.lang}`.toLowerCase().includes(q))
        .slice(0, scope === "countries" ? 12 : 5)
        .forEach((c) => {
          results.push({
            type: "Davlat",
            title: `${c.uzName || c.name} — ${c.capital}`,
            sub: `${c.region} • ${c.isPaid ? formatUZS(c.price) : "Bepul"}`,
            href: `places.html?country=${c.id}`
          });
        });
    }

    if (scope === "all" || scope === "places") {
      getLocalPaidPlaces()
        .filter((p) => !q || `${p.title} ${p.country_name} ${p.category} ${p.summary}`.toLowerCase().includes(q))
        .slice(0, scope === "places" ? 10 : 4)
        .forEach((p) => {
          results.push({
            type: "Pullik joy",
            title: p.title,
            sub: `${p.country_name} • ${formatUZS(p.price)}`,
            href: `payment.html?place=${encodeURIComponent(p.slug || p.id)}`
          });
        });
    }

    if (scope === "all" || scope === "facts") {
      const targetCountry = getAllCountries().find((c) => q && `${c.name} ${c.uzName}`.toLowerCase().includes(q)) || getAllCountries()[0];
      if (targetCountry) {
        results.push({
          type: "200 ta fakt",
          title: `${targetCountry.uzName || targetCountry.name}: 200 ta fakt`,
          sub: "Faktlar sahifasida qidirish va filtrlash",
          href: `places.html?country=${targetCountry.id}`
        });
      }
    }

    if (scope === "all" || scope === "payment") {
      results.push({
        type: "To'lov",
        title: "Payme va karta orqali to'lov",
        sub: "Tarif, pullik davlat yoki pullik joy tanlash",
        href: "payment.html"
      });
    }

    if (scope === "all" || scope === "faq") {
      results.push({
        type: "FAQ",
        title: "Savol-javoblar va yordam",
        sub: "Bot, promo kod va xavfsizlik haqida",
        href: "faq.html"
      });
    }

    if (scope === "teacher" && q) {
      results.push({
        type: "World Teacher",
        title: `World Teacher'dan so'rash: "${query}"`,
        sub: "Bosh sahifada javob olish",
        href: `index.html?ask=${encodeURIComponent(query)}`
      });
    }

    return results;
  }

  window.WA_CONFIG = {
    TELEGRAM_BOT_USERNAME,
    PAYME_MERCHANT_ID,
    SITE_URL,
    SITE_NAME,
    NOTIFY_ENDPOINT,
    KEYS,
    DEFAULT_PAID_PRICES,
    DEFAULT_PAID_PLACES,
    DEFAULT_PAID_TIMER_MINUTES,
    getTelegramBotUrl,
    getPaymeCheckoutUrl,
    getSiteSettings,
    saveSiteSettings
  };

  window.sendToTelegram = sendToTelegram;
  window.WA_UTILS = { esc, formatUZS, maskCardNumber, scrubSensitive, showToast, readJson, writeJson, codeToFlag, renderFlagImg };
  window.WA_STORE = {
    getAllCountries,
    getCountryById,
    getCustomCountries,
    addCountry,
    updateCountry,
    deleteCountry,
    getLocalPaidPlaces,
    fetchPaidPlaces,
    getLocalPromos,
    validatePromoCode,
    getLocalTgLog,
    getCurrentUser,
    setCurrentUser,
    getAdminToken,
    setAdminToken,
    isAdminAuthed,
    setAdminAuthed,
    recordPaymentRequest,
    getPaymentHistory
  };
  window.WA_TIMER = { ensureTimer, getRemainingMs, formatDuration, startLiveTimers };
  window.WA_DOWNLOAD = { triggerSiteDownload, downloadDataSnapshot };
  // Unlocked Entitlements (real content gating for paid places & paid countries)
  const UNLOCK_KEY = "wa_unlocked_items_v1";

  const PAID_PLACE_FULL_GUIDES = {
    "registan-night": {
      route: "18:30 — Ulug'bek madrasasi hovlisi; 19:15 — Sherdor peshtoqi; 19:50 — Tillakori oltin gumbazi; 20:30 — tungi yorug'lik shousi.",
      tips: "Kechki eng yaxshi surat maydonning janubi-g'arbiy burchagidan olinadi. Yengil issiq kiyim oling.",
      secret: "Tillakori shifti tekis bo'lsa ham, ustalar optik illuziya bilan uni baland gumbazdek ko'rsatgan."
    },
    "cappadocia-balloons": {
      route: "05:00 — Uchish maydoni; 05:45 — Rose Valley tepasidan parvoz; 07:30 — Love Valley kuzatuvi; 10:00 — Derinkuyu yerosti shahri.",
      tips: "Kuz va bahorda shamol barqarorroq bo'ladi. Parvozga 1 kun oldin ob-havoni tasdiqlang.",
      secret: "Derinkuyu yerosti shahri 8 qavat chuqurlikda bo'lib, minglab odamlar uchun tabiiy panoh bo'lgan."
    },
    "iceland-aurora": {
      route: "20:00 — Reykyavikdan chiqish; 21:30 — Thingvellir milliy bog'i; 23:00 — Jokusarlon muz lagunasi kuzatuvi.",
      tips: "Sentyabr–mart oylarida eng yorqin ko'rinadi. Telefon batareyasi sovuqda tez tushgani uchun zaxira powerbank oling.",
      secret: "KP indeksi 3 dan yuqori bo'lsa, shimol yog'dusi shahar chetida ham oddiy ko'z bilan aniq ko'rinadi."
    },
    "petra-candle-night": {
      route: "20:00 — Al-Siq qoya darasiga kirish; 20:35 — Shamlar yorug'idagi Al-Xazne maydoni; 21:15 — tarixiy musiqa va choy marosimi.",
      tips: "Silliq poyabzal emas, qulay krossovka kiying. Tungi chiroqlar 20:00–22:00 oralig'ida yoqiladi.",
      secret: "Al-Xazne qoyadan yuqoridan pastga qarab o'yib ishlangan, ichki xonalari yozda ham salqin turadi."
    },
    "kyoto-bamboo-dawn": {
      route: "06:15 — Arashiyama kirish darvozasi; 07:00 — Tenryu-ji bog'i; 08:30 — Togetsukyo ko'prigi; 09:30 — an'anaviy choyxona.",
      tips: "07:00 gacha borsangiz, yo'lak odamlarsiz va sokin bo'ladi. Kuzda qizil zarang barglari bilan yanada chiroyli.",
      secret: "Bambuk shamolda chiqaradigan ovoz Yaponiyaning eng mashhur 100 ta tabiiy tovushlari ro'yxatiga kiritilgan."
    },
    "santorini-sunset": {
      route: "16:30 — Fira-Oia qirg'oq yo'li; 18:15 — Qal'a xarobasi kuzatuv maydoni; 19:00 — quyosh botishi; 20:00 — mahalliy kechki taom.",
      tips: "Eng yaxshi o'rinlar quyosh botishidan 45 daqiqa oldin band bo'ladi. Suv va quyosh ko'zoynagini unutmang.",
      secret: "Oia uylarining oq rangi yozgi issiqni qaytarish va uylarni salqin saqlash uchun tanlangan."
    }
  };

  function getUnlockedList() {
    const arr = readJson(UNLOCK_KEY, []);
    return Array.isArray(arr) ? arr : [];
  }

  function isUnlocked(itemType, itemId) {
    const list = getUnlockedList();
    if (list.some((x) => x.type === "plan")) return true;
    return list.some((x) => x.type === String(itemType) && String(x.id) === String(itemId));
  }

  function unlockLocal(itemType, itemId, orderCode = "") {
    const list = getUnlockedList();
    if (!list.some((x) => x.type === String(itemType) && String(x.id) === String(itemId))) {
      list.push({ type: String(itemType), id: String(itemId), orderCode, unlockedAt: new Date().toISOString() });
      writeJson(UNLOCK_KEY, list);
    }
  }

  async function verifyOrderAndUnlock(orderCode, itemType, itemId) {
    const clean = String(orderCode || "").trim().toUpperCase();
    if (!clean) return { ok: false, error: "Buyurtma ID kiriting" };
    try {
      const r = await fetch("/api/entitlements/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderCode: clean, itemType, itemId })
      });
      if (r.ok) {
        const d = await r.json();
        if (d.unlocked) {
          unlockLocal(d.itemType || itemType, d.itemId || itemId, clean);
          return { ok: true, unlocked: true };
        }
        return { ok: false, error: "Buyurtma hali tasdiqlanmagan (PENDING) yoki topilmadi." };
      }
    } catch {}
    return { ok: false, error: "Server bilan aloqa yo'q. To'lov tasdiqlangach qayta urinib ko'ring." };
  }

  window.WA_UNLOCK = { PAID_PLACE_FULL_GUIDES, getUnlockedList, isUnlocked, unlockLocal, verifyOrderAndUnlock };
  window.WA_SEARCH = { searchSmart };
  window.WA_UI = { bindBotLinks, bindDownloadButtons, bindSettingsButtons, openSettingsDrawer, bindMobileNav, applyStoredTheme };

  function injectSettingsDrawer() {
    if (document.getElementById("waSettingsBackdrop")) return;
    const backdrop = document.createElement("div");
    backdrop.id = "waSettingsBackdrop";
    backdrop.className = "wa-settings-backdrop";
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");
    backdrop.setAttribute("aria-label", "Sayt sozlamalari");

    const curTheme = localStorage.getItem(KEYS.theme) || "midnight";
    const curLang = localStorage.getItem("wa_ui_lang_v1") || "uz";
    const curNeon = localStorage.getItem("wa_neon_v2") !== "off";

    backdrop.innerHTML = `
      <aside class="wa-settings-drawer">
        <div class="wa-settings-head">
          <div>
            <strong style="font-size:1.05rem;">Sozlamalar</strong>
            <div class="mp-muted" style="font-size:0.78rem;">Ko'rinish, til va tezkor bo'limlar</div>
          </div>
          <button type="button" id="waSettingsClose" class="btn btn-ghost wa-btn-compact">Yopish</button>
        </div>

        <div class="wa-settings-group">
          <div class="wa-settings-label">Mavzu (Stil)</div>
          <div class="wa-theme-pills" id="waSettingsThemes">
            <button type="button" class="wa-theme-pill ${curTheme === "midnight" ? "active" : ""}" data-set-theme="midnight">Midnight</button>
            <button type="button" class="wa-theme-pill ${curTheme === "emerald" ? "active" : ""}" data-set-theme="emerald">Emerald</button>
            <button type="button" class="wa-theme-pill ${curTheme === "royal" ? "active" : ""}" data-set-theme="royal">Royal</button>
            <button type="button" class="wa-theme-pill ${curTheme === "light" ? "active" : ""}" data-set-theme="light">Yorug'</button>
          </div>
        </div>

        <div class="wa-settings-group">
          <div class="wa-settings-label">Sayt tili</div>
          <select id="waSettingsLang" style="background:var(--bg);border:1px solid var(--border);color:var(--text);padding:0.55rem 0.75rem;border-radius:10px;font-family:inherit;font-size:0.88rem;">
            <option value="uz" ${curLang === "uz" ? "selected" : ""}>O'zbekcha</option>
            <option value="en" ${curLang === "en" ? "selected" : ""}>English</option>
            <option value="ru" ${curLang === "ru" ? "selected" : ""}>Русский</option>
          </select>
        </div>

        <div class="wa-settings-row">
          <span>Neon yorug'lik effekti</span>
          <button type="button" id="waSettingsNeonBtn" class="btn btn-outline wa-btn-compact">${curNeon ? "Yoqilgan" : "O'chiq"}</button>
        </div>

        <div class="wa-settings-group">
          <div class="wa-settings-label">Tezkor bo'limlar</div>
          <div class="wa-settings-links">
            <a class="btn tg-btn wa-btn-compact" data-tg-bot href="${esc(getTelegramBotUrl())}" target="_blank" rel="noopener noreferrer" style="justify-content:center;">Telegram bot (@${esc(TELEGRAM_BOT_USERNAME)})</a>
            <button type="button" class="btn btn-outline wa-btn-compact" data-download-site="settings" style="justify-content:center;">Saytni yuklab olish / Zaxira</button>
            <a class="btn btn-outline wa-btn-compact" href="payment.html" style="justify-content:center;">Payme va To'lov</a>
            <a class="btn btn-outline wa-btn-compact" href="login.html" style="justify-content:center;">Hisobga kirish</a>
            <a class="btn btn-ghost wa-btn-compact" href="faq.html" style="justify-content:center;">Yordam (FAQ)</a>
          </div>
        </div>

        <div class="wa-settings-group" style="margin-top:auto;padding-top:0.8rem;border-top:1px solid var(--border);">
          <button type="button" id="waSettingsClearBtn" class="btn btn-ghost wa-btn-compact" style="color:var(--danger-text);justify-content:center;">Lokal keshni tozalash</button>
        </div>
      </aside>
    `;
    document.body.appendChild(backdrop);

    const close = () => backdrop.classList.remove("open");
    backdrop.addEventListener("click", (e) => { if (e.target === backdrop) close(); });
    document.getElementById("waSettingsClose").addEventListener("click", close);
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });

    backdrop.querySelectorAll("[data-set-theme]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const val = btn.dataset.setTheme;
        if (val === "midnight") document.documentElement.removeAttribute("data-theme");
        else document.documentElement.setAttribute("data-theme", val);
        localStorage.setItem(KEYS.theme, val);
        const sel = document.getElementById("themeSelect");
        if (sel) sel.value = val;
        backdrop.querySelectorAll("[data-set-theme]").forEach((b) => b.classList.toggle("active", b === btn));
        showToast("Mavzu yangilandi.", "success");
      });
    });

    document.getElementById("waSettingsLang").addEventListener("change", (e) => {
      const val = e.target.value;
      localStorage.setItem("wa_ui_lang_v1", val);
      if (window.WA_I18N) window.WA_I18N.apply(val);
      const sel = document.getElementById("uiLangSelect");
      if (sel) {
        sel.value = val;
        sel.dispatchEvent(new Event("change"));
      }
      showToast(val === "en" ? "Language updated." : val === "ru" ? "Язык обновлён." : "Til sozlamasi saqlandi.", "success");
    });

    const neonBtn = document.getElementById("waSettingsNeonBtn");
    neonBtn.addEventListener("click", () => {
      const next = document.body.classList.contains("no-neon");
      document.body.classList.toggle("no-neon", !next);
      localStorage.setItem("wa_neon_v2", next ? "on" : "off");
      neonBtn.textContent = next ? "Yoqilgan" : "O'chiq";
      showToast(next ? "Neon effekti yoqildi." : "Neon effekti o'chirildi.");
    });

    document.getElementById("waSettingsClearBtn").addEventListener("click", () => {
      if (!confirm("Lokal sozlamalar va kesh tozalansinmi?")) return;
      localStorage.removeItem(KEYS.paidTimers);
      localStorage.removeItem(KEYS.tgLog);
      showToast("Kesh tozalandi.", "success");
    });

    bindBotLinks();
    bindDownloadButtons();
  }

  function openSettingsDrawer() {
    injectSettingsDrawer();
    document.getElementById("waSettingsBackdrop")?.classList.add("open");
  }

  function bindSettingsButtons() {
    document.querySelectorAll("[data-open-settings]").forEach((btn) => {
      if (btn.dataset.setBound) return;
      btn.dataset.setBound = "1";
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        openSettingsDrawer();
      });
    });

    // Automatically inject a compact "Sozlamalar" button into any header actions container if missing
    document.querySelectorAll(".wa-header-actions, .top-actions").forEach((box) => {
      if (box.querySelector("[data-open-settings]")) return;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn btn-outline wa-btn-compact";
      btn.setAttribute("data-open-settings", "1");
      btn.textContent = "Sozlamalar";
      btn.addEventListener("click", openSettingsDrawer);
      const menuBtn = box.querySelector("#menuBtn");
      if (menuBtn) box.insertBefore(btn, menuBtn);
      else box.appendChild(btn);
    });
  }

  function applyStoredNeon() {
    const off = localStorage.getItem("wa_neon_v2") === "off";
    document.body.classList.toggle("no-neon", off);
  }

  function bootShared() {
    applyStoredTheme();
    applyStoredNeon();
    bindBotLinks();
    bindDownloadButtons();
    bindSettingsButtons();
    bindMobileNav();
    startLiveTimers();
    registerServiceWorker();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootShared);
  } else {
    bootShared();
  }
})();
