require('dotenv').config();
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');
const express = require('express');
const { Telegraf, Markup } = require('telegraf');

// Token is read strictly from .env / environment variables (never hardcoded!)
const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || process.env.BOT_TOKEN;
const ADMIN_CHAT_ID = process.env.TELEGRAM_CHAT_ID || process.env.ADMIN_CHAT_ID || '';
const ADMIN_USER_ID = process.env.ADMIN_USER_ID || '';
const PORT = Number(process.env.BOT_PORT || process.env.PORT || 3001);
const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET || '';
const configuredWebAppUrl = process.env.WEBAPP_URL || 'https://subtle-sunburst-ad563f.netlify.app/';

let WEBAPP_URL;
try {
  const parsedWebAppUrl = new URL(configuredWebAppUrl);
  if (parsedWebAppUrl.protocol !== 'https:') throw new Error();
  WEBAPP_URL = parsedWebAppUrl.toString().replace(/\/?$/, '/');
} catch {
  console.error('WEBAPP_URL must be a valid HTTPS URL');
  process.exit(1);
}

const ALLOWED_ORIGINS = new Set(
  (process.env.CORS_ORIGINS || 'http://localhost:8000,http://127.0.0.1:8000,http://localhost:3000,https://subtle-sunburst-ad563f.netlify.app')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean)
);

if (!BOT_TOKEN) {
  console.error('TELEGRAM_BOT_TOKEN (or BOT_TOKEN) is not configured in .env');
  process.exit(1);
}

const DEFAULT_PAID_PRICES = {
  'United States': 19000,
  'United Kingdom': 15000,
  'Japan': 15000,
  'South Korea': 12000,
  'France': 14000,
  'Germany': 14000,
  'Italy': 12000,
  'Switzerland': 18000,
  'United Arab Emirates': 15000,
  'Canada': 15000,
  'Australia': 14000,
  'Singapore': 13000,
  'Norway': 16000,
  'Sweden': 13000,
  'Netherlands': 12000,
  'Spain': 11000,
  'Turkey': 9000,
  'China': 11000,
  'New Zealand': 14000,
  'Qatar': 13000,
  'Saudi Arabia': 12000,
  'Iceland': 15000,
  'Austria': 11000,
  'Maldives': 10000
};

const PAID_PLACES = [
  { id: 'registan-night', title: 'Registon tungi nurlari', country: 'Uzbekistan', price: 12000 },
  { id: 'cappadocia-balloons', title: 'Kapadokiya havo sharlari', country: 'Turkey', price: 15000 },
  { id: 'iceland-aurora', title: "Islandiya shimol yog'dusi", country: 'Iceland', price: 18000 },
  { id: 'petra-candle-night', title: 'Petra shamli tungi sayohati', country: 'Jordan', price: 16000 },
  { id: 'kyoto-bamboo-dawn', title: "Kyoto bambuk o'rmoni tongi", country: 'Japan', price: 14000 },
  { id: 'santorini-sunset', title: 'Santorini quyosh botishi', country: 'Greece', price: 15000 }
];

function loadCatalogData() {
  let countries = [];
  let placesByCountry = {};
  try {
    const code = fs.readFileSync(path.join(__dirname, 'countries.js'), 'utf8');
    const sb = {};
    vm.createContext(sb);
    vm.runInContext(`${code}\nthis.FALLBACK_COUNTRIES = FALLBACK_COUNTRIES;`, sb);
    if (Array.isArray(sb.FALLBACK_COUNTRIES)) countries = sb.FALLBACK_COUNTRIES;
  } catch (err) {
    console.warn('Could not load countries.js:', err.message);
  }
  try {
    const code = fs.readFileSync(path.join(__dirname, 'learning-data.js'), 'utf8');
    const sb = {};
    vm.createContext(sb);
    vm.runInContext(`${code}\nthis.COUNTRY_PLACES = typeof COUNTRY_PLACES !== "undefined" ? COUNTRY_PLACES : {};`, sb);
    if (sb.COUNTRY_PLACES && typeof sb.COUNTRY_PLACES === 'object') placesByCountry = sb.COUNTRY_PLACES;
  } catch {}
  return { countries, placesByCountry };
}

const { countries: COUNTRIES, placesByCountry: PLACES_BY_COUNTRY } = loadCatalogData();

function formatUZS(n) {
  return `${Math.max(0, Math.round(Number(n) || 0)).toLocaleString('en-US').replace(/,/g, ' ')} UZS`;
}

function maskCardDigits(text) {
  return String(text ?? '').replace(/\b(?:\d[ -]*?){13,19}\b/g, (m) => {
    const d = m.replace(/\D/g, '');
    return d.length >= 13 ? `${d.slice(0, 4)} **** **** ${d.slice(-4)}` : m;
  });
}

