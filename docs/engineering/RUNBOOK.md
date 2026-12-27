# Runbook

What to do when something breaks. Minimal on purpose: extend it after each real incident. Settings and fixes for known symptoms are in [`DEPLOYMENT.md`](DEPLOYMENT.md#troubleshooting). Pre-pilot: one owner, no on-call.

## First five minutes

1. `GET /healthz` on the API. Up means the process runs. Down means check Render (service logs, last deploy).
2. Sentry (`vahoha-api`, `vahoha-web`, EU): what is new since the last deploy?
3. Did a deploy just go out? Vercel deploys `master` (frontend); Render auto-deploys the connected branch (API). If yes, roll back first, investigate after.
4. Stop the damage: `MAINTENANCE_MODE=true` on Render makes every route answer 503 while `/healthz` stays up.

## By symptom

| Symptom | Likely cause | Do |
| --- | --- | --- |
| Whole site errors, API 5xx | Bad deploy, or the process fails its boot config check | Render logs. Fix the env var named at boot, or roll back |
| API slow after idle, chat sockets drop | Free Render plan sleeps | Wait a minute. Move to a paid instance before the pilot |
| Mentor errors or 404 | Groq model retired, or key invalid | Check the Groq models list, update `MODEL` in `modules/mentor/services/turn/streamService.js` |
| Mentor or grading 413 or 429 | Groq tier per-minute limit | Wait, or raise the tier. See [`BILLING.md`](BILLING.md#ai-cost-and-the-groq-tier) |
| Voice exam fails | Groq Whisper shares the same key and quota | Same as above |
| Rate limits behave oddly, queue jobs stall | Redis down (limiter falls back to memory) | Check `REDIS_URL` and the Redis service. Notifications resume when it returns |
| Code runner refuses to run | `isolated-vm` fails closed in production | Never weaken it. Check the Node version and the `--no-node-snapshot` start flag |
| Login or signup fails | OAuth callback URLs, JWT secret, or Resend | Check env vars and provider dashboards |
| Emails not arriving | Resend domain or key | Resend dashboard. Password reset is blocked until this works |
| Payments or plan state wrong | Polar webhook disabled after retries | Re-enable the endpoint. `BILLING_ENFORCED` stays `false` until the owner decides |
| Learner stuck, layer won't unlock | Exam attempt not stored | Look in `userProgress` for that user. Never edit progress by hand without noting why |

## Rollback

- **Frontend (Vercel):** promote the previous deployment in the dashboard.
- **API (Render):** redeploy the previous commit from the dashboard.
- **Roadmap data:** the frontend and backend must agree. After any layer change run `npm run seed:roadmap`, but ask first, because it writes to Atlas.

## Never do in an incident

- Seed, delete or migrate on production without saying so first.
- Print secrets in chat or commit `.env*` files.
- Turn on billing enforcement to "fix" a limit.

## After it is over

Add one line to the table above (symptom, cause, fix). If it was a gap in monitoring, add it to the Sentry and Better Stack plan.

## Still missing

Better Stack uptime checks, Atlas alerts, backup and restore steps, and production env vars in Sentry. Add them here when they exist.
