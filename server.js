const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT_DIR = __dirname;
const DATA_DIR = path.join(ROOT_DIR, "data");
const DB_FILE = path.join(DATA_DIR, "db.json");

function loadEnvFile(envPath) {
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (key && !(key in process.env)) {
      process.env[key] = val;
    }
  }
}

loadEnvFile(path.join(ROOT_DIR, ".env"));

const PORT = Number(process.env.PORT || 3000);
const DEFAULT_MODEL = (process.env.GROQ_MODEL || "llama-3.3-70b-versatile").trim();
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "";
const BOT_ORDER_WEBHOOK_URL = (process.env.BOT_ORDER_WEBHOOK_URL || "").trim();
const WEBHOOK_SECRET = (process.env.WEBHOOK_SECRET || "").trim();
const requestLimits = new Map();
const ALLOWED_ORIGINS = new Set(
  (process.env.CORS_ORIGINS || "http://localhost:3000,http://127.0.0.1:3000,http://localhost:5500,http://127.0.0.1:5500,http://localhost:5173,http://127.0.0.1:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean)
);

const FALLBACK_MODELS = [
  "llama-3.3-70b-versatile",
  "meta-llama/llama-4-scout-17b-16e-instruct",
  "llama-3.1-8b-instant"
];

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2"
};

const UNIVERSAL_SYSTEM_PROMPT =
  "Sen World Academy platformasining eng aqlli, universal va mukammal AI ustozisan. " +
  "Foydalanuvchi bergan HAR QANDAY savolga (108 ta davlat tarixi, geografiya, shaharlar, madaniyat, til o‘rganish, so‘zlar, writing tekshirish, " +
  "fan, matematika, dasturlash, biznes va kundalik savollar) juda batafsil, foydali, tuzilgan va tushunarli javob ber. " +
  "Agar foydalanuvchi biror davlat, shahar, mashhur joy, obida, tabiat yoki rasm haqida so‘rasa (yoki 'rasm', 'rasmini ko‘rsat', 'photo' desa), " +
  "javobing ichida 1-3 ta rasm teglarini ANIQ inglizcha Wikipedia sarlavhasi ko‘rinishida qo‘sh: masalan [[IMG: Tashkent]] yoki [[IMG: Registan]] yoki [[IMG: Eiffel Tower]]. " +
  "Savol qaysi tilda berilsa, o‘sha tilda (odatda o‘zbek tilida) mukammal javob qaytar.";

// ==========================
// Password & DB Persistence
// ==========================
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(String(password), salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt, keyHex] = String(stored || "").split(":");
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(String(password), salt, 64);
  const keyBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function ensureDb() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  let db = { users: [], sessions: {}, progress: {}, subscriptions: [], activity: [] };
  if (fs.existsSync(DB_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(DB_FILE, "utf8") || "{}");
      db = {
        users: Array.isArray(parsed.users) ? parsed.users : [],
        sessions: parsed.sessions && typeof parsed.sessions === "object" ? parsed.sessions : {},
        progress: parsed.progress && typeof parsed.progress === "object" ? parsed.progress : {},
        subscriptions: Array.isArray(parsed.subscriptions) ? parsed.subscriptions : [],
        activity: Array.isArray(parsed.activity) ? parsed.activity : []
      };
    } catch (err) {
      console.error("Database file could not be read:", err);
      throw new Error("Database file is invalid");
    }
  }

  let changed = false;
  if (ADMIN_EMAIL && ADMIN_PASSWORD) {
    let adminUser = db.users.find((u) => String(u.email).toLowerCase() === ADMIN_EMAIL);
    if (!adminUser) {
      adminUser = {
        id: db.users.reduce((m, u) => Math.max(m, u.id || 0), 0) + 1,
        name: "World Academy Admin",
        email: ADMIN_EMAIL,
        passwordHash: hashPassword(ADMIN_PASSWORD),
        role: "admin",
        hasAccess: true,
        plan: "pro",
        learnedWords: 0,
        writingCount: 0,
        createdAt: new Date().toISOString(),
        lastLoginAt: new Date().toISOString(),
        lastIp: "127.0.0.1",
        device: "Server Admin"
      };
      db.users.push(adminUser);
      changed = true;
    } else {
      if (adminUser.role !== "admin" || !verifyPassword(ADMIN_PASSWORD, adminUser.passwordHash)) {
        adminUser.role = "admin";
        adminUser.passwordHash = hashPassword(ADMIN_PASSWORD);
        changed = true;
      }
    }
  } else {
    for (const user of db.users) {
      if (user.role === "admin") {
        user.role = "user";
        changed = true;
      }
    }
  }
  if (changed) saveDb(db);

  return db;
}

