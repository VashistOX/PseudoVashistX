# Pseudo VashistX (Astro)

Free pseudocode editor, 30 challenges, wisdom lessons and learn articles. Static site, no server.

## Run
    npm install
    npm run dev        # http://localhost:4321
    npm test           # verifies all solutions, lessons and article samples
    npm run build      # outputs dist/

## Deploy on Vercel
1. Push this folder to GitHub, import the repo in Vercel (framework: Astro).
2. Add env var `SITE_URL=https://yourdomain.com` (used for canonical URLs, sitemap, robots.txt).
3. Add your domain in Vercel, set the DNS records it shows.
4. In Google Search Console add the domain and submit `/sitemap-index.xml`.

## Add content
- Articles: add a .md file to `src/content/learn/` (title, description, updated, order). Put pseudocode in ```text fences; `npm test` runs them.
- Challenges: edit `CHALLENGES` in `src/lib/engine.js` and `SOLUTIONS`/`IDEAS` in `src/lib/notes.js`.

## Legal and brand details (set before launch)
Pages: `/privacy/`, `/terms/`, `/disclaimer/`, `/about/`, all linked from the footer. They read these environment variables (Vercel: Settings, Environment Variables):

| Variable | Example | Used for |
|---|---|---|
| `SITE_URL` | `https://yourdomain.com` | canonical links, sitemap |
| `PUBLIC_YOUTUBE_URL` | `https://www.youtube.com/@yourhandle` | footer, About, structured data |
| `PUBLIC_CONTACT_EMAIL` | `you@yourdomain.com` | contact line on every legal page |
| `PUBLIC_OWNER_NAME` | `VashistX` (default) | "published by" in Terms |
| `PUBLIC_JURISDICTION` | `India` (default) | governing law in Terms |

Run `npm run prelaunch` with these set. It builds the site and fails if a detail is missing, or if the Privacy Policy stops being true (tracking code, cookies, external scripts or a new local storage key).
If you add analytics, ads or a form later, update `src/pages/privacy.astro` first.
