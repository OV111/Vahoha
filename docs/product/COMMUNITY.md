# Community

> Updated 2026-12-12. Verified in code: `src/features/community`, `src/features/blogs`, `backend/modules/community`, `backend/modules/blogs`, `backend/modules/users`.

## What it is

`/community` is a set of pages under one layout: Overview, Feed, Spaces, People, Leaderboard, Events, Your activity and Guidelines. The writing still happens in the blog; the community pages read it.

It is **learning in public, not a social network.** Nothing here earns XP or counts as proof, and a post can claim any layer it likes without passing it.

## What is built

| Part | Where | What it does |
| --- | --- | --- |
| Overview | `/community` | Your stats (signed in), the weekly challenge, latest posts, links to every page |
| Feed | `/community/feed` | All published posts, filtered by space, sorted like the blog |
| Spaces | `/community/spaces`, `/community/spaces/:id` | One space per roadmap domain (`shared/communitySpaces.js`). A post is in a space when one of its `layerIds` is a layer of that domain's tracks |
| People | `/community/people` | Signed-in only. Listed members, searchable by name and space, with Follow |
| Leaderboard | `/community/leaderboard` | Signed-in only. Listed members by total XP or current streak, plus the Build Teams board |
| Events | `/community/events` | Static: the weekly challenge and always-open practice. No scheduled events yet |
| Your activity | `/community/activity` | Your posts (drafts included), saved posts, recent notifications |
| Guidelines | `/community/guidelines` | The rules, and where to report a problem (the contact page) |
| Blog | `/blogs`, `/blogs/:slug` | Browse, search and read posts. Filters: category, difficulty, read time; sort Newest / Popular / Oldest / Most viewed |
| Write | `/my-profile/add-blog` | Any signed-in learner. Title, content and category required; `draft` or `published` |
| Comments | On a post | Signed-in only; the post's author is notified |
| Likes and saves | On a post | One-tap toggles, private favourites list |
| Follows | A profile | Follow / unfollow; counts on the profile; the followed learner is notified |
| Profile | `/my-profile` | The member's posts and public evidence |

## Rules

- **People and the leaderboard are opt-in.** A member appears only after turning on `usersStats.communityListed` ("List me"), and only public fields are sent: name, username, picture, bio, track and layer.
- **Rankings come from server numbers only:** `userProgress.xpTotal` and the computed current streak.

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
src/features/community/CommunityLayout.jsx  header and section nav for every /community page
src/features/community/pages/               one file per page
src/features/community/components/          shared pieces (PostGrid, MemberCard, ListingToggle, ...)
src/features/community/lib/                 API calls and shared class strings
src/constants/community.js                  sections, copy, events and guidelines
shared/communitySpaces.js                   spaces derived from roadmap domains and tracks
backend/modules/community/                  /api/community: spaces, people, leaderboard, me, listing
src/features/blogs/                        list, post, editor, comments, likes, saves
src/features/connections/                  followers / following pages
backend/modules/blogs/                     posts, comments, likes, favourites
backend/modules/users/                     follow / unfollow, profile
```

## What is needed

1. **A report button and a small admin queue.** Today an abusive post can only be ignored, not acted on.
3. **Events that exist.** The weekly challenge and study sessions are static links, not scheduled features.
5. **Follow and comment notifications are the only ones.** No like notifications, no reply threads.
6. **Decide on XP for posts.** `VISION.md` allows it only after an admin approves a post; nothing is built.

## Not needed now

Direct messages, a real-time chat feed, a follower-count leaderboard, or XP per post. The loop is learning and proof; the blog is where learners explain what they built.
