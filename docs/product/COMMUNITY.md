# Community

> Written 2026-12-09. Verified in code the same day: `src/features/community`, `src/features/blogs`, `backend/modules/blogs`, `backend/modules/users`. There is no `backend/modules/community`.

## What it is

`/community` is a hub page, not one feature. It links to the parts that already exist: the blog, follows, teammates, notifications and the learner's profile. The actual writing happens in the blog.

It is **learning in public, not a social network.** Nothing here earns XP or counts as proof, and a post can claim any layer it likes without passing it.

## What is built

| Part | Where | What it does |
| --- | --- | --- |
| Community hub | `/community` | Sections for feed, spaces, people, leaderboard, teams, events, activity, guidelines; each is a link list |
| Blog | `/blogs`, `/blogs/:slug` | Browse, search and read posts. Filters: category, difficulty, read time; sort Newest / Popular / Oldest / Most viewed |
| Write | `/my-profile/add-blog` | Any signed-in learner. Title, content and category required; `draft` or `published` |
| Comments | On a post | Signed-in only; the post's author is notified |
| Likes and saves | On a post | One-tap toggles, private favourites list |
| Follows | A profile | Follow / unfollow; counts on the profile; the followed learner is notified |
| Profile | `/my-profile` | The member's posts and public evidence |

## Rules

- **A draft is private.** Only its author can open it; every public read excludes drafts.
- **Only the author can edit or delete a post,** and only a comment's author can delete it. There is no admin moderation route.
- **Posts carry tags and layer ids** (up to 10). Layer ids are a label, not a claim the platform verified.
- **The cover image is the only upload:** JPEG / PNG / GIF / WebP, up to 5 MB, stored on Cloudinary.
- **Read time is computed** from the word count at 200 words a minute; the slug is generated from the title and kept unique.

## Limits

| Limit | Value |
| --- | --- |
| New posts per hour | 30 per user |
| Edits per hour | 120 per user |
| Comments per minute | 20 per user |
| Likes, saves, follows per minute | 120 per user |
| Page size | 10–100 posts |
| Layer tags per post | 10 |
| Cover image | 5 MB, image types only |

## Data

- `blogs` (content, tags, layer ids, status, likes, comments), `comments`, `favouriteBlogs`, `follows`, `notifications`.
- No separate community database. Follows are idempotent, and delete-a-post also removes its comments and favourites.
- Removed with the account.

## Honesty and integrity

- **A post is self-reported.** It never feeds mastery, readiness or XP, and the roadmap does not read it. The layer test does the proving.
- **No moderation queue and no report button.** The guidelines say "no spam, leaks, or copied answers", but that is copy, not enforced. Rate limits stop scripts, not people.
- **No copying concerns:** the blog is not graded, so copied prose buys nothing.

## Code layout

```text
src/features/community/CommunityPage.jsx   the hub and its link sections
src/constants/community.js                 the sections, copy and guideline rules
src/features/blogs/                        list, post, editor, comments, likes, saves
src/features/connections/                  followers / following pages
backend/modules/blogs/                     posts, comments, likes, favourites
backend/modules/users/                     follow / unfollow, profile
```

## What is needed

1. **A report button and a small admin queue.** Today an abusive post can only be ignored, not acted on.
2. **Real spaces, or a rename.** "Spaces" is a list of links to roadmaps and teams; nothing groups posts by track yet.
3. **Events that exist.** The weekly challenge and study sessions are static links, not scheduled features.
4. **A code of conduct page.** The guidelines link to `/terms`; a short community page of its own would be clearer.
5. **Follow and comment notifications are the only ones.** No like notifications, no reply threads.
6. **Decide on XP for posts.** `VISION.md` allows it only after an admin approves a post; nothing is built.

## Not needed now

Direct messages, a real-time chat feed, a follower-count leaderboard, or XP per post. The loop is learning and proof; the blog is where learners explain what they built.
