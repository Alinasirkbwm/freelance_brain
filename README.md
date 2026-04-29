# FreelanceBrain

AI-powered second brain for freelancers.

## Install in 5 steps

**Step 1: Clone the repo**
```bash
git clone https://github.com/yourusername/freelance-brain.git
cd freelance-brain
```

**Step 2: Install dependencies**
```bash
pnpm install
```

**Step 3: Set up environment variables**
```bash
cp .env.example .env.local
```
Then open `.env.local` and fill in all keys (see WHERE TO GET KEYS below).

**Step 4: Push the database schema**
```bash
npx supabase db push
```

**Step 5: Run the dev server**
```bash
pnpm dev
```
Open http://localhost:3000

---

## WHERE TO GET YOUR KEYS

| Key | Where to get it |
|-----|----------------|
| `NEXT_PUBLIC_SUPABASE_URL` | supabase.com → your project → Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | supabase.com → your project → Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | supabase.com → your project → Settings → API |
| `ANTHROPIC_API_KEY` | console.anthropic.com → API Keys |
| `OPENAI_API_KEY` | platform.openai.com → API Keys (used for embeddings) |
| `STRIPE_SECRET_KEY` | dashboard.stripe.com → Developers → API keys |
| `STRIPE_PUBLISHABLE_KEY` | dashboard.stripe.com → Developers → API keys |
| `STRIPE_PRICE_ID` | dashboard.stripe.com → Products → create $19/mo product → copy Price ID |
| `STRIPE_WEBHOOK_SECRET` | dashboard.stripe.com → Webhooks → add endpoint → copy secret |
| `RESEND_API_KEY` | resend.com → API Keys |
| `CRON_SECRET` | any random string, e.g. `openssl rand -hex 32` |

---

## Deploy to Vercel

```bash
npx vercel --prod
```
Add all environment variables in Vercel dashboard → Settings → Environment Variables.
