"""World Academy — Python HTTP API + Static Server backed by SQLite & Telegram Bot API."""
import json
import mimetypes
import os
import re
import secrets
import urllib.error
import urllib.parse
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

from database import (
    ROOT_DIR,
    DB_PATH,
    create_session,
    delete_session,
    get_conn,
    get_session,
    grant_entitlement,
    hash_password,
    init_db,
    is_item_unlocked,
    log_activity,
    mask_card,
    utc_now,
    verify_password,
)


def load_env(path: str):
    if not os.path.exists(path):
        return
    with open(path, "r", encoding="utf-8") as f:
        for raw in f:
            line = raw.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            k = k.strip()
            v = v.strip().strip('"').strip("'")
            if k and k not in os.environ:
                os.environ[k] = v


load_env(os.path.join(ROOT_DIR, ".env"))

PORT = int(os.environ.get("PY_PORT") or os.environ.get("PORT") or "8000")
DEFAULT_ADMIN_LOGIN = os.environ.get("ADMIN_DEFAULT_LOGIN", "admin").strip()
DEFAULT_ADMIN_PASSWORD = os.environ.get("ADMIN_DEFAULT_PASSWORD", "93539353")
BOT_TOKEN = (os.environ.get("TELEGRAM_BOT_TOKEN") or os.environ.get("BOT_TOKEN") or "").strip()
CHAT_ID = (os.environ.get("TELEGRAM_CHAT_ID") or os.environ.get("ADMIN_CHAT_ID") or "").strip()
PAYME_MERCHANT_ID = (os.environ.get("PAYME_MERCHANT_ID") or "").strip()
PAYME_SECRET_KEY = (os.environ.get("PAYME_SECRET_KEY") or "").strip()
AI_API_KEY = (os.environ.get("WORLD_TEACHER_API_KEY") or os.environ.get("GROQ_API_KEY") or "").strip()
AI_MODEL = (os.environ.get("WORLD_TEACHER_MODEL") or os.environ.get("GROQ_MODEL") or "llama-3.3-70b-versatile").strip()

SENSITIVE_KEYS = {"cvv", "cvc", "ccv", "pin", "password", "rawcard", "cardnumber", "pan", "token", "secret"}
CARD_RE = re.compile(r"\b(?:\d[ -]*?){13,19}\b")


def scrub_payload(data):
    if not isinstance(data, dict):
        return {}
    out = {}
    for k, v in data.items():
        if str(k).lower() in SENSITIVE_KEYS:
            continue
        if isinstance(v, str):
            if "card" in str(k).lower():
                m = mask_card(v)
                out[k] = m if m else CARD_RE.sub(lambda mm: mask_card(mm.group(0)), v)[:400]
            else:
                out[k] = CARD_RE.sub(lambda mm: mask_card(mm.group(0)), v)[:400]
        elif isinstance(v, (int, float, bool)):
            out[k] = v
    return out


def send_telegram_message(event_type: str, data: dict, page: str = "") -> dict:
    safe_data = scrub_payload(data)
    log_activity(event_type, page, safe_data)
    if not BOT_TOKEN or not CHAT_ID:
        return {"ok": False, "configured": False}
    lines = [
        f"World Academy: {event_type}",
        f"Vaqt: {utc_now()}",
    ]
    if page:
        lines.append(f"Sahifa: {page}")
    for k, v in safe_data.items():
        if v not in ("", None):
            lines.append(f"- {k}: {v}")
    text = "\n".join(lines)[:3800]
    url = f"https://api.telegram.org/bot{BOT_TOKEN}/sendMessage"
    body = json.dumps({"chat_id": CHAT_ID, "text": text, "disable_web_page_preview": True}).encode("utf-8")
    req = urllib.request.Request(url, data=body, headers={"Content-Type": "application/json"}, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=8) as resp:
            res = json.loads(resp.read().decode("utf-8"))
            return {"ok": bool(res.get("ok")), "sent": True}
    except Exception:
        return {"ok": False, "error": "Telegram API ulanish xatosi"}