function saveDb(db) {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf8");
}

function logActivity(db, text, email = "") {
  db.activity.unshift({
    text,
    email,
    at: new Date().toISOString()
  });
  db.activity = db.activity.slice(0, 60);
}

function sanitizeUser(u) {
  if (!u) return null;
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role || "user",
    hasAccess: u.hasAccess !== false,
    plan: u.plan || "free",
    learnedWords: Number(u.learnedWords) || 0,
    writingCount: Number(u.writingCount) || 0,
    createdAt: u.createdAt,
    lastLoginAt: u.lastLoginAt
  };
}

function getClientIp(req) {
  return req.socket?.remoteAddress || "unknown";
}

function isRateLimited(req, route, maxRequests, windowMs) {
  const now = Date.now();
  if (requestLimits.size >= 5000) {
    for (const [key, bucket] of requestLimits) {
      if (bucket.expiresAt <= now) requestLimits.delete(key);
    }
  }
  const key = `${route}:${getClientIp(req)}`;
  const bucket = requestLimits.get(key);
  if (!bucket || bucket.expiresAt <= now) {
    requestLimits.set(key, { count: 1, expiresAt: now + windowMs });
    return false;
  }
  bucket.count += 1;
  return bucket.count > maxRequests;
}

function getDeviceSummary(req) {
  const ua = String(req.headers["user-agent"] || "");
  if (/mobile|android|iphone|ipad/i.test(ua)) return "Mobil / Planshet";
  if (/windows/i.test(ua)) return "Windows PC";
  if (/macintosh|mac os/i.test(ua)) return "Mac";
  if (/linux/i.test(ua)) return "Linux";
  return "Brauzer";
}

function parseCookies(req) {
  const raw = String(req.headers.cookie || "");
  const out = {};
  for (const part of raw.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) {
      try {
        out[k] = decodeURIComponent(v);
      } catch {
        continue;
      }
    }
  }
  return out;
}

function getSessionUser(req, db) {
  const cookies = parseCookies(req);
  const token = cookies.wa_session || req.headers["x-session-token"];
  if (!token || !db.sessions[token]) return { user: null, token: null };
  const sess = db.sessions[token];
  if (sess.expiresAt && Date.now() > Number(sess.expiresAt)) {
    delete db.sessions[token];
    saveDb(db);
    return { user: null, token: null };
  }
  const user = db.users.find((u) => u.id === sess.userId) || null;
  return { user, token };
}

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    ...extraHeaders
  });
  res.end(body);
}

function readJsonBody(req, maxBytes = 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];
    let settled = false;
    req.on("data", (chunk) => {
      if (settled) return;
      total += chunk.length;
      if (total > maxBytes) {
        settled = true;
        const error = new Error("Payload juda katta");
        error.statusCode = 413;
        reject(error);
        req.resume();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      if (settled) return;
      settled = true;
      try {
        const raw = Buffer.concat(chunks).toString("utf8");
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        const error = new Error("Noto‘g‘ri JSON formati");
        error.statusCode = 400;
        reject(error);
      }
    });
    req.on("error", (error) => {
      if (!settled) {
        settled = true;
        reject(error);
      }
    });
  });
}

function sessionCookie(token, req) {
  const secure = req.socket?.encrypted || req.headers["x-forwarded-proto"] === "https" ? "; Secure" : "";
  return `wa_session=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000${secure}`;
}

// ==========================
// Wikipedia Real Photo Finder
// ==========================
const photoCache = new Map();
const PHOTO_CACHE_TTL = 15 * 60 * 1000;

