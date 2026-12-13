# Fog: what you know, what you don't, what you're losing

Status 2026-12-13: `/fog` UI built; `GET /api/fog` in progress. Why it exists: `Problem.md` in the repo root.

## The idea

ChatGPT answers what you ask. It can't show you what you never thought to ask, or what you're losing because AI does it for you. **Fog** is the part of your skills that nobody has proof about, including you. Only proof clears it.

The map measures **concepts, not syntax**. AI made code cheap, so understanding is what's scarce.

## States

| State | Meaning | Comes from |
|---|---|---|
| `lit` | Proven recently, without AI | A `solid` mastery row, or a passed layer exam, newer than `FADE_AFTER_DAYS` |
| `weak` | Evidence says shaky | A `shaky` or `developing` mastery row |
| `fading` | Proven before, no recent solo proof | Proof older than `FADE_AFTER_DAYS` (45, in `shared/fog.js`) |
| `fog` | No evidence | No mastery row and no passed exam, or an `untested` row |

- **Fogged %** = (fog + fading) / all topics of the goal.
- **Decay is computed when the map loads.** There's no background job.

## Shape

- **Goal** = the learner's active track.
- **Regions** = the track's layers.
- **Blocks** = each layer's `topics`, keyed with `toTopicSlug`. That's the same key exam `missedTopics` and `learnerMastery` use.
- **The server derives every state** (`backend/modules/fog`). The page only lays it out.
- **The fog module owns no score.** It reads `learnerMastery`, `examHistory` and `userProgress`.

## Routes

| Route | What |
|---|---|
| `/fog` | The map (signed in) |
| `/fog/check` | Free 5-minute no-AI check, the way in (later) |
| `/fog/r/:publicId` | Shareable result card (later) |
| `GET /api/fog` | Regions, states, evidence, summary, this week |

## Rules

- **Only proof clears fog.** Asking the mentor about a topic never lights it.
- **Never shame.** Always show the fog % with a finite count and one next step.
- **Fog never unlocks a layer.** Only a passed exam does.

## Next

1. `GET /api/fog` on real data, and `/fog` reading it.
2. **Actions:**
   - **fog:** a 2-minute check
   - **weak:** link to the layer
   - **fading:** a rep
3. **The Fog Check:** public, one track. It shares its evidence path with `PLACEMENT.md`.
4. **Evidence from mentor questions:** topic plus "why" or "fix this".
5. **Solo vs assisted** on each piece of evidence.
