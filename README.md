# WORLD ACADEMY

## Setup

1. Copy `.env.example` to `.env` and set the values required for the services you plan to run. Keep `.env` private.
2. Set `CORS_ORIGINS` to the exact comma-separated local and production origins you use.
3. Install dependencies with `npm install`.

## Website and API server

`server.js` serves the website, account APIs, and AI endpoints. Configure `GROQ_API_KEY` to enable AI features and set `ADMIN_EMAIL` and `ADMIN_PASSWORD` together to enable the administrator account.

```bash
npm start
```

## Telegram bot and order webhook

`bot.js` runs the Telegram bot and accepts website order requests at `POST /api/orders`. Configure `BOT_TOKEN`, `WEBAPP_URL`, `ADMIN_CHAT_ID`, and a unique `WEBHOOK_SECRET` of at least 32 characters. Generate one with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. Set `ADMIN_USER_ID` to restrict approve/reject buttons to your Telegram user account; group chats require this value.

```bash
npm run bot
```

The website server forwards checkout orders to the bot using `BOT_ORDER_WEBHOOK_URL` and `WEBHOOK_SECRET`. Keep the secret only in the server and bot environments; never expose it to browser code. The website server uses `PORT` (default `3000`); the bot uses `BOT_PORT` (default `3001`).

```bash
npm run bot
```

In PowerShell, use `$env:BOT_PORT=3001; npm run bot` to override the bot port.

Example order request:

```json
{
  "plan": "World Academy Pass",
  "amount": "3 000 UZS / oy",
  "method": "Payme",
  "contact": "Foydalanuvchi aloqa ma'lumoti",
  "promo": "WORLD30"
}
```