function mainMenuKeyboard() {
  return Markup.keyboard([
    ['Davlatlar', 'Pullik joylar'],
    ["To'lov va Promo", 'World Teacher'],
    ['Saytni ochish', 'Yordam']
  ]).resize();
}

function buildCountryReply(country) {
  const price = DEFAULT_PAID_PRICES[country.name] || 0;
  const pricingText = price > 0 ? `Pullik (${formatUZS(price)})` : 'Bepul';
  const places = Array.isArray(PLACES_BY_COUNTRY[country.name])
    ? PLACES_BY_COUNTRY[country.name].slice(0, 4).map((p) => `- ${p.name}`)
    : [];
  const lines = [
    `${country.uzName || country.name} (${country.name})`,
    `Poytaxt: ${country.capital}`,
    `Mintaqa: ${country.region}`,
    `Til: ${country.lang}`,
    `Valyuta: ${country.currency}`,
    `Tarif: ${pricingText}`,
    '',
    country.description
  ];
  if (places.length) {
    lines.push('', 'Mashhur joylar:', ...places);
  }
  const buttons = [
    [Markup.button.url('Joylar va 200 faktni ochish', `${WEBAPP_URL}places.html?country=${country.id}`)]
  ];
  if (price > 0) {
    buttons.push([Markup.button.url(`To'lov (${formatUZS(price)})`, `${WEBAPP_URL}payment.html?country=${country.id}`)]);
  }
  buttons.push([Markup.button.url('Barcha davlatlar', `${WEBAPP_URL}countries.html`)]);
  return { text: lines.join('\n'), extra: Markup.inlineKeyboard(buttons) };
}

const bot = new Telegraf(BOT_TOKEN);
const app = express();
app.use(express.json({ limit: '16kb' }));

bot.catch((err) => {
  console.error('Telegram update failed:', err instanceof Error ? err.name : 'UnknownError');
});

app.use((req, res, next) => {
  const origin = req.get('Origin');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.vary('Origin');
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    res.header('Access-Control-Allow-Origin', origin);
    res.header('Access-Control-Allow-Headers', 'Content-Type, x-webhook-secret');
    res.header('Access-Control-Allow-Methods', 'POST, OPTIONS');
  }
  if (req.method === 'OPTIONS') return res.sendStatus(origin && !ALLOWED_ORIGINS.has(origin) ? 403 : 204);
  next();
});

// Register clean Telegram command menu
bot.telegram.setMyCommands([
  { command: 'start', description: 'Bosh menyuni ochish' },
  { command: 'davlat', description: 'Davlat haqida qidirish (masalan: /davlat Yaponiya)' },
  { command: 'joylar', description: 'Pullik va qiziqarli joylar' },
  { command: 'tolov', description: "Payme va karta orqali to'lov" },
  { command: 'yordam', description: 'Botdan foydalanish boyicha yordam' }
]).catch(() => {});

bot.start(async (ctx) => {
  const payload = String(ctx.startPayload || '').trim();

  if (payload === 'payment') {
    return ctx.reply(
      [
        "World Academy - To'lov va Promo bo'limi",
        '',
        "1. Saytdagi To'lov sahifasini oching.",
        "2. Tarif, pullik davlat yoki pullik joyni tanlang.",
        "3. Agar promo kodingiz bo'lsa kiriting.",
        "4. Payme yoki xavfsiz maskalangan karta so'rovini yuboring.",
        'Eslatma: CVV yoki SMS kodni hech qachon yubormang.'
      ].join('\n'),
      Markup.inlineKeyboard([
        [Markup.button.url("To'lov sahifasini ochish", `${WEBAPP_URL}payment.html`)],
        [Markup.button.url('Pullik joylar', `${WEBAPP_URL}places.html#paid-places`)],
        [Markup.button.url('Savol-javoblar', `${WEBAPP_URL}faq.html`)]
      ])
    );
  }

  const countryMatch = payload.match(/^country_(\d+)$/);
  if (countryMatch) {
    const country = COUNTRIES.find((c) => Number(c.id) === Number(countryMatch[1]));
    if (country) {
      const { text, extra } = buildCountryReply(country);
      return ctx.reply(text, extra);
    }
  }

  const placeMatch = payload.match(/^place_([a-z0-9-]+)$/i);
  if (placeMatch) {
    const place = PAID_PLACES.find((p) => p.id === placeMatch[1]);
    if (place) {
      return ctx.reply(
        [
          `${place.title} (${place.country})`,
          `Narx: ${formatUZS(place.price)}`,
          '',
          "Ushbu qiziqarli yo'nalishni saytdagi Pullik joylar bo'limida ochishingiz mumkin."
        ].join('\n'),
        Markup.inlineKeyboard([
          [Markup.button.url("To'lovga o'tish", `${WEBAPP_URL}payment.html?place=${place.id}`)],
          [Markup.button.url('Barcha pullik joylar', `${WEBAPP_URL}places.html#paid-places`)]
        ])
      );
    }
  }

  await ctx.reply(
    [
      'Assalomu alaykum! World Academy botiga xush kelibsiz.',
      '',
      'Bu bot orqali osongina:',
      '- Istalgan davlat nomini yozib ma\'lumot olish',
      '- 200 ta fakt va mashhur joylarni ochish',
      "- Pullik joylar va to'lov sahifasiga o'tish mumkin.",
      '',
      'Quyidagi tugmalardan birini tanlang yoki davlat nomini yozing (masalan: Turkiya).'
    ].join('\n'),
    mainMenuKeyboard()
  );
});

