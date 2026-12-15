# Cey-Bot — AI-Powered WhatsApp Sales Agent & CRM Frontend (CeyRaa)

Standalone **Next.js 15** frontend dashboard for CeyRaa's AI WhatsApp Sales Agent, Ad-to-Product Mapping, Lead CRM, Automated Follow-ups, Order Management, and Analytics — built for **Vercel** deployment.

All backend APIs, WhatsApp webhooks, AI orchestration, and MongoDB collections live in the unified **`CeyRaa-backend`** repo under **`/api/bot`**, sharing your exact same **`ceyraa` MongoDB database** (zero separate database, zero Redis/Docker required).

---

## Architecture (100% Vercel-Friendly)

| Repo | Role | Deployment |
| --- | --- | --- |
| **`CeyRaa-backend`** | Unified API (`/api/admin` + `/api/bot`), Meta WhatsApp Webhook, AI Sales Agent, Vercel Cron Follow-ups, shared MongoDB (`ceyraa`) | Vercel (`@vercel/node`) |
| **`cey-bot`** (this repo) | Next.js 15 Sales & CRM Dashboard + 3-pane WhatsApp Inbox + Ad-to-Product Mapping Studio + AI Playground | Vercel (`nextjs`) |

### Shared MongoDB Collections (`ceyraa`)
- **Existing CeyRaa collections (read/written directly, never duplicated)**: `designs`, `dress_categories`, `collections`, `customer_orders`
- **New Bot collections (auto-indexed & auto-seeded on first request)**:
  - `bot_users`, `bot_customers`, `bot_ad_mappings`, `bot_leads`, `bot_lead_notes`, `bot_conversations`, `bot_messages`, `bot_webhook_events`, `bot_followup_rules`, `bot_followup_jobs`, `bot_orders`, `bot_ai_logs`, `bot_ai_settings`, `bot_kb_entries`, `bot_wa_templates`, `bot_audit_logs`

---

## Local Development

```bash
# 1. Start unified CeyRaa-backend (port 3001)
cd ../CeyRaa-backend
npm install
npm run dev

# 2. Start cey-bot frontend (port 3000)
cd ../cey-bot
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:3000` and sign in with the auto-seeded account:
- **Admin**: `info.ceyraa@gmail.com` / `Admin@123`
- **Agent**: `sales@ceyraa.lk` / `Agent@123`

---

## Vercel Deployment Checklist

### 1. Deploy `CeyRaa-backend` to Vercel
Set these environment variables in your `CeyRaa-backend` Vercel project (alongside your existing `MONGODB_URI`, `DATABASE_NAME`, and `CLOUDINARY_*`):
- `BOT_JWT_SECRET` — strong random string
- `BOT_ENCRYPTION_KEY` — 64-char hex string (for encrypting AI API keys saved via Settings)
- `CRON_SECRET` — secret token for `/api/bot/followups/process-due`
- `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_BUSINESS_ACCOUNT_ID`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET`
- `AI_PROVIDER` (`GEMINI` | `OPENAI` | `ANTHROPIC` | `MOCK`), `AI_MODEL`, and your provider API key (`GEMINI_API_KEY` / `OPENAI_API_KEY` / `ANTHROPIC_API_KEY`)

### 2. Deploy `cey-bot` to Vercel
Import the `cey-bot` repo in Vercel and set **one** environment variable:
- `NEXT_PUBLIC_API_URL=https://<your-ceyraa-backend>.vercel.app`

### 3. Configure Meta WhatsApp Webhook
- **Callback URL**: `https://<your-ceyraa-backend>.vercel.app/api/bot/whatsapp/webhook`
- **Verify Token**: matches `WHATSAPP_VERIFY_TOKEN`
- Subscribe to the `messages` field.

### 4. Automated Follow-ups (Vercel Cron)
`CeyRaa-backend/vercel.json` already configures Vercel Cron to call `GET /api/bot/followups/process-due` (Hobby-safe daily schedule; on Vercel Pro you can change `"schedule"` to `"*/5 * * * *"` or trigger it every 5 minutes using an external scheduler with `Authorization: Bearer <CRON_SECRET>`).
