# SEO

## What exists
- A prerender pass after the build writes real HTML per page, plus `sitemap.xml`, `robots.txt` and `404.html` (`scripts/seoPostBuild.js`, entry `src/entry-prerender.jsx`). Meta lives in `src/seo/`.
- Lesson and Go deeper pages are public and pre-rendered (`src/seo/lessonPages.js`), so every written topic can rank.
- Blog posts are tagged to roadmap layers. Pre-rendering the blog was postponed until after the pilot.

## Why it matters
Free, compounding traffic from searches like "how closures work" or "React useEffect cleanup", with no ad spend. It only works for pages that are written, which makes lesson writing the main SEO lever.

## To do before relying on it
- [ ] Connect Google Search Console and submit the sitemap.
- [ ] Check that a lesson URL shows full text with JavaScript off.
- [ ] Check titles and descriptions are unique per topic.
- [ ] Record impressions and clicks per month below.

| Month | Indexed pages | Impressions | Clicks | Signups from search |
| --- | --- | --- | --- | --- |
| | | | | |
