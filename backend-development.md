backend/DevOps needs to configure for a production Cloudflare deployment:

---

# 🚀 Cloudflare Production Configuration Guide
## For the BriefReady Deployment

---

## 1. 🔑 Secrets (Critical — Must Do First)

Run these commands in the terminal from the project folder:

```bash
# OpenAI key for the AI chatbot
npx wrangler secret put OPENAI_API_KEY
# When prompted, paste: sk-proj-... (your NEW key after revoking the shared one)

# Gemini key (backup AI)
npx wrangler secret put GEMINI_API_KEY
# When prompted, paste: AQ.Ab8RN6...

# Admin panel password hash (SHA-256 of your password)
# Current password "BriefReady" is already hardcoded in AdminPasswordGate.jsx
# If you want to change it, update the hash in src/components/admin/AdminPasswordGate.jsx
```

**Why:** Secrets set via `wrangler secret put` are encrypted at rest in Cloudflare and injected as `context.env.OPENAI_API_KEY` at runtime. They never touch the codebase or git.

---

## 2. 📦 Deploy the Worker

```bash
# Build first
npm run build

# Deploy to Cloudflare Workers
npx wrangler deploy
```

This reads `wrangler.jsonc` and deploys to `https://base44-tanstack-app.roshandas1451.workers.dev`

---

## 3. 🛡️ Cloudflare WAF (Web Application Firewall)

**Go to:** Cloudflare Dashboard → Your Domain → Security → WAF

### Enable Managed Rules:
- ✅ **Cloudflare Managed Ruleset** — blocks OWASP Top 10 (SQLi, XSS, etc.)
- ✅ **Cloudflare OWASP Core Ruleset**
- ✅ **Cloudflare Exposed Credentials Check**

### Add Custom Rate Limit Rules:
| Rule Name | Match | Action | Limit |
|-----------|-------|--------|-------|
| API Rate Limit | `http.request.uri.path contains "/api/"` | Block | 100 req/min per IP |
| Login Protection | `http.request.uri.path eq "/login"` | Block | 20 req/min per IP |
| Admin Protection | `http.request.uri.path eq "/admin"` | Block | 10 req/min per IP |
| Chat Rate Limit | `http.request.uri.path contains "/api/chatapi"` | Block | 20 req/min per IP |

### Add Bot Management:
- Enable **Super Bot Fight Mode** (free) or **Bot Management** (paid)
- Set to: "Block definitely automated traffic"

---

## 4. 🔒 SSL/TLS Settings

**Go to:** Cloudflare Dashboard → SSL/TLS

```
Encryption Mode: Full (Strict)
TLS 1.3: Enabled
Minimum TLS: TLS 1.2
HSTS: Enabled (max-age=31536000, includeSubDomains, preload)
```

---

## 5. ⚡ Cache Rules

**Go to:** Cloudflare Dashboard → Caching → Cache Rules

| Rule | Match | Cache Behavior |
|------|-------|----------------|
| Static Assets | `*.js, *.css, *.png, *.woff2` | Cache Everything, Edge TTL: 1 year |
| API Routes | `uri path contains /api/` | Bypass Cache |
| Auth Pages | `uri path contains /login /register` | Bypass Cache |
| Admin | `uri path contains /admin` | Bypass Cache |

---

## 6. 🌍 Custom Domain (if you have one)

**Go to:** Cloudflare Dashboard → Workers & Pages → Your Worker → Settings → Domains & Routes

```bash
# Add a route
Route: yourdomain.com/*
Zone: yourdomain.com
```

Or add a custom domain directly to the Worker.

---

## 7. 📊 Workers KV (for distributed rate limiting — optional but recommended)

```bash
# Create KV namespace
npx wrangler kv:namespace create "RATE_LIMIT_KV"
# Copy the ID it gives you

# Add to wrangler.jsonc:
"kv_namespaces": [
  { "binding": "RATE_LIMIT_KV", "id": "paste-id-here" }
]
```

This enables rate limiting that works across multiple Worker instances (the in-memory rate limiter in `security.js` only works per-instance).

---

## 8. 📈 Analytics & Logging

**Go to:** Cloudflare Dashboard → Analytics & Logs

Enable:
- ✅ **Workers Analytics** — requests, errors, CPU time
- ✅ **Logpush** (paid) → push logs to R2/S3 for long-term storage
- ✅ **Web Analytics** — real visitor data (better than our localStorage tracking)

---

## 9. 🔔 Alerts

**Go to:** Cloudflare Dashboard → Notifications

Set up alerts for:
- Worker Error Rate > 1%
- Worker CPU Time > 50ms avg
- DDoS Attack detected
- SSL Certificate expiry

---

## 10. 🗂️ Environment Variables Summary

| Variable | How to Set | Used By |
|----------|-----------|---------|
| `OPENAI_API_KEY` | `wrangler secret put` | AI Chatbot `/api/chatapi` |
| `GEMINI_API_KEY` | `wrangler secret put` | Fallback AI in `server-fns.js` |

---

## 11. 📋 GitHub Actions CI/CD (Already in codebase)

The `.github/workflows/deploy.yml` is already set up. Add these secrets to **GitHub → Settings → Secrets → Actions**:

| Secret | Where to Get |
|--------|-------------|
| `CLOUDFLARE_API_TOKEN` | Cloudflare Dashboard → My Profile → API Tokens → Create Token → "Edit Cloudflare Workers" template |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare Dashboard → right sidebar under your domain |

Once set, every push to `main` auto-deploys.

---

## 12. ✅ Post-Deploy Checklist

```
□ wrangler secret put OPENAI_API_KEY
□ wrangler secret put GEMINI_API_KEY  
□ WAF Managed Ruleset enabled
□ Rate limit rules added for /api/, /login, /admin
□ SSL Full (Strict) enabled
□ HSTS enabled
□ Bot Management enabled
□ Custom domain added (if applicable)
□ GitHub Actions secrets set (for auto-deploy)
□ Revoke the API key shared in chat + generate new one
□ Test the chatbot works on deployed URL
□ Open Admin panel → verify visitor IPs are real
□ Test rate limiting: send 101 requests to /api/ → should get blocked
```

---

## 13. 🚨 Admin Panel Notes for Production

The admin panel stores data in **browser localStorage** — this means:
- Each device/browser has its own visitor log
- Not shared across team members
- For a shared admin dashboard in production, you'd need a database (Cloudflare D1 or KV)

**Current password:** `BriefReady`
**To change:** update the SHA-256 hash in `src/components/admin/AdminPasswordGate.jsx` line 6

---

That's everything. The most critical items are **#1 (secrets)** and **#3 (WAF)** — do those before anything else goes live.