def call_world_teacher(prompt: str, messages=None) -> dict:
    if not AI_API_KEY:
        return {
            "reply": (
                "World Teacher lokal rejimda ishlamoqda. Savolingiz qabul qilindi: "
                f"\"{prompt[:160]}\". Davlatlar katalogi, 200 ta fakt va pullik joylar bo'limidan foydalanib "
                "batafsil ma'lumot olishingiz mumkin."
            ),
            "provider": "World Teacher"
        }
    clean_msgs = []
    if isinstance(messages, list) and messages:
        for m in messages[-12:]:
            if isinstance(m, dict) and isinstance(m.get("content"), str) and m["content"].strip():
                role = m.get("role") if m.get("role") in ("user", "assistant", "system") else "user"
                clean_msgs.append({"role": role, "content": m["content"].strip()[:4000]})
    if not clean_msgs:
        clean_msgs = [{"role": "user", "content": prompt[:4000]}]
    if not any(m["role"] == "system" for m in clean_msgs):
        clean_msgs.insert(0, {
            "role": "system",
            "content": (
                "Siz World Teacher — World Academy platformasining universal ustozisiz. "
                "O'zbek tilida sodda, aniq va smayliklarsiz javob bering."
            )
        })
    body = json.dumps({
        "model": AI_MODEL,
        "messages": clean_msgs,
        "temperature": 0.6,
        "max_tokens": 1200
    }).encode("utf-8")
    req = urllib.request.Request(
        "https://api.groq.com/openai/v1/chat/completions",
        data=body,
        headers={"Content-Type": "application/json", "Authorization": f"Bearer {AI_API_KEY}"},
        method="POST"
    )
    try:
        with urllib.request.urlopen(req, timeout=22) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            reply = data.get("choices", [{}])[0].get("message", {}).get("content", "").strip()
            return {"reply": reply or "Javob olinmadi.", "provider": "World Teacher"}
    except Exception:
        return {"reply": "World Teacher xizmatiga vaqtincha ulanib bo'lmadi. Keyinroq urinib ko'ring.", "provider": "World Teacher"}


def build_payme_url(amount_uzs: int, order_code: str, item_name: str) -> str | None:
    if not PAYME_MERCHANT_ID:
        return None
    import base64
    tiyin = int(amount_uzs) * 100
    params = f"m={PAYME_MERCHANT_ID};ac.order_id={order_code};a={tiyin};l=uz;d={urllib.parse.quote(item_name)}"
    encoded = base64.b64encode(params.encode("utf-8")).decode("ascii")
    return f"https://checkout.paycom.uz/{encoded}"