async function fetchPlacePhoto(query) {
  const clean = String(query || "").trim();
  if (!clean) return null;
  const cacheKey = clean.toLowerCase();
  const cached = photoCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) return cached.value;
  if (cached) photoCache.delete(cacheKey);

  const headers = { "User-Agent": "WorldAcademyAtlas/2.0 (Educational Platform)" };
  const tryWikiSummary = async (title) => {
    const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/\s+/g, "_"))}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    try {
      const r = await fetch(url, { headers, signal: controller.signal });
      if (!r.ok) return null;
      const d = await r.json();
      const img = d?.originalimage?.source || d?.thumbnail?.source;
      if (!img) return null;
      return {
        title: d.title || title,
        url: d.originalimage?.source || d.thumbnail?.source,
        thumb: d.thumbnail?.source || d.originalimage?.source,
        description: d.description || d.extract?.slice(0, 140) || "",
        sourceUrl: d.content_urls?.desktop?.page || `https://en.wikipedia.org/wiki/${encodeURIComponent(title)}`
      };
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  };

  let result = await tryWikiSummary(clean);
  if (!result) {
    // Fallback: search Wikipedia for best matching article with image
    const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(clean)}&gsrlimit=3&prop=pageimages|info&inprop=url&pithumbsize=900&format=json`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    try {
      const r = await fetch(searchUrl, { headers, signal: controller.signal });
      if (r.ok) {
        const d = await r.json();
        const pages = Object.values(d?.query?.pages || {}).sort((a, b) => (a.index || 99) - (b.index || 99));
        const hit = pages.find((p) => p?.thumbnail?.source);
        if (hit) {
          result = {
            title: hit.title || clean,
            url: hit.thumbnail.source,
            thumb: hit.thumbnail.source,
            description: "",
            sourceUrl: hit.fullurl || `https://en.wikipedia.org/wiki/${encodeURIComponent(hit.title || clean)}`
          };
        }
      }
    } catch {} finally {
      clearTimeout(timer);
    }
  }

  if (photoCache.size >= 300) {
    const oldestKey = photoCache.keys().next().value;
    if (oldestKey) photoCache.delete(oldestKey);
  }
  photoCache.set(cacheKey, { value: result, expiresAt: Date.now() + PHOTO_CACHE_TTL });
  return result;
}

// ==========================
// Enhanced Groq AI Engine
// ==========================
async function callGroqApi({ messages, model, temperature = 0.65, max_tokens = 1800 }) {
  const apiKey = (process.env.GROQ_API_KEY || "").trim();
  if (!apiKey) {
    throw new Error("GROQ_API_KEY .env faylida sozlanmagan");
  }

  const preferred = (model || DEFAULT_MODEL).trim();
  const modelsToTry = [preferred, ...FALLBACK_MODELS.filter((m) => m !== preferred)];

  const cleanMessages = Array.isArray(messages)
    ? messages
        .filter((m) => m && typeof m.content === "string" && m.content.trim())
        .map((m) => ({
          role: m.role === "system" || m.role === "assistant" ? m.role : "user",
          content: m.content.trim()
        }))
    : [];

  if (!cleanMessages.some((m) => m.role === "system")) {
    cleanMessages.unshift({ role: "system", content: UNIVERSAL_SYSTEM_PROMPT });
  } else {
    // Ensure image tag guidance is always included in system instruction
    const sysIdx = cleanMessages.findIndex((m) => m.role === "system");
    if (!cleanMessages[sysIdx].content.includes("[[IMG:")) {
      cleanMessages[sysIdx].content +=
        "\nAgar foydalanuvchi biror joy, shahar, davlat, obida, tabiat yoki rasm ko‘rsatishni so‘rasa, javobga 1-3 ta [[IMG: English Wikipedia Title]] tegi qo‘sh (masalan [[IMG: Tashkent]], [[IMG: Registan]]).";
    }
  }

  let lastError = null;
  for (const candidateModel of modelsToTry) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 28000);
    try {
      const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: candidateModel,
          messages: cleanMessages,
          temperature,
          max_tokens
        })
      });

      const text = await response.text();
      let data = {};
      try {
        data = text ? JSON.parse(text) : {};
      } catch {}

      if (!response.ok) {
        lastError = new Error(data?.error?.message || `Groq HTTP ${response.status}`);
        if (response.status === 401) throw lastError;
        continue;
      }

      const rawReply = data?.choices?.[0]?.message?.content?.trim();
      if (rawReply) {
        // Extract [[IMG: ...]] tags and resolve real images
        const imgQueries = [];
        const imgRegex = /\[\[IMG:\s*([^\]]+?)\s*\]\]/gi;
        let match;
        while ((match = imgRegex.exec(rawReply)) !== null) {
          const q = match[1].trim();
          if (q && !imgQueries.includes(q) && imgQueries.length < 3) imgQueries.push(q);
        }

        const cleanReply = rawReply.replace(imgRegex, "").replace(/\n{3,}/g, "\n\n").trim();

        // Also check if user explicitly asked for images/photos and AI emitted no tag
        const lastUserText = [...cleanMessages].reverse().find((m) => m.role === "user")?.content || "";
        if (!imgQueries.length && /(rasm|rasmi|rasmlar|photo|image|picture|surat|ko‘rsat)/i.test(lastUserText)) {
          const cleanedUserQ = lastUserText
            .replace(/(rasm(i|lari|ini)?|ko‘rsat|ber|chiqar|haqida|photo|image|picture|of|show|me)/gi, " ")
            .replace(/\s+/g, " ")
            .trim();
          if (cleanedUserQ.length >= 2) imgQueries.push(cleanedUserQ);
        }

        let images = [];
        if (imgQueries.length) {
          const resolved = await Promise.all(imgQueries.map((q) => fetchPlacePhoto(q)));
          images = resolved.filter(Boolean);
        }

        return { reply: cleanReply, model: candidateModel, images };
      }
      lastError = new Error("Groq bo‘sh javob qaytardi");
    } catch (err) {
      lastError = err;
      if (String(err?.message || "").includes("401")) throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastError || new Error("Groq AI xizmatiga ulanib bo‘lmadi");
}

