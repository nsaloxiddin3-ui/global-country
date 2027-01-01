"""World Academy — Real SQLite Database Layer (Python 3 stdlib, zero external dependencies)."""
import hashlib
import hmac
import json
import os
import secrets
import sqlite3
from datetime import datetime, timezone

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(ROOT_DIR, "data")
DB_PATH = os.path.join(DATA_DIR, "world_academy.db")


def utc_now():
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def hash_password(password: str, salt: str | None = None) -> str:
    salt = salt or secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 120000).hex()
    return f"{salt}:{digest}"


def verify_password(password: str, stored: str) -> bool:
    try:
        salt, expected = stored.split(":", 1)
    except ValueError:
        return False
    candidate = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 120000).hex()
    return hmac.compare_digest(candidate, expected)


def mask_card(raw: str) -> str:
    digits = "".join(ch for ch in str(raw or "") if ch.isdigit())
    if len(digits) < 8:
        return ""
    return f"{digits[:4]} **** **** {digits[-4:]}"


def get_conn() -> sqlite3.Connection:
    os.makedirs(DATA_DIR, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


DEFAULT_PAID_PLACES = [
    {
        "slug": "registan-night",
        "title": "Registon tungi nurlari",
        "country_name": "Uzbekistan",
        "category": "Tarixiy tajriba",
        "price": 12000,
        "timer_minutes": 45,
        "image_path": "assets/place-registan.jpg",
        "summary": "Samarqanddagi Registon maydonining tungi chiroqlari, Ulug'bek, Sherdor va Tillakori madrasalarining tarixiy sirlari.",
        "highlights": "Tungi yorug'lik shousi|3 ta madrasa arxitekturasi|Ipak yo'li tarixiy hikoyalari"
    },
    {
        "slug": "cappadocia-balloons",
        "title": "Kapadokiya havo sharlari",
        "country_name": "Turkey",
        "category": "Sarguzasht",
        "price": 15000,
        "timer_minutes": 45,
        "image_path": "assets/place-cappadocia.jpg",
        "summary": "Tong saharda yuzlab havo sharlari ostidagi vulqon vodiylari va qadimiy yerosti shaharlari bo'ylab virtual sayohat.",
        "highlights": "Tonggi parvoz marshruti|Yerosti shaharlari tarixi|Eng yaxshi kuzatuv nuqtalari"
    },
    {
        "slug": "iceland-aurora",
        "title": "Islandiya shimol yog'dusi",
        "country_name": "Iceland",
        "category": "Tabiat mo'jizasi",
        "price": 18000,
        "timer_minutes": 60,
        "image_path": "assets/place-aurora.jpg",
        "summary": "Muzliklar va lagunalar ustida porlovchi zumrad shimol yog'dusi, vulqonlar va kuzatish mavsumlari bo'yicha to'liq qo'llanma.",
        "highlights": "Aurora kuzatish kalendari|Muzlik lagunalari|Qishki xavfsizlik maslahatlari"
    },
    {
        "slug": "petra-candle-night",
        "title": "Petra shamli tungi sayohati",
        "country_name": "Jordan",
        "category": "Tarixiy tajriba",
        "price": 16000,
        "timer_minutes": 45,
        "image_path": "assets/place-petra.jpg",
        "summary": "Qizil qoya darasidan o'tib, minglab shamlar yorug'idagi Al-Xazne saroyiga eltuvchi unutilmas tungi marshrut.",
        "highlights": "Al-Siq darasi sirlari|Nabatiylar sivilizatsiyasi|Foto nuqtalar xaritasi"
    },
    {
        "slug": "kyoto-bamboo-dawn",
        "title": "Kyoto bambuk o'rmoni tongi",
        "country_name": "Japan",
        "category": "Madaniyat",
        "price": 14000,
        "timer_minutes": 45,
        "image_path": "assets/place-kyoto.jpg",
        "summary": "Tumanli tongda Arashiyama bambuk yo'lagi, qadimiy ibodatxonalar va yapon choy madaniyati bilan tanishuv.",
        "highlights": "Arashiyama marshruti|Yapon etiket qoidalari|Mavsumiy gullash vaqti"
    },
    {
        "slug": "santorini-sunset",
        "title": "Santorini quyosh botishi",
        "country_name": "Greece",
        "category": "Sohil va sayohat",
        "price": 15000,
        "timer_minutes": 45,
        "image_path": "assets/place-santorini.jpg",
        "summary": "Oia qoyalaridagi oq uylar, moviy gumbazlar va Egey dengiziga botuvchi quyoshning eng go'zal manzaralari.",
        "highlights": "Oia kuzatuv maydoni|Vulkanik orol tarixi|Mahalliy oshxona tavsiyalari"
    }
]


def init_db(default_admin_login: str = "admin", default_admin_password: str = "93539353"):
    with get_conn() as conn:
        conn.executescript("""
            CREATE TABLE IF NOT EXISTS admins (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                role TEXT NOT NULL DEFAULT 'admin',
                created_by TEXT DEFAULT 'system',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS sessions (
                token TEXT PRIMARY KEY,
                subject_type TEXT NOT NULL,
                subject_id INTEGER NOT NULL,
                username TEXT NOT NULL,
                role TEXT NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                login TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                plan TEXT NOT NULL DEFAULT 'free',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS countries (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                uz_name TEXT NOT NULL,
                flag TEXT DEFAULT 'UN',
                capital TEXT NOT NULL,
                region TEXT NOT NULL,
                lat REAL DEFAULT 0,
                lon REAL DEFAULT 0,
                lang TEXT NOT NULL,
                currency TEXT NOT NULL,
                description TEXT NOT NULL,
                places_text TEXT DEFAULT '',
                is_paid INTEGER NOT NULL DEFAULT 0,
                price INTEGER NOT NULL DEFAULT 0,
                timer_minutes INTEGER NOT NULL DEFAULT 45,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS paid_places (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                slug TEXT UNIQUE,
                title TEXT NOT NULL,
                country_name TEXT NOT NULL,
                category TEXT NOT NULL,
                price INTEGER NOT NULL DEFAULT 10000,
                timer_minutes INTEGER NOT NULL DEFAULT 45,
                image_path TEXT NOT NULL,
                summary TEXT NOT NULL,
                highlights TEXT DEFAULT '',
                is_active INTEGER NOT NULL DEFAULT 1,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS promo_codes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                code TEXT UNIQUE NOT NULL,
                discount_percent INTEGER NOT NULL DEFAULT 0,
                free_days INTEGER NOT NULL DEFAULT 0,
                active INTEGER NOT NULL DEFAULT 1,
                usage_count INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS orders (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                order_code TEXT UNIQUE NOT NULL,
                item_type TEXT NOT NULL,
                item_id TEXT DEFAULT '',
                item_name TEXT NOT NULL,
                original_amount INTEGER NOT NULL,
                discount_amount INTEGER NOT NULL DEFAULT 0,
                final_amount INTEGER NOT NULL,
                promo_code TEXT DEFAULT '',
                method TEXT NOT NULL,
                masked_card TEXT DEFAULT '',
                contact TEXT DEFAULT '',
                status TEXT NOT NULL DEFAULT 'PENDING',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS activity_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                event_type TEXT NOT NULL,
                page TEXT DEFAULT '',
                payload_json TEXT DEFAULT '{}',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS settings (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS entitlements (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                item_type TEXT NOT NULL,
                item_id TEXT NOT NULL,
                contact TEXT DEFAULT '',
                order_code TEXT DEFAULT '',
                source TEXT DEFAULT 'order',
                unlocked_at TEXT NOT NULL,
                UNIQUE(item_type, item_id, contact)
            );

            CREATE TABLE IF NOT EXISTS payme_transactions (
                payme_id TEXT PRIMARY KEY,
                order_code TEXT NOT NULL,
                amount_tiyin INTEGER NOT NULL,
                state INTEGER NOT NULL DEFAULT 1,
                create_time INTEGER NOT NULL,
                perform_time INTEGER DEFAULT 0,
                cancel_time INTEGER DEFAULT 0,
                reason INTEGER DEFAULT 0
            );
        """)

        # Seed default super admin (login: admin, password from env or 93539353)
        existing_admin = conn.execute(
            "SELECT id FROM admins WHERE lower(username) = lower(?)", (default_admin_login,)
        ).fetchone()
        if not existing_admin:
            conn.execute(
                "INSERT INTO admins (username, password_hash, role, created_by, created_at) VALUES (?, ?, 'superadmin', 'system', ?)",
                (default_admin_login, hash_password(default_admin_password), utc_now())
            )
        else:
            # Ensure default admin password stays synced with configured default password if explicitly requested
            pass

        # Seed paid places if empty
        count_places = conn.execute("SELECT COUNT(*) FROM paid_places").fetchone()[0]
        if count_places == 0:
            for p in DEFAULT_PAID_PLACES:
                conn.execute(
                    """INSERT OR IGNORE INTO paid_places
                       (slug, title, country_name, category, price, timer_minutes, image_path, summary, highlights, is_active, created_at)
                       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)""",
                    (
                        p["slug"], p["title"], p["country_name"], p["category"],
                        p["price"], p["timer_minutes"], p["image_path"],
                        p["summary"], p["highlights"], utc_now()
                    )
                )

        # Seed default promo codes (managed from Admin Panel, never shown in placeholders!)
        count_promos = conn.execute("SELECT COUNT(*) FROM promo_codes").fetchone()[0]
        if count_promos == 0:
            conn.execute(
                "INSERT INTO promo_codes (code, discount_percent, free_days, active, created_at) VALUES (?, ?, ?, 1, ?)",
                ("START20", 20, 0, utc_now())
            )
            conn.execute(
                "INSERT INTO promo_codes (code, discount_percent, free_days, active, created_at) VALUES (?, ?, ?, 1, ?)",
                ("FREE30", 100, 30, utc_now())
            )

        # Default settings
        defaults = {
            "default_timer_minutes": "45",
            "teacher_name": "World Teacher",
            "bot_username": os.environ.get("TELEGRAM_BOT_USERNAME", "world_academy_bot"),
            "card_note": "Karta raqami to'liq saqlanmaydi; faqat maskalangan ko'rinishda (8600 **** **** 1234) so'rov yuboriladi."
        }
        for k, v in defaults.items():
            conn.execute("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)", (k, v))

        conn.commit()


def log_activity(event_type: str, page: str = "", payload: dict | None = None):
    safe_payload = payload or {}
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO activity_logs (event_type, page, payload_json, created_at) VALUES (?, ?, ?, ?)",
            (event_type[:64], page[:120], json.dumps(safe_payload, ensure_ascii=False)[:1500], utc_now())
        )
        conn.commit()