class WorldAcademyHandler(BaseHTTPRequestHandler):
    def log_message(self, format, *args):
        return

    def _cors_headers(self):
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "strict-origin-when-cross-origin")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Session-Token")

    def send_json(self, code: int, payload: dict):
        raw = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self._cors_headers()
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def read_json(self) -> dict:
        length = int(self.headers.get("Content-Length") or "0")
        if length > 256 * 1024:
            raise ValueError("Payload juda katta")
        raw = self.rfile.read(length) if length > 0 else b"{}"
        return json.loads(raw.decode("utf-8") or "{}")

    def get_auth_token(self) -> str:
        auth = self.headers.get("Authorization", "")
        if auth.lower().startswith("bearer "):
            return auth[7:].strip()
        return (self.headers.get("X-Session-Token") or "").strip()

    def require_admin(self):
        sess = get_session(self.get_auth_token())
        if not sess or sess.get("subject_type") != "admin":
            self.send_json(401, {"ok": False, "error": "Administrator login talab qilinadi"})
            return None
        return sess

    def do_OPTIONS(self):
        self.send_response(204)
        self._cors_headers()
        self.end_headers()

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path

        if path == "/api/health":
            with get_conn() as conn:
                admins_cnt = conn.execute("SELECT COUNT(*) FROM admins").fetchone()[0]
                places_cnt = conn.execute("SELECT COUNT(*) FROM paid_places").fetchone()[0]
                orders_cnt = conn.execute("SELECT COUNT(*) FROM orders").fetchone()[0]
            return self.send_json(200, {
                "ok": True,
                "provider": "World Teacher",
                "database": "sqlite",
                "configured": bool(AI_API_KEY),
                "botConfigured": bool(BOT_TOKEN),
                "paymeConfigured": bool(PAYME_MERCHANT_ID),
                "stats": {"admins": admins_cnt, "paidPlaces": places_cnt, "orders": orders_cnt}
            })

        if path == "/api/paid-places":
            with get_conn() as conn:
                rows = [dict(r) for r in conn.execute("SELECT * FROM paid_places WHERE is_active = 1 ORDER BY id ASC").fetchall()]
            return self.send_json(200, {"ok": True, "places": rows})

        if path == "/api/custom-countries":
            with get_conn() as conn:
                rows = [dict(r) for r in conn.execute("SELECT * FROM countries ORDER BY id ASC").fetchall()]
            return self.send_json(200, {"ok": True, "countries": rows})

        if path == "/api/admin/overview":
            if not self.require_admin():
                return
            with get_conn() as conn:
                return self.send_json(200, {
                    "ok": True,
                    "admins": [dict(r) for r in conn.execute("SELECT id, username, role, created_by, created_at FROM admins ORDER BY id ASC").fetchall()],
                    "users": [dict(r) for r in conn.execute("SELECT id, name, login, plan, created_at FROM users ORDER BY id DESC LIMIT 100").fetchall()],
                    "paidPlaces": [dict(r) for r in conn.execute("SELECT * FROM paid_places ORDER BY id ASC").fetchall()],
                    "promoCodes": [dict(r) for r in conn.execute("SELECT * FROM promo_codes ORDER BY id DESC").fetchall()],
                    "orders": [dict(r) for r in conn.execute("SELECT * FROM orders ORDER BY id DESC LIMIT 100").fetchall()],
                    "logs": [dict(r) for r in conn.execute("SELECT * FROM activity_logs ORDER BY id DESC LIMIT 100").fetchall()],
                    "countries": [dict(r) for r in conn.execute("SELECT * FROM countries ORDER BY id DESC").fetchall()],
                    "settings": {r["key"]: r["value"] for r in conn.execute("SELECT key, value FROM settings").fetchall()},
                    "paymeConfigured": bool(PAYME_MERCHANT_ID),
                    "botConfigured": bool(BOT_TOKEN)
                })

        if path == "/api/me":
            sess = get_session(self.get_auth_token())
            if not sess:
                return self.send_json(200, {"ok": True, "user": None})
            return self.send_json(200, {"ok": True, "user": {"id": sess["subject_id"], "name": sess["username"], "role": sess["role"], "type": sess["subject_type"]}})

        return self.serve_static(path)

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        try:
            body = self.read_json()
        except Exception:
            return self.send_json(400, {"ok": False, "error": "Noto'g'ri JSON so'rov"})

        if path == "/.netlify/functions/telegram-notify":
            res = send_telegram_message(str(body.get("eventType") or "event"), body.get("data") or {}, str(body.get("page") or ""))
            return self.send_json(200, res)

        if path == "/api/admin/login":
            login = str(body.get("login") or body.get("username") or "").strip()
            password = str(body.get("password") or "")
            with get_conn() as conn:
                row = conn.execute("SELECT * FROM admins WHERE lower(username) = lower(?)", (login,)).fetchone()
            if not row or not verify_password(password, row["password_hash"]):
                send_telegram_message("admin_login_failed", {"login": login}, "admin.html")
                return self.send_json(401, {"ok": False, "error": "Login yoki parol noto'g'ri"})
            token = create_session("admin", row["id"], row["username"], row["role"])
            send_telegram_message("admin_login", {"login": row["username"], "role": row["role"]}, "admin.html")
            return self.send_json(200, {
                "ok": True,
                "token": token,
                "admin": {"id": row["id"], "username": row["username"], "role": row["role"]}
            })

        if path == "/api/admin/logout":
            delete_session(self.get_auth_token())
            return self.send_json(200, {"ok": True})

        if path == "/api/admin/admins":
            sess = self.require_admin()
            if not sess:
                return
            username = str(body.get("username") or "").strip()
            password = str(body.get("password") or "")
            role = body.get("role") if body.get("role") in ("admin", "editor") else "admin"
            if len(username) < 3 or len(password) < 6:
                return self.send_json(400, {"ok": False, "error": "Login kamida 3, parol kamida 6 belgi bo'lsin"})
            try:
                with get_conn() as conn:
                    conn.execute(
                        "INSERT INTO admins (username, password_hash, role, created_by, created_at) VALUES (?, ?, ?, ?, ?)",
                        (username, hash_password(password), role, sess["username"], utc_now())
                    )
                    conn.commit()
            except Exception:
                return self.send_json(409, {"ok": False, "error": "Bu login bilan admin allaqachon mavjud"})
            send_telegram_message("admin_added", {"newAdmin": username, "role": role, "by": sess["username"]}, "admin.html")
            return self.send_json(200, {"ok": True})

        if path == "/api/admin/promo":
            if not self.require_admin():
                return
            code = str(body.get("code") or "").strip().upper()
            discount = max(0, min(100, int(body.get("discount_percent") or 0)))
            free_days = max(0, int(body.get("free_days") or 0))
            if len(code) < 3:
                return self.send_json(400, {"ok": False, "error": "Promo kod kamida 3 belgi bo'lsin"})
            try:
                with get_conn() as conn:
                    conn.execute(
                        "INSERT INTO promo_codes (code, discount_percent, free_days, active, created_at) VALUES (?, ?, ?, 1, ?)",
                        (code, discount, free_days, utc_now())
                    )
                    conn.commit()
            except Exception:
                return self.send_json(409, {"ok": False, "error": "Bunday promo kod mavjud"})
            send_telegram_message("promo_added", {"code": code, "discount": f"{discount}%"}, "admin.html")
            return self.send_json(200, {"ok": True})

        if path == "/api/admin/paid-places":
            if not self.require_admin():
                return
            title = str(body.get("title") or "").strip()
            country_name = str(body.get("country_name") or "").strip()
            category = str(body.get("category") or "Sayohat").strip()
            price = max(1000, int(body.get("price") or 10000))
            timer_minutes = max(1, int(body.get("timer_minutes") or 45))
            image_path = str(body.get("image_path") or "assets/hero-world.png").strip()
            summary = str(body.get("summary") or "").strip()
            highlights = str(body.get("highlights") or "").strip()
            if not title or not country_name:
                return self.send_json(400, {"ok": False, "error": "Joy nomi va davlat majburiy"})
            slug = re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-") + "-" + secrets.token_hex(2)
            with get_conn() as conn:
                conn.execute(
                    """INSERT INTO paid_places (slug, title, country_name, category, price, timer_minutes, image_path, summary, highlights, is_active, created_at)
                       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)""",
                    (slug, title, country_name, category, price, timer_minutes, image_path, summary, highlights, utc_now())
                )
                conn.commit()
            send_telegram_message("paid_place_added", {"title": title, "country": country_name, "price": f"{price} UZS"}, "admin.html")
            return self.send_json(200, {"ok": True})

        if path == "/api/admin/order-status":
            if not self.require_admin():
                return
            order_code = str(body.get("order_code") or "").strip()
            status = body.get("status") if body.get("status") in ("APPROVED", "REJECTED", "PENDING") else "PENDING"
            with get_conn() as conn:
                conn.execute("UPDATE orders SET status = ? WHERE order_code = ?", (status, order_code))
                ord_row = conn.execute("SELECT * FROM orders WHERE order_code = ?", (order_code,)).fetchone()
                conn.commit()
            if status == "APPROVED" and ord_row:
                grant_entitlement(ord_row["item_type"], ord_row["item_id"], ord_row["contact"], order_code, "admin_approved")
            send_telegram_message("order_status_updated", {"orderCode": order_code, "status": status}, "admin.html")
            return self.send_json(200, {"ok": True, "unlocked": status == "APPROVED"})

        if path == "/api/entitlements/check":
            item_type = str(body.get("itemType") or "").strip()
            item_id = str(body.get("itemId") or "").strip()
            order_code = str(body.get("orderCode") or "").strip().upper()
            contact = str(body.get("contact") or "").strip()
            unlocked = is_item_unlocked(item_type, item_id, order_code, contact)
            # Also allow checking by approved order_code alone
            if not unlocked and order_code:
                with get_conn() as conn:
                    row = conn.execute(
                        "SELECT item_type, item_id, item_name, status FROM orders WHERE upper(order_code) = ?",
                        (order_code,)
                    ).fetchone()
                if row and row["status"] == "APPROVED":
                    return self.send_json(200, {"ok": True, "unlocked": True, "itemType": row["item_type"], "itemId": row["item_id"], "itemName": row["item_name"]})
            return self.send_json(200, {"ok": True, "unlocked": unlocked})

        if path == "/api/payme":
            import base64
            import time as _time
            auth_hdr = self.headers.get("Authorization", "")
            expected_auth = "Basic " + base64.b64encode(f"Paycom:{PAYME_SECRET_KEY}".encode("utf-8")).decode("ascii")
            if not PAYME_SECRET_KEY or auth_hdr != expected_auth:
                return self.send_json(200, {"error": {"code": -32504, "message": {"uz": "Ruxsat yo'q", "ru": "Недостаточно привилегий", "en": "Insufficient privilege"}}})
            rpc_id = body.get("id")
            method = body.get("method")
            params = body.get("params") or {}
            account = params.get("account") or {}
            order_code = str(account.get("order_id") or "").strip()
            amount_tiyin = int(params.get("amount") or 0)
            now_ms = int(_time.time() * 1000)

            with get_conn() as conn:
                if method == "CheckPerformTransaction":
                    ord_row = conn.execute("SELECT * FROM orders WHERE order_code = ?", (order_code,)).fetchone()
                    if not ord_row:
                        return self.send_json(200, {"id": rpc_id, "error": {"code": -31050, "message": {"uz": "Buyurtma topilmadi", "ru": "Заказ не найден", "en": "Order not found"}}})
                    if int(ord_row["final_amount"]) * 100 != amount_tiyin:
                        return self.send_json(200, {"id": rpc_id, "error": {"code": -31001, "message": {"uz": "Summa noto'g'ri", "ru": "Неверная сумма", "en": "Incorrect amount"}}})
                    return self.send_json(200, {"id": rpc_id, "result": {"allow": True}})

                if method == "CreateTransaction":
                    tx_id = str(params.get("id") or "")
                    existing = conn.execute("SELECT * FROM payme_transactions WHERE payme_id = ?", (tx_id,)).fetchone()
                    if existing:
                        return self.send_json(200, {"id": rpc_id, "result": {"create_time": existing["create_time"], "transaction": tx_id, "state": existing["state"]}})
                    ord_row = conn.execute("SELECT * FROM orders WHERE order_code = ?", (order_code,)).fetchone()
                    if not ord_row:
                        return self.send_json(200, {"id": rpc_id, "error": {"code": -31050, "message": {"uz": "Buyurtma topilmadi", "ru": "Заказ не найден", "en": "Order not found"}}})
                    if int(ord_row["final_amount"]) * 100 != amount_tiyin:
                        return self.send_json(200, {"id": rpc_id, "error": {"code": -31001, "message": {"uz": "Summa noto'g'ri", "ru": "Неверная сумма", "en": "Incorrect amount"}}})
                    conn.execute(
                        "INSERT INTO payme_transactions (payme_id, order_code, amount_tiyin, state, create_time) VALUES (?, ?, ?, 1, ?)",
                        (tx_id, order_code, amount_tiyin, now_ms)
                    )
                    conn.commit()
                    return self.send_json(200, {"id": rpc_id, "result": {"create_time": now_ms, "transaction": tx_id, "state": 1}})

                if method == "PerformTransaction":
                    tx_id = str(params.get("id") or "")
                    tx = conn.execute("SELECT * FROM payme_transactions WHERE payme_id = ?", (tx_id,)).fetchone()
                    if not tx:
                        return self.send_json(200, {"id": rpc_id, "error": {"code": -31003, "message": {"uz": "Tranzaksiya topilmadi", "ru": "Транзакция не найдена", "en": "Transaction not found"}}})
                    if tx["state"] == 1:
                        conn.execute("UPDATE payme_transactions SET state = 2, perform_time = ? WHERE payme_id = ?", (now_ms, tx_id))
                        conn.execute("UPDATE orders SET status = 'APPROVED' WHERE order_code = ?", (tx["order_code"],))
                        ord_row = conn.execute("SELECT * FROM orders WHERE order_code = ?", (tx["order_code"],)).fetchone()
                        conn.commit()
                        if ord_row:
                            grant_entitlement(ord_row["item_type"], ord_row["item_id"], ord_row["contact"], ord_row["order_code"], "payme")
                            send_telegram_message("payment_paid", {"orderId": ord_row["order_code"], "item": ord_row["item_name"], "amount": f"{ord_row['final_amount']} UZS"}, "payme")
                        return self.send_json(200, {"id": rpc_id, "result": {"transaction": tx_id, "perform_time": now_ms, "state": 2}})
                    return self.send_json(200, {"id": rpc_id, "result": {"transaction": tx_id, "perform_time": tx["perform_time"], "state": tx["state"]}})

                if method == "CancelTransaction":
                    tx_id = str(params.get("id") or "")
                    reason = int(params.get("reason") or 0)
                    tx = conn.execute("SELECT * FROM payme_transactions WHERE payme_id = ?", (tx_id,)).fetchone()
                    if not tx:
                        return self.send_json(200, {"id": rpc_id, "error": {"code": -31003, "message": {"uz": "Tranzaksiya topilmadi", "ru": "Транзакция не найдена", "en": "Transaction not found"}}})
                    new_state = -1 if tx["state"] == 1 else -2
                    conn.execute("UPDATE payme_transactions SET state = ?, cancel_time = ?, reason = ? WHERE payme_id = ?", (new_state, now_ms, reason, tx_id))
                    conn.execute("UPDATE orders SET status = 'REJECTED' WHERE order_code = ?", (tx["order_code"],))
                    conn.commit()
                    return self.send_json(200, {"id": rpc_id, "result": {"transaction": tx_id, "cancel_time": now_ms, "state": new_state}})

                if method == "CheckTransaction":
                    tx_id = str(params.get("id") or "")
                    tx = conn.execute("SELECT * FROM payme_transactions WHERE payme_id = ?", (tx_id,)).fetchone()
                    if not tx:
                        return self.send_json(200, {"id": rpc_id, "error": {"code": -31003, "message": {"uz": "Tranzaksiya topilmadi", "ru": "Транзакция не найдена", "en": "Transaction not found"}}})
                    return self.send_json(200, {"id": rpc_id, "result": {"create_time": tx["create_time"], "perform_time": tx["perform_time"], "cancel_time": tx["cancel_time"], "transaction": tx_id, "state": tx["state"], "reason": tx["reason"] or None}})

            return self.send_json(200, {"id": rpc_id, "error": {"code": -32601, "message": {"uz": "Metod topilmadi", "ru": "Метод не найден", "en": "Method not found"}}})

        if path == "/api/register":
            name = str(body.get("name") or "Foydalanuvchi").strip()[:80]
            login = str(body.get("email") or body.get("login") or "").strip().lower()[:120]
            password = str(body.get("password") or "")
            if not login or len(password) < 6:
                return self.send_json(400, {"ok": False, "error": "Login va kamida 6 belgili parol kiriting"})
            try:
                with get_conn() as conn:
                    cur = conn.execute(
                        "INSERT INTO users (name, login, password_hash, plan, created_at) VALUES (?, ?, ?, 'free', ?)",
                        (name, login, hash_password(password), utc_now())
                    )
                    uid = cur.lastrowid
                    conn.commit()
            except Exception:
                return self.send_json(409, {"ok": False, "error": "Bu login bilan hisob mavjud"})
            token = create_session("user", uid, name, "user")
            send_telegram_message("auth_register", {"name": name, "login": login}, "login.html")
            return self.send_json(200, {"ok": True, "token": token, "user": {"id": uid, "name": name, "email": login, "role": "user"}})

        if path == "/api/login":
            login = str(body.get("email") or body.get("login") or "").strip().lower()
            password = str(body.get("password") or "")
            with get_conn() as conn:
                # Check admins first so single login page works for admins too!
                adm = conn.execute("SELECT * FROM admins WHERE lower(username) = lower(?)", (login,)).fetchone()
                if adm and verify_password(password, adm["password_hash"]):
                    token = create_session("admin", adm["id"], adm["username"], adm["role"])
                    send_telegram_message("admin_login", {"login": adm["username"], "via": "login"}, "login.html")
                    return self.send_json(200, {"ok": True, "token": token, "user": {"id": adm["id"], "name": adm["username"], "email": adm["username"], "role": adm["role"], "isAdmin": True}})
                usr = conn.execute("SELECT * FROM users WHERE lower(login) = lower(?)", (login,)).fetchone()
            if not usr or not verify_password(password, usr["password_hash"]):
                return self.send_json(401, {"ok": False, "error": "Login yoki parol noto'g'ri"})
            token = create_session("user", usr["id"], usr["name"], "user")
            send_telegram_message("auth_login", {"name": usr["name"], "login": usr["login"]}, "login.html")
            return self.send_json(200, {"ok": True, "token": token, "user": {"id": usr["id"], "name": usr["name"], "email": usr["login"], "role": "user"}})

        if path == "/api/promo/validate":
            code = str(body.get("code") or "").strip().upper()
            amount = max(0, int(body.get("amount") or 0))
            with get_conn() as conn:
                row = conn.execute("SELECT * FROM promo_codes WHERE upper(code) = ? AND active = 1", (code,)).fetchone()
            if not row:
                return self.send_json(404, {"ok": False, "error": "Promo kod topilmadi yoki faol emas"})
            discount = int(round(amount * (row["discount_percent"] / 100.0)))
            return self.send_json(200, {
                "ok": True,
                "code": row["code"],
                "discount_percent": row["discount_percent"],
                "free_days": row["free_days"],
                "discount_amount": discount,
                "final_amount": max(0, amount - discount)
            })

        if path == "/api/orders":
            item_name = str(body.get("itemName") or body.get("plan") or "World Academy").strip()[:120]
            item_type = str(body.get("itemType") or "plan").strip()[:32]
            item_id = str(body.get("itemId") or "").strip()[:32]
            method = str(body.get("method") or "payme").strip()[:32]
            contact = str(body.get("contact") or "").strip()[:120]
            promo_code = str(body.get("promo") or "").strip().upper()[:32]
            masked = mask_card(body.get("maskedCard") or body.get("card") or "")
            try:
                original_amount = max(0, int(body.get("amountNumber") or body.get("amount") or 0))
            except Exception:
                original_amount = 3000

            discount_amount = 0
            if promo_code:
                with get_conn() as conn:
                    prow = conn.execute("SELECT * FROM promo_codes WHERE upper(code) = ? AND active = 1", (promo_code,)).fetchone()
                    if prow:
                        discount_amount = int(round(original_amount * (prow["discount_percent"] / 100.0)))
                        conn.execute("UPDATE promo_codes SET usage_count = usage_count + 1 WHERE id = ?", (prow["id"],))
                        conn.commit()
                    else:
                        promo_code = ""
            final_amount = max(0, original_amount - discount_amount)
            order_code = f"WA-{secrets.token_hex(3).upper()}"
            with get_conn() as conn:
                conn.execute(
                    """INSERT INTO orders (order_code, item_type, item_id, item_name, original_amount, discount_amount, final_amount, promo_code, method, masked_card, contact, status, created_at)
                       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?)""",
                    (order_code, item_type, item_id, item_name, original_amount, discount_amount, final_amount, promo_code, method, masked, contact, utc_now())
                )
                conn.commit()
            payme_url = build_payme_url(final_amount, order_code, item_name) if method == "payme" and final_amount > 0 else None
            send_telegram_message("payment_request", {
                "orderId": order_code,
                "item": item_name,
                "amount": f"{final_amount} UZS",
                "promo": promo_code or "yo'q",
                "method": method,
                "maskedCard": masked or "yo'q",
                "contact": contact or "kiritilmagan"
            }, "payment.html")
            return self.send_json(200, {
                "ok": True,
                "orderId": order_code,
                "originalAmount": original_amount,
                "discountAmount": discount_amount,
                "finalAmount": final_amount,
                "paymeUrl": payme_url,
                "status": "PENDING"
            })

        if path == "/api/ai/chat":
            prompt = str(body.get("prompt") or "").strip()
            messages = body.get("messages")
            if not prompt and isinstance(messages, list) and messages:
                prompt = str(messages[-1].get("content") or "")
            if not prompt:
                return self.send_json(400, {"ok": False, "error": "Savol matni bo'sh"})
            return self.send_json(200, call_world_teacher(prompt, messages))

        return self.send_json(404, {"ok": False, "error": "API marshruti topilmadi"})

    def do_DELETE(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        sess = self.require_admin()
        if not sess:
            return
        m = re.match(r"^/api/admin/(admins|promo|paid-places)/(\d+)$", path)
        if not m:
            return self.send_json(404, {"ok": False, "error": "Marshrut topilmadi"})
        kind, obj_id = m.group(1), int(m.group(2))
        table = {"admins": "admins", "promo": "promo_codes", "paid-places": "paid_places"}[kind]
        with get_conn() as conn:
            if kind == "admins":
                target = conn.execute("SELECT username, role FROM admins WHERE id = ?", (obj_id,)).fetchone()
                if target and target["role"] == "superadmin":
                    return self.send_json(400, {"ok": False, "error": "Asosiy superadminni o'chirib bo'lmaydi"})
            conn.execute(f"DELETE FROM {table} WHERE id = ?", (obj_id,))
            conn.commit()
        send_telegram_message("admin_delete", {"table": table, "id": obj_id, "by": sess["username"]}, "admin.html")
        return self.send_json(200, {"ok": True})

    def serve_static(self, req_path: str):
        clean = urllib.parse.unquote(req_path.split("?")[0])
        rel = "index.html" if clean in ("", "/") else clean.lstrip("/\\")
        if any(seg.startswith(".") for seg in rel.replace("\\", "/").split("/")) or rel.startswith(("data/", "backend/")):
            self.send_response(403)
            self.end_headers()
            return
        full = os.path.normpath(os.path.join(ROOT_DIR, rel))
        if not full.startswith(ROOT_DIR) or not os.path.isfile(full):
            self.send_response(404)
            self.end_headers()
            return
        ctype, _ = mimetypes.guess_type(full)
        with open(full, "rb") as f:
            data = f.read()
        self.send_response(200)
        self._cors_headers()
        self.send_header("Content-Type", ctype or "application/octet-stream")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)


def main():
    init_db(DEFAULT_ADMIN_LOGIN, DEFAULT_ADMIN_PASSWORD)
    server = ThreadingHTTPServer(("127.0.0.1", PORT), WorldAcademyHandler)
    print(f"World Academy Python + SQLite server: http://localhost:{PORT}")
    print(f"Database: {DB_PATH}")
    print(f"Telegram bot configured: {'YES' if BOT_TOKEN else 'NO'}")
    server.serve_forever()


if __name__ == "__main__":
    main()