bot.command('joylar', (ctx) => {
  const lines = ['Qiziqarli pullik joylar:', ''];
  PAID_PLACES.forEach((p, idx) => {
    lines.push(`${idx + 1}. ${p.title} (${p.country}) - ${formatUZS(p.price)}`);
  });
  return ctx.reply(
    lines.join('\n'),
    Markup.inlineKeyboard([
      [Markup.button.url("Pullik joylarni ko'rish", `${WEBAPP_URL}places.html#paid-places`)],
      [Markup.button.url("To'lov sahifasi", `${WEBAPP_URL}payment.html`)]
    ])
  );
});

bot.command('tolov', (ctx) => {
  return ctx.reply(
    [
      "To'lov bo'yicha qisqa yo'riqnoma:",
      "- Saytda kerakli davlat yoki pullik joyni tanlang.",
      "- Payme yoki maskalangan karta so'rovini yuboring.",
      "- Promo kod maydoniga o'zingizdagi kodni kiriting.",
      '- Hech qachon CVV yoki maxfiy kod bermang.'
    ].join('\n'),
    Markup.inlineKeyboard([[Markup.button.url("To'lovni boshlash", `${WEBAPP_URL}payment.html`)]])
  );
});

bot.command('yordam', (ctx) => {
  return ctx.reply(
    [
      'Botdan foydalanish juda oson:',
      '- Davlat nomini oddiy yozing: masalan, O\'zbekiston, Yaponiya, Fransiya.',
      '- /joylar - qiziqarli pullik joylar ro\'yxati.',
      "- /tolov - Payme va karta yo'riqnomasi.",
      '- /start - bosh menyuga qaytish.'
    ].join('\n'),
    mainMenuKeyboard()
  );
});

bot.command('davlat', (ctx) => {
  const q = ctx.message.text.replace(/^\/davlat\s*/i, '').trim().toLowerCase();
  if (!q) return ctx.reply('Davlat nomini kiriting. Masalan: /davlat Yaponiya');
  const found = COUNTRIES.find((c) =>
    `${c.name} ${c.uzName} ${c.capital}`.toLowerCase().includes(q)
  );
  if (!found) return ctx.reply(`"${q}" bo'yicha davlat topilmadi. Boshqa nom yozib ko'ring.`);
  const { text, extra } = buildCountryReply(found);
  return ctx.reply(text, extra);
});

bot.hears('Davlatlar', (ctx) =>
  ctx.reply(
    '108 ta davlat katalogini ochish uchun tugmani bosing yoki botga davlat nomini yozing.',
    Markup.inlineKeyboard([[Markup.button.url('Davlatlar katalogi', `${WEBAPP_URL}countries.html`)]])
  )
);

bot.hears('Pullik joylar', (ctx) => {
  const lines = ['Tanlangan pullik joylar:', ''];
  PAID_PLACES.forEach((p, idx) => lines.push(`${idx + 1}. ${p.title} - ${formatUZS(p.price)}`));
  return ctx.reply(
    lines.join('\n'),
    Markup.inlineKeyboard([[Markup.button.url("Saytda ko'rish", `${WEBAPP_URL}places.html#paid-places`)]])
  );
});

bot.hears("To'lov va Promo", (ctx) =>
  ctx.reply(
    "To'lov sahifasida Payme yoki karta so'rovi orqali buyurtma bering. Promo kodingiz bo'lsa o'sha yerda kiriting.",
    Markup.inlineKeyboard([[Markup.button.url("To'lov sahifasi", `${WEBAPP_URL}payment.html`)]])
  )
);

bot.hears('World Teacher', (ctx) =>
  ctx.reply(
    'World Teacher yordamchisi saytning bosh sahifasida mavjud. Istalgan fan, til yoki davlat haqida savol bering.',
    Markup.inlineKeyboard([[Markup.button.url('World Teacher ni ochish', WEBAPP_URL)]])
  )
);

bot.hears('Saytni ochish', (ctx) =>
  ctx.reply('World Academy platformasini ochish:', Markup.inlineKeyboard([[Markup.button.url('World Academy sayti', WEBAPP_URL)]]))
);