def create_session(subject_type: str, subject_id: int, username: str, role: str) -> str:
    token = secrets.token_hex(24)
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO sessions (token, subject_type, subject_id, username, role, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            (token, subject_type, subject_id, username, role, utc_now())
        )
        conn.commit()
    return token


def get_session(token: str):
    if not token:
        return None
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM sessions WHERE token = ?", (token,)).fetchone()
        return dict(row) if row else None


def delete_session(token: str):
    if not token:
        return
    with get_conn() as conn:
        conn.execute("DELETE FROM sessions WHERE token = ?", (token,))
        conn.commit()


def grant_entitlement(item_type: str, item_id: str, contact: str = "", order_code: str = "", source: str = "order"):
    with get_conn() as conn:
        conn.execute(
            """INSERT OR IGNORE INTO entitlements (item_type, item_id, contact, order_code, source, unlocked_at)
               VALUES (?, ?, ?, ?, ?, ?)""",
            (str(item_type), str(item_id), str(contact or "").strip().lower(), str(order_code or ""), source, utc_now())
        )
        conn.commit()


def is_item_unlocked(item_type: str, item_id: str, order_code: str = "", contact: str = "") -> bool:
    with get_conn() as conn:
        if order_code:
            row = conn.execute(
                "SELECT 1 FROM entitlements WHERE order_code = ? AND item_type = ? AND item_id = ?",
                (order_code, str(item_type), str(item_id))
            ).fetchone()
            if row:
                return True
        if contact:
            c_low = str(contact).strip().lower()
            row = conn.execute(
                "SELECT 1 FROM entitlements WHERE item_type = ? AND item_id = ? AND contact = ?",
                (str(item_type), str(item_id), c_low)
            ).fetchone()
            if row:
                return True
            row_all = conn.execute(
                "SELECT 1 FROM entitlements WHERE item_type = 'plan' AND item_id IN ('pass','pro') AND contact = ?",
                (c_low,)
            ).fetchone()
            if row_all:
                return True
    return False