function serveStaticFile(reqPath, res) {
  let rel;
  try {
    const cleanPath = decodeURIComponent(reqPath.split("?")[0]);
    rel = cleanPath === "/" ? "index.html" : cleanPath.replace(/^[/\\]+/, "");
  } catch {
    res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Noto‘g‘ri manzil");
    return;
  }

  const fullPath = path.resolve(ROOT_DIR, rel);
  const relativePath = path.relative(ROOT_DIR, fullPath);
  const segments = relativePath.split(path.sep);
  if (
    !relativePath ||
    relativePath === ".." ||
    relativePath.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relativePath) ||
    segments.some((segment) => segment.startsWith(".")) ||
    segments[0]?.toLowerCase() === "data"
  ) {
    res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Taqiqlangan");
    return;
  }

  fs.realpath(fullPath, (err, resolvedPath) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Topilmadi");
      return;
    }
    const resolvedRelativePath = path.relative(ROOT_DIR, resolvedPath);
    if (
      !resolvedRelativePath ||
      resolvedRelativePath === ".." ||
      resolvedRelativePath.startsWith(`..${path.sep}`) ||
      path.isAbsolute(resolvedRelativePath) ||
      resolvedRelativePath.split(path.sep).some((segment) => segment.startsWith(".")) ||
      resolvedRelativePath.split(path.sep)[0]?.toLowerCase() === "data"
    ) {
      res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Taqiqlangan");
      return;
    }
    fs.stat(resolvedPath, (statErr, stat) => {
    if (statErr || !stat.isFile()) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Topilmadi");
      return;
    }
    const ext = path.extname(resolvedPath).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
    const stream = fs.createReadStream(resolvedPath);
    stream.on("error", () => {
      if (!res.headersSent) {
        res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("Faylni o‘qib bo‘lmadi");
      } else {
        res.destroy();
      }
    });
    stream.pipe(res);
    });
  });
}

// Initialize DB once on startup
ensureDb();

