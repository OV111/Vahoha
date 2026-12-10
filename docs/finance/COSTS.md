# Costs

Estimates come from [`business-model.md`](../founder/business-model.md). Replace each with the real invoice amount, and date it.

| Service | Used for | Plan today | Planned before pilot | Actual / month | Checked |
| --- | --- | --- | --- | --- | --- |
| Render | API, WebSocket, worker | Free (sleeps when idle) | Paid instance, about $7+ | TODO | |
| Vercel | Frontend | TODO | TODO | TODO | |
| MongoDB Atlas | Database | Free tier | Free covers the pilot | TODO | |
| Redis | Queues, rate limits | TODO | about $15–30 | TODO | |
| Groq | Mentor, grading, voice exam | Free tier (causes 413s on capstone review) | Paid tier | TODO | |
| Resend | Email | TODO | Needs a verified domain | TODO | |
| Cloudinary | Media | TODO | TODO | TODO | |
| Sentry | Errors | TODO | TODO | TODO | |
| PostHog | Analytics | TODO | TODO | TODO | |
| Polar | Payments | none | fee per sale, TODO: confirm | n/a | |
| Domain, misc | | | about $20 | TODO | |

**Estimated fixed total before users: about $100–160 a month.** Update after the first real invoices.

## Rules
- Add a row for every new paid service the same day it is added.
- A new env var for a paid key (`backend/config/env.js`) should have a row here.
