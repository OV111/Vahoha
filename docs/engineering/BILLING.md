# Billing (Polar): Setup & Operations

> **Updated:** 2026-10-21
> **Provider:** [Polar](https://polar.sh) as **Merchant of Record** (it is the legal seller and handles VAT and sales tax). Payouts go through Stripe Connect Express to an Armenian bank account in local currency. Confirm your account type is accepted during Polar's payout onboarding.

## Where billing stands today

| Question | Answer |
|---|---|
| Is anyone charged? | **No.** `BILLING_ENFORCED=false` in `render.yaml`, so every check passes. The pilot runs fully free |
| What is built? | Polar checkout, signed webhook, subscription state, pricing page, billing page, customer portal link |
| Tested against real Polar? | The automated tests use a fake Polar. A real sandbox checkout is unconfirmed. ** Re-run the sandbox test below before relying on it** |
| What is the price model? | **Flat $15/month per person.** Not metered, not pay-per-token |
| Is a user ever billed for tokens? | **No.** There is no usage-based billing. The AI cost (Groq tokens) is ours. It is controlled by count caps, not by charging users |
| Which routes check the plan? | Two so far (see [Who is limited by what](#who-is-limited-by-what)) |

## Who is limited by what

Three different mechanisms exist. Only the first one is about billing.

| Mechanism | What it does | Depends on plan? | Where |
|---|---|---|---|
| **Plan gate** (`canAccess`) | Decides Free vs Pro for a feature | Yes, but **inert**: returns `true` for everyone until `BILLING_ENFORCED=true` | Certificates (`capstone/services/certificateService.js`), mastery detail view (`mastery/controllers/mastery.controller.js`) |
| **Plan-aware quota** | Daily graded Arena submissions: **30 Free, 300 Pro** | Yes, and **active now**: `getUserPlan` returns `free` for everyone without a subscription, so everyone gets 30 today | `coding-challenges/services/submissionQuotaService.js` |
| **Flat cost caps** | Abuse and cost protection, the same for every plan | No | Mentor: 30 messages a day (`DAILY_MESSAGE_CAP`), 20-turn window. LLM routes: 10 a minute per user. Teach-back: 40 a day. Capstone: 3 attempts (`MAX_ATTEMPTS`). Attachments: 3 files, 16k characters total |

What the pricing page promises but the code does not do yet:

- **"Higher daily mentor limit" for Pro:** plan-aware since 2026-11-16 (30 Free / 300 Pro), but only once `BILLING_ENFORCED=true`; until then everyone gets 30.
- **"First 2 roadmap layers" for Free and "More test attempts" for Pro:** not enforced anywhere.
- Features marked "Soon" on the page are not built, and the page labels them so. The voice exam itself is built (2026-11-17).

## When would a user be billed for usage? (not built)

Today the answer is never. If the Groq bill grows, the options in order of effort:

1. **Tighten the count caps** (cheapest, already built): lower the mentor or teach-back daily limits.
2. **Make caps plan-aware:** read `getUserPlan` in `sessionService.checkDailyLimit` and the teach-back limiter, so Pro gets a higher cap. This is the gap in the list above.
3. **Meter tokens:** Groq returns `usage` on every call and the capstone code already stores it (`generationUsage`, `gradingUsage`, review `usage`). A monthly token allowance per plan would need a per-user usage collection that the mentor and teach-back write to. **None of that exists.**
4. **Pay-as-you-go top-ups** through Polar's usage-based meters. Only worth it if Pro users hit caps often. Not planned.

Decide with data: price one review and one mentor day from stored `usage`, then compare with $15 (next section).

## How it works

```
Browser ──POST /api/billing/checkout──▶ Backend ──checkouts.create──▶ Polar
   ◀──────────── { url } ───────────────────┘
   └─ redirect to Polar's hosted checkout (card entry never touches our site)
Polar ──POST /api/billing/webhook (signed)──▶ Backend ──▶ subscriptions collection
Browser ──GET /api/billing/subscription──▶ plan, status, renewal date
```

- **Identity link:** the user's own id is sent to Polar as `external_customer_id`. Webhooks echo it back, so there is no mapping table.
- **Source of truth:** the signed webhook. Any `subscription.*` event carries the full subscription, so a single handler stores whatever Polar says is true now. Replays and out-of-order delivery are safe (a stale-event guard on `modified_at`).
- **Repair path:** `POST /api/billing/sync` pulls the user's subscriptions from Polar. The billing page calls it after returning from checkout, because the redirect can beat the webhook.
- **Fails closed:** with no `POLAR_WEBHOOK_SECRET` every webhook is rejected (503). Unsigned or tampered requests get 403.
- **Not enforced yet:** `featureGateService.canAccess()` is used by certificates and the mastery detail view, and returns `true` for everyone until `BILLING_ENFORCED=true`. Turning payments on restricts only those two until more gates are added.

## Environment variables (`backend/.env`)

| Variable | Required | Notes |
|---|---|---|
| `POLAR_ACCESS_TOKEN` | yes | Organization Access Token. **Sandbox and production tokens are different.** Never expose to the browser. |
| `POLAR_PRO_PRODUCT_ID` | yes | UUID of the Pro product (sandbox and production have different ids). |
| `POLAR_WEBHOOK_SECRET` | yes | Signing secret of the webhook endpoint (`whsec_…`). |
| `POLAR_ENVIRONMENT` | no | `sandbox` (default) or `production`. Only the exact string `production` goes live. |
| `FRONTEND_URL` | yes | Already set; used for the checkout success/return URLs. |
| `BILLING_ENFORCED` | no | Leave unset during the pilot. `true` makes `canAccess()` actually restrict. |

## First-time setup (sandbox)

1. Create a sandbox account at <https://sandbox.polar.sh> and an organization. Sandbox is fully isolated from production and uses Stripe test cards.
2. **Products → New product:** "Pro", recurring, monthly, price **$15** (still an open pricing decision — see `docs/founder/business-model.md`). Copy the product id.
3. **Settings → Developers → New Access Token** with at least the scopes `checkouts:write`, `customer_sessions:write`, `subscriptions:read`. Copy it once (it is shown once).
4. **Webhooks:** Polar must be able to reach your server, so `localhost` will not work. Run a tunnel (`ngrok http 3000`, or `cloudflared tunnel --url http://localhost:3000`) and add an endpoint:
   - URL: `https://<tunnel-host>/api/billing/webhook`
   - Format: raw
   - Events: all `subscription.*` events (the handler ignores everything else)
   - Copy the signing secret.
5. Put the four values in `backend/.env`, restart the backend.
6. Test: open `/pricing` while logged in → **Upgrade to Pro** → pay with `4242 4242 4242 4242`, any future date, any CVC → you return to `/billing?checkout=success` and the plan reads **Pro**.
7. Test cancellation from **Manage billing** (Polar's customer portal) and watch the date change to "Cancels on …".

## Going to production

Repeat steps 1–5 in the **production** Polar dashboard (new token, new product, new webhook secret, webhook URL = your deployed backend), then set `POLAR_ENVIRONMENT=production`. Do not reuse sandbox values. Payout onboarding (Finance → Account) must be finished before real money can be paid out.

## Operating notes

- **Statuses:** `active`, `trialing` and `past_due` grant Pro. `past_due` is a deliberate grace period while Polar retries the card; Polar's own dunning moves it to `canceled`/`unpaid`, which removes access. `paused`, `canceled`, `unpaid` do not.
- **Cancel at period end:** the subscription stays `active` with `cancel_at_period_end=true` until the paid period ends, so the user keeps Pro until then (the UI shows "Cancels on …").
- **Missed webhook safety net:** access is also denied when the paid period ended more than 3 days ago, even if no event ever said so. A user can self-heal by opening `/billing`, which can call `/sync`.
- **Polar retries** failed deliveries up to 10 times, then disables the endpoint after 10 consecutive failures. We return 202 for anything we deliberately ignore, 403/400 for requests no retry can fix, and 500 only for our own failures.
- **Rate limits:** checkout, portal and sync are limited to 10 requests per minute per user.
- **API version:** pinned to `@polar-sh/sdk/2026-10`. Polar's API is date-versioned; changing it is a deliberate edit in `polarClient.js`, `webhookService.js` and `billing.controller.js`.
- **Enforcement later:** to gate a feature, call `canAccess(db, userId, "pro")` from the route/service (exported from `backend/modules/billing`). Gates can be added one at a time; they are all inert until `BILLING_ENFORCED=true`.

## AI cost and the Groq tier

The capstone review, the defense questions, the mentor and teach-back all call Groq, so Pro revenue has to cover the Groq bill. Billing and the model tier are one decision. The cost is ours today: no user is billed per token.

- **Free tier is for testing only.** `gpt-oss-120b` allows about 8k tokens per minute. A request is refused outright (HTTP 413) when its input plus the requested `max_tokens` is over that, and waiting does not help.
- **What a review needs.** The default budget is 80,000 characters of code (about 23k tokens) plus roughly 1.4k to 2.3k tokens of prompt (measured over all seeded briefs) and up to 8k tokens of output. A small, tidy project such as a notes API is already about 31k characters (9k tokens), so real capstones do not fit the free tier.
- **Local setting.** `GROQ_TPM_LIMIT=8000` in `backend/.env` sizes every request to fit: the code budget shrinks to what the limit leaves, `max_tokens` becomes whatever is left after the input, and reasoning drops to `low`. On the free tier a review sees roughly 10k characters of code, so scores are noisier. Remove the variable on a paid tier and nothing is clamped.
- **Code:** `backend/modules/capstone/lib/tokenBudget.js` (pure, unit-tested), applied in `reviewModel.js` and `repoFiles.js`. The SDK already retries 429s itself.
- **Before real users:** move the Groq key to a paid tier and set the real limit (or leave it unset). Price one review from the `usage` stored on each review document, then check that the $15 Pro price covers a learner's reviews and defense attempts. Pricing is still the open decision in `docs/founder/business-model.md`.

## XP and money (not built)

- **Never sell XP.** Pay-to-win, and it destroys trust in every other signal.
- **Never turn XP into money.** A Pro discount or cash value makes XP a liability in the accounts and invites farming bots.
- **Later, small:** spend XP on extra mentor messages above the daily cap. It turns free XP into real AI cost, so keep amounts small, and it is only safe because XP comes from real solving.
- **Referrals pay in Pro credit, not XP.** A free month is worth something to a newcomer; XP is not.

## What is NOT built

- Teams plan checkout (Teams is "Contact sales"). Seat-based pricing needs its own product and flow.
- Regional / discounted pricing.
- Usage-based or per-token billing (see above).
- Plan-aware mentor and teach-back limits.
- Most plan gates: only certificates and the mastery detail view check the plan, and both are inert until `BILLING_ENFORCED=true`.
- Email receipts and invoices — Polar sends and hosts them.