const server = http.createServer(async (req, res) => {
  const fullUrl = new URL(req.url || "/", "http://localhost");
  const urlPath = fullUrl.pathname;
  const origin = req.headers.origin;
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Session-Token");
  }
  res.setHeader("Vary", "Origin");

  if (req.method === "OPTIONS") {
    if (origin && !ALLOWED_ORIGINS.has(origin)) {
      res.writeHead(403);
      res.end();
      return;
    }
    res.writeHead(204);
    res.end();
    return;
  }

  // 1. Health
  if (req.method === "GET" && urlPath === "/api/health") {
    sendJson(res, 200, {
      ok: true,
      provider: "groq",
      configured: Boolean((process.env.GROQ_API_KEY || "").trim()),
      model: DEFAULT_MODEL,
      authEnabled: true
    });
    return;
  }

  // 2. Real Place / Landmark Photo Lookup
  if (req.method === "GET" && urlPath === "/api/place-photo") {
    if (isRateLimited(req, "place-photo", 60, 10 * 60 * 1000)) {
      sendJson(res, 429, { error: "Rasm qidiruv urinishlari soni oshdi. Keyinroq urinib ko‘ring." });
      return;
    }
    const q = fullUrl.searchParams.get("q") || "";
    if (q.length > 160) {
      sendJson(res, 400, { error: "Qidiruv so‘rovi juda uzun" });
      return;
    }
    const photo = await fetchPlacePhoto(q);
    if (!photo) {
      sendJson(res, 404, { error: "Rasm topilmadi" });
      return;
    }
    sendJson(res, 200, photo);
    return;
  }

  // 3. Register
  if (req.method === "POST" && urlPath === "/api/register") {
    if (isRateLimited(req, "register", 5, 60 * 60 * 1000)) {
      sendJson(res, 429, { error: "Juda ko‘p urinish. Keyinroq qayta urinib ko‘ring." });
      return;
    }
    try {
      const body = await readJsonBody(req, 16 * 1024);
      const name = String(body.name || "").trim();
      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");

      if (name.length > 80 || email.length > 254 || password.length > 128) {
        sendJson(res, 400, { error: "Ism, email yoki parol ruxsat etilgan uzunlikdan oshdi" });
        return;
      }
      if (!name || !email || password.length < 8) {
        sendJson(res, 400, { error: "Ism, email va kamida 8 belgili parol kiriting" });
        return;
      }

      if (ADMIN_EMAIL && email === ADMIN_EMAIL) {
        sendJson(res, 409, { error: "Bu email administrator hisobiga tegishli" });
        return;
      }

      const db = ensureDb();
      if (db.users.some((u) => String(u.email).toLowerCase() === email)) {
        sendJson(res, 409, { error: "Bu email bilan hisob allaqachon mavjud" });
        return;
      }

      const newUser = {
        id: db.users.reduce((m, u) => Math.max(m, u.id || 0), 0) + 1,
        name,
        email,
        passwordHash: hashPassword(password),
        role: "user",
        hasAccess: true,
        plan: "trial",
        learnedWords: 0,
        writingCount: 0,
        createdAt: new Date().toISOString(),
        lastLoginAt: new Date().toISOString(),
        lastIp: getClientIp(req),
        device: getDeviceSummary(req)
      };
      db.users.push(newUser);
      db.progress[newUser.id] = [];

      const token = crypto.randomBytes(24).toString("hex");
      db.sessions[token] = {
        userId: newUser.id,
        expiresAt: Date.now() + 1000 * 60 * 60 * 24 * 30
      };
      logActivity(db, `Yangi foydalanuvchi ro‘yxatdan o‘tdi: ${name}`, email);
      saveDb(db);

      sendJson(
        res,
        200,
        { ok: true, user: sanitizeUser(newUser), token },
        { "Set-Cookie": sessionCookie(token, req) }
      );
    } catch (err) {
      sendJson(res, err?.statusCode || 400, { error: err?.message || "Ro‘yxatdan o‘tishda xatolik" });
    }
    return;
  }

  if (req.method === "POST" && urlPath === "/api/login") {
    if (isRateLimited(req, "login", 10, 15 * 60 * 1000)) {
      sendJson(res, 429, { error: "Juda ko‘p urinish. Keyinroq qayta urinib ko‘ring." });
      return;
    }
    try {
      const body = await readJsonBody(req, 16 * 1024);
      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");
      if (email.length > 254 || password.length > 128) {
        sendJson(res, 400, { error: "Email yoki parol ruxsat etilgan uzunlikdan oshdi" });
        return;
      }
      const db = ensureDb();
      const user = db.users.find((u) => String(u.email).toLowerCase() === email);

      if (!user || !verifyPassword(password, user.passwordHash)) {
        sendJson(res, 401, { error: "Email yoki parol noto‘g‘ri" });
        return;
      }

      user.lastLoginAt = new Date().toISOString();
      user.lastIp = getClientIp(req);
      user.device = getDeviceSummary(req);

      const token = crypto.randomBytes(24).toString("hex");
      db.sessions[token] = {
        userId: user.id,
        expiresAt: Date.now() + 1000 * 60 * 60 * 24 * 30
      };
      logActivity(db, `Tizimga kirdi (${user.device})`, user.email);
      saveDb(db);

      sendJson(
        res,
        200,
        { ok: true, user: sanitizeUser(user), token },
        { "Set-Cookie": sessionCookie(token, req) }
      );
    } catch (err) {
      sendJson(res, err?.statusCode || 400, { error: err?.message || "Kirishda xatolik" });
    }
    return;
  }

  // 5. Logout
  if (req.method === "POST" && urlPath === "/api/logout") {
    const db = ensureDb();
    const { token } = getSessionUser(req, db);
    if (token && db.sessions[token]) {
      delete db.sessions[token];
      saveDb(db);
    }
    const secure = req.socket?.encrypted || req.headers["x-forwarded-proto"] === "https" ? "; Secure" : "";
    sendJson(res, 200, { ok: true }, { "Set-Cookie": `wa_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}` });
    return;
  }

  // 6. Current User (/api/me)
  if (req.method === "GET" && urlPath === "/api/me") {
    const db = ensureDb();
    const { user } = getSessionUser(req, db);
    sendJson(res, 200, { user: user ? sanitizeUser(user) : null });
    return;
  }

  // 7. User Progress
  if (req.method === "GET" && urlPath === "/api/progress") {
    const db = ensureDb();
    const { user } = getSessionUser(req, db);
    if (!user) {
      sendJson(res, 401, { error: "Tizimga kirilmagan" });
      return;
    }
    sendJson(res, 200, db.progress[user.id] || []);
    return;
  }

  if (req.method === "POST" && urlPath === "/api/progress") {
    try {
      const db = ensureDb();
      const { user } = getSessionUser(req, db);
      if (!user) {
        sendJson(res, 401, { error: "Tizimga kirilmagan" });
        return;
      }
      const body = await readJsonBody(req, 16 * 1024);
      if (typeof body.learnedWords === "number") user.learnedWords = Math.max(user.learnedWords || 0, body.learnedWords);
      if (typeof body.writingCount === "number") user.writingCount = Math.max(user.writingCount || 0, body.writingCount);

      if (body.countryId) {
        const cid = Number(body.countryId);
        const rows = Array.isArray(db.progress[user.id]) ? db.progress[user.id] : [];
        const existing = rows.find((r) => Number(r.country_id) === cid);
        if (existing) {
          existing.completed = body.completed || existing.completed ? 1 : 0;
          existing.score = Math.max(Number(existing.score) || 0, Number(body.score) || 0);
        } else {
          rows.push({
            country_id: cid,
            completed: body.completed ? 1 : 0,
            score: Number(body.score) || 0
          });
        }
        db.progress[user.id] = rows;
      }
      user.lastLoginAt = new Date().toISOString();
      saveDb(db);
      sendJson(res, 200, { ok: true });
    } catch (err) {
      sendJson(res, err?.statusCode || 400, { error: err?.message || "Saqlashda xatolik" });
    }
    return;
  }

  if (req.method === "GET" && urlPath === "/api/admin/stats") {
    const db = ensureDb();
    const { user } = getSessionUser(req, db);
    if (!user || user.role !== "admin") {
      sendJson(res, 403, { error: "Faqat administrator kira oladi" });
      return;
    }

    const usersDetailed = db.users.map((u) => {
      const pRows = Array.isArray(db.progress[u.id]) ? db.progress[u.id] : [];
      const completedCount = pRows.filter((p) => p.completed).length;
      const totalScore = pRows.reduce((s, p) => s + (Number(p.score) || 0), 0);
      return {
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role || "user",
        hasAccess: u.hasAccess !== false,
        plan: u.plan || "trial",
        completedCount,
        totalScore,
        learnedWords: Number(u.learnedWords) || 0,
        writingCount: Number(u.writingCount) || 0,
        lastIp: u.lastIp || "-",
        device: u.device || "-",
        createdAt: u.createdAt,
        lastLoginAt: u.lastLoginAt
      };
    });

    const activeSubscriptions = usersDetailed.filter((u) => u.hasAccess && u.plan !== "trial").length;
    const revenue = db.subscriptions.filter((s) => s.type === "plan" && s.status === "ACTIVE").length * 3000;

    sendJson(res, 200, {
      users: usersDetailed.length,
      activeSubscriptions,
      revenue,
      usersList: usersDetailed,
      activity: db.activity.slice(0, 25),
      subscriptionsCount: db.subscriptions.length
    });
    return;
  }

  // 9. Admin User Access Toggle / Delete
  if (req.method === "POST" && urlPath === "/api/admin/user-access") {
    try {
      const db = ensureDb();
      const { user } = getSessionUser(req, db);
      if (!user || user.role !== "admin") {
        sendJson(res, 403, { error: "Ruxsat yo‘q" });
        return;
      }
      const body = await readJsonBody(req, 16 * 1024);
      const targetId = Number(body.userId);
      const target = db.users.find((u) => u.id === targetId);
      if (!target) {
        sendJson(res, 404, { error: "Foydalanuvchi topilmadi" });
        return;
      }
      if (body.action === "delete" && target.role !== "admin") {
        db.users = db.users.filter((u) => u.id !== targetId);
        delete db.progress[targetId];
        saveDb(db);
        sendJson(res, 200, { ok: true });
        return;
      }
      if (typeof body.hasAccess === "boolean") target.hasAccess = body.hasAccess;
      if (body.plan) target.plan = String(body.plan);
      saveDb(db);
      sendJson(res, 200, { ok: true, user: sanitizeUser(target) });
    } catch (err) {
      sendJson(res, err?.statusCode || 400, { error: err?.message || "Xatolik" });
    }
    return;
  }

  if (req.method === "POST" && urlPath === "/api/orders") {
    if (isRateLimited(req, "orders", 5, 10 * 60 * 1000)) {
      sendJson(res, 429, { ok: false, error: "Buyurtmalar uchun urinishlar soni oshdi. Keyinroq urinib ko‘ring." });
      return;
    }
    try {
      const body = await readJsonBody(req, 16 * 1024);
      if (!body || typeof body !== "object" || Array.isArray(body)) {
        sendJson(res, 400, { ok: false, error: "Buyurtma ma’lumotlari noto‘g‘ri" });
        return;
      }
      const plan = body.plan === "pro" ? "pro" : body.plan === "pass" ? "pass" : "";
      const method = ["payme", "click", "card"].includes(body.method) ? body.method : "";
      const billing = ["monthly", "yearly"].includes(body.billing) ? body.billing : "";
      const contact = typeof body.contact === "string" ? body.contact.trim() : "";
      const promo = typeof body.promo === "string" ? body.promo.trim().toUpperCase() : "";
      if (!plan || !method || !billing || !contact || contact.length > 254 || promo.length > 32) {
        sendJson(res, 400, { ok: false, error: "Buyurtma ma’lumotlari noto‘g‘ri" });
        return;
      }
      if (!BOT_ORDER_WEBHOOK_URL || WEBHOOK_SECRET.length < 32) {
        sendJson(res, 503, { ok: false, error: "Buyurtma xizmati hozir sozlanmagan" });
        return;
      }

      const db = ensureDb();
      const { user } = getSessionUser(req, db);
      const price = plan === "pro" ? (billing === "yearly" ? 81000 : 9000) : (billing === "yearly" ? 27000 : 3000);
      const amount = promo === "WORLD30"
        ? `0 UZS 30 kun; ${price.toLocaleString("en-US").replace(/,/g, " ")} UZS/${billing === "yearly" ? "yil" : "oy"}`
        : `${price.toLocaleString("en-US").replace(/,/g, " ")} UZS / ${billing === "yearly" ? "yil" : "oy"}`;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 10000);
      try {
        const response = await fetch(BOT_ORDER_WEBHOOK_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-webhook-secret": WEBHOOK_SECRET
          },
          signal: controller.signal,
          body: JSON.stringify({
            plan: plan === "pro" ? "Pro Polyglot + AI" : "World Academy Pass",
            amount,
            method,
            contact,
            promo,
            userId: user ? String(user.id) : ""
          })
        });
        const result = await response.json();
        if (!response.ok || !result.ok) {
          sendJson(res, 502, { ok: false, error: "Buyurtmani yuborib bo‘lmadi" });
          return;
        }
        sendJson(res, 200, { ok: true, orderId: result.orderId, status: "PENDING" });
      } finally {
        clearTimeout(timer);
      }
    } catch (err) {
      console.error("Order forwarding failed:", err);
      sendJson(res, err?.statusCode || 502, { ok: false, error: err?.statusCode === 413 ? err.message : "Buyurtmani yuborib bo‘lmadi" });
    }
    return;
  }

  // 10. AI Chat (with Image Card extraction)
  if (req.method === "POST" && urlPath === "/api/ai/chat") {
    if (isRateLimited(req, "ai", 10, 10 * 60 * 1000)) {
      sendJson(res, 429, { error: "AI so‘rovlari limiti oshdi. Keyinroq qayta urinib ko‘ring." });
      return;
    }
    try {
      const body = await readJsonBody(req, 64 * 1024);
      const messages = Array.isArray(body.messages)
        ? body.messages
        : body.prompt
        ? [{ role: "user", content: String(body.prompt) }]
        : [];

      if (!messages.length) {
        sendJson(res, 400, { error: "Xabar matni bo‘sh bo‘lmasligi kerak" });
        return;
      }
      if (
        messages.length > 20 ||
        messages.some((message) => !message || typeof message.content !== "string" || message.content.length > 12000) ||
        messages.reduce((total, message) => total + message.content.length, 0) > 40000
      ) {
        sendJson(res, 400, { error: "AI so‘rovi ruxsat etilgan hajmdan oshdi" });
        return;
      }

      const model = body.model === undefined ? DEFAULT_MODEL : body.model;
      const temperature = body.temperature ?? 0.65;
      const maxTokens = body.maxTokens ?? body.max_tokens ?? 1800;
      if (
        typeof model !== "string" ||
        !model.trim() ||
        model.length > 100 ||
        typeof temperature !== "number" ||
        !Number.isFinite(temperature) ||
        temperature < 0 ||
        temperature > 2 ||
        !Number.isInteger(maxTokens) ||
        maxTokens < 1 ||
        maxTokens > 8192
      ) {
        sendJson(res, 400, { error: "AI so‘rovi sozlamalari noto‘g‘ri" });
        return;
      }

      const result = await callGroqApi({
        messages,
        model,
        temperature,
        max_tokens: maxTokens
      });
      sendJson(res, 200, result);
    } catch (err) {
      sendJson(res, err?.statusCode === 413 ? 413 : err?.statusCode === 400 ? 400 : 502, { error: err?.statusCode === 413 ? err.message : err?.message || "AI xatoligi" });
    }
    return;
  }

  // 11. Subscriptions (Plans & Newsletter)
  if (req.method === "POST" && urlPath === "/api/subscribe") {
    if (isRateLimited(req, "newsletter", 5, 60 * 60 * 1000)) {
      sendJson(res, 429, { ok: false, error: "Obuna urinishlari soni oshdi. Keyinroq qayta urinib ko‘ring." });
      return;
    }
    try {
      const body = await readJsonBody(req, 16 * 1024);
      if (!body || typeof body !== "object" || Array.isArray(body) || body.type !== "newsletter") {
        sendJson(res, 400, { ok: false, error: "This endpoint only accepts newsletter subscriptions" });
        return;
      }
      const email = typeof body.email === "string" ? body.email.trim() : "";
      if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        sendJson(res, 400, { ok: false, error: "Yaroqli email manzilini kiriting" });
        return;
      }
      const db = ensureDb();
      const { user } = getSessionUser(req, db);
      const entry = {
        id: db.subscriptions.length + 1,
        userId: user?.id || null,
        type: "newsletter",
        plan: "",
        method: "",
        billing: "",
        contact: email,
        promo: "",
        createdAt: new Date().toISOString()
      };
      db.subscriptions.push(entry);
      logActivity(db, `Yangiliklar obunasi saqlandi: ${entry.contact}`, user?.email || entry.contact);
      saveDb(db);
      sendJson(res, 200, { ok: true, subscription: entry });
    } catch (err) {
      sendJson(res, err?.statusCode || 400, { error: err?.message || "Obuna saqlanmadi" });
    }
    return;
  }

  if (req.method === "GET") {
    serveStaticFile(req.url || "/", res);
    return;
  }

  sendJson(res, 404, { error: "API marshruti topilmadi" });
});

server.listen(PORT, () => {
  const hasKey = Boolean((process.env.GROQ_API_KEY || "").trim());
  console.log(`World Academy server ishga tushdi: http://localhost:${PORT}`);
  console.log(`Groq AI (.env): ${hasKey ? "FAOL" : "KALIT TOPILMADI"} | Model: ${DEFAULT_MODEL}`);
  console.log(`Admin hisob: ${ADMIN_EMAIL && ADMIN_PASSWORD ? "ENV sozlangan" : "ADMIN_EMAIL va ADMIN_PASSWORD talab qilinadi"}`);
});
