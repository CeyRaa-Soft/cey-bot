# Cey-Bot API Reference (Hosted on `CeyRaa-backend`)

Base URL: `http://localhost:3001` (or your Vercel `CeyRaa-backend` URL)

All `/api/bot/*` endpoints (except `/api/bot/auth/login`, `/api/bot/whatsapp/webhook`, and `/api/bot/followups/process-due`) require `Authorization: Bearer <jwt>`.

| Group | Method & Path | Description |
| --- | --- | --- |
| **Auth** | `POST /api/bot/auth/login` | Sign in & get JWT |
| **Auth** | `GET /api/bot/auth/me` | Current user profile |
| **Team** | `GET / POST /api/bot/auth/users` | List or create team members (ADMIN) |
| **Products (Live CeyRaa)** | `GET /api/bot/products/health` | Check direct MongoDB CeyRaa inventory health |
| **Products** | `GET /api/bot/products/designs` | Search/list live CeyRaa designs (`?q=&categoryId=&color=&size=&inStockOnly=true`) |
| **Products** | `GET /api/bot/products/designs/:idOrCode/stock` | Live stock check + in-stock alternatives |
| **Ad-to-Product Map** | `GET / POST /api/bot/ad-mappings` | List or create Meta Ad → CeyRaa Design mappings |
| **Ad-to-Product Map** | `GET / PUT / DELETE /api/bot/ad-mappings/:id` | Inspect, edit, or delete a mapping |
| **Ad-to-Product Map** | `POST /api/bot/ad-mappings/test-resolve` | Test resolving a Meta Ad ID or headline |
| **WhatsApp** | `GET / POST /api/bot/whatsapp/webhook` | Meta webhook verification & serverless-safe event handler |
| **WhatsApp** | `GET /api/bot/whatsapp/status` | Meta Cloud API configuration status |
| **WhatsApp** | `POST /api/bot/whatsapp/simulate-inbound` | End-to-end simulation of a CTWA ad click or message |
| **AI Agent** | `POST /api/bot/ai/playground/simulate` | Simulate a grounded AI conversation turn |
| **AI Agent** | `POST /api/bot/ai/conversations/:id/suggest` | Generate AI reply suggestion for Inbox |
| **AI Agent** | `GET /api/bot/ai/logs` | AI execution audit logs |
| **Inbox** | `GET /api/bot/conversations` | List conversations (`?search=&handlerMode=AI\|HUMAN&unreadOnly=true`) |
| **Inbox** | `GET /api/bot/conversations/:id` | Full conversation with messages, lead, ad mapping, notes, orders |
| **Inbox** | `POST /api/bot/conversations/:id/messages` | Send manual TEXT / IMAGE / VIDEO / DOCUMENT / TEMPLATE reply |
| **Inbox** | `PATCH /api/bot/conversations/:id/ai-toggle` | Pause AI (human takeover) or resume AI |
| **Leads** | `GET /api/bot/leads` | Filterable lead CRM list |
| **Leads** | `PATCH /api/bot/leads/:id` | Update lead status, priority, assignee, lost reason |
| **Leads** | `POST /api/bot/leads/:id/notes` | Add internal lead note |
| **Follow-ups** | `GET /api/bot/followups/process-due` | Vercel Cron endpoint (`Authorization: Bearer <CRON_SECRET>`) |
| **Follow-ups** | `GET /api/bot/followups` | List upcoming/overdue/history jobs + rules + stats |
| **Follow-ups** | `POST /api/bot/followups/:id/(trigger-now\|pause\|cancel)` | Manually control a follow-up job |
| **Follow-ups** | `POST / PUT / DELETE /api/bot/followups/rules` | Manage follow-up automation rules |
| **Orders** | `GET / POST /api/bot/orders` | List or create bot orders (commits directly to `customer_orders`) |
| **Orders** | `POST /api/bot/orders/:id/sync` | Confirm a pending order into CeyRaa `customer_orders` & deduct stock |
| **Analytics** | `GET /api/bot/analytics/overview` | Overview KPIs, daily trend, status funnel |
| **Analytics** | `GET /api/bot/analytics/insights` | Ad/campaign ROI, product demand, sizes/colors, AI vs human |
| **Analytics** | `GET /api/bot/analytics/export/leads.csv` | Export filtered leads to CSV |
| **Settings** | `GET / PUT /api/bot/settings/ai` | AI provider, encrypted API key, prompt, escalation, delivery/return policies |
| **Settings** | `GET / POST / DELETE /api/bot/settings/knowledge-base` | Store FAQs & policies |
| **Settings** | `GET / POST / DELETE /api/bot/settings/templates` | Approved Meta WhatsApp templates |
| **Settings** | `GET /api/bot/settings/audit-logs` | Audit log viewer |