bot.hears('Yordam', (ctx) =>
  ctx.reply(
    'Istalgan davlat nomini yozing (masalan: Italiya, Yaponiya) — bot sizga qisqa ma\'lumot, poytaxt, narx va saytdagi havolani yuboradi.',
    Markup.inlineKeyboard([[Markup.button.url('FAQ sahifasi', `${WEBAPP_URL}faq.html`)]])
  )
);

// Plain text country lookup so anyone can just type a country name!
bot.on('text', (ctx) => {
  const q = String(ctx.message.text || '').trim().toLowerCase();
  if (!q || q.startsWith('/')) return;
  const found = COUNTRIES.find((c) =>
    `${c.name} ${c.uzName} ${c.capital}`.toLowerCase().includes(q)
  );
  if (found) {
    const { text, extra } = buildCountryReply(found);
    return ctx.reply(text, extra);
  }
  return ctx.reply(
    'Bu so\'rov bo\'yicha davlat topilmadi. Masalan "O\'zbekiston", "Turkiya" yoki "Yaponiya" deb yozib ko\'ring.',
    mainMenuKeyboard()
  );
});

// Webhook endpoint for server order notifications
app.post('/api/orders', async (req, res) => {
  try {
    if (WEBHOOK_SECRET.length < 32) {
      return res.status(503).json({ ok: false, error: 'Order webhook secret is not configured' });
    }
    const providedSecret = Buffer.from(String(req.headers['x-webhook-secret'] || ''));
    const expectedSecret = Buffer.from(WEBHOOK_SECRET);
    if (providedSecret.length !== expectedSecret.length || !crypto.timingSafeEqual(providedSecret, expectedSecret)) {
      return res.status(401).json({ ok: false, error: 'Unauthorized' });
    }
    if (!ADMIN_CHAT_ID) {
      return res.status(503).json({ ok: false, error: 'Order recipient is not configured' });
    }
    const body = req.body || {};
    const orderId = `WA-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const safeContact = maskCardDigits(String(body.contact || ''));
    const message = [
      'Yangi buyurtma (PENDING)',
      `ID: ${orderId}`,
      `Xizmat: ${String(body.plan || 'World Academy').slice(0, 80)}`,
      `Summa: ${String(body.amount || '').slice(0, 40)}`,
      `Usul: ${String(body.method || 'Payme').slice(0, 40)}`,
      `Aloqa: ${safeContact || 'kiritilmagan'}`
    ].join('\n');

    await bot.telegram.sendMessage(ADMIN_CHAT_ID, message, {
      ...Markup.inlineKeyboard([
        [
          Markup.button.callback('Tasdiqlash', `approve:${orderId}`),
          Markup.button.callback('Bekor qilish', `reject:${orderId}`)
        ]
      ])
    });
    return res.json({ ok: true, orderId, status: 'PENDING' });
  } catch {
    return res.status(500).json({ ok: false, error: 'Failed to send order' });
  }
});

function isAuthorizedAdmin(ctx) {
  const expected = ADMIN_USER_ID || (/^\d+$/.test(ADMIN_CHAT_ID) ? ADMIN_CHAT_ID : '');
  return Boolean(expected && String(ctx.from?.id) === expected && String(ctx.chat?.id) === String(ADMIN_CHAT_ID));
}

bot.action(/^approve:(.+)$/, async (ctx) => {
  if (!isAuthorizedAdmin(ctx)) return ctx.answerCbQuery("Ruxsat yo'q", { show_alert: true });
  await ctx.answerCbQuery('Tasdiqlandi');
  await ctx.editMessageReplyMarkup({ inline_keyboard: [] });
  await ctx.reply(`Buyurtma ${ctx.match[1]} tasdiqlandi.`);
});

bot.action(/^reject:(.+)$/, async (ctx) => {
  if (!isAuthorizedAdmin(ctx)) return ctx.answerCbQuery("Ruxsat yo'q", { show_alert: true });
  await ctx.answerCbQuery('Bekor qilindi');
  await ctx.editMessageReplyMarkup({ inline_keyboard: [] });
  await ctx.reply(`Buyurtma ${ctx.match[1]} bekor qilindi.`);
});

const server = app.listen(PORT, () => {
  console.log(`Bot webhook server listening on http://localhost:${PORT}`);
});

bot.launch().then(() => {
  console.log(`world_academy_bot launched (${COUNTRIES.length} countries loaded).`);
}).catch((err) => {
  console.error('Telegram bot failed to launch:', err instanceof Error ? err.name : 'UnknownError');
  server.close(() => process.exit(1));
});

process.once('SIGINT', () => { bot.stop('SIGINT'); server.close(); });
process.once('SIGTERM', () => { bot.stop('SIGTERM'); server.close(); });
