# HireMyEscort — Next.js

Server-rendered rewrite of the existing React/Vite frontend. Same live backend,
same API contracts, same brand assets, new design system.

The **backend is not modified in any way** — this app only reads and writes
through the endpoints the old frontend already used.

```
Backend:  https://hiremyescortbackend-production.up.railway.app
Frontend: https://www.hiremyescort.com
```

---

## Getting started

```bash
npm install
cp .env.example .env      # already present with the live backend URL
npm run dev               # http://localhost:3000
npm run build && npm start
```

| Var | Purpose |
|---|---|
| `API_BASE_URL` | Backend host. Only place the backend is configured. |
| `NEXT_PUBLIC_SITE_URL` | Canonical origin for metadata, canonicals and sitemaps. |

Pointing at a different backend = change `API_BASE_URL` and redeploy. Nothing
else in the codebase hardcodes a host.

---

## Canonical host — `hiremyescort.com` → `www.hiremyescort.com`

The apex and `www` would serve byte-identical pages, which splits link equity
and gives every URL two indexable forms. All canonicals, sitemaps and
`NEXT_PUBLIC_SITE_URL` already point at `www`, so `src/middleware.js` 301s the
apex to it, preserving path and query string.

It is middleware rather than `.htaccess` because the live app is a Next.js
server on Railway behind Railway's own edge proxy — there is no Apache in front
of it to carry a rewrite rule. (`frontend/.htaccess` in the old Vite app has the
equivalent rule, but that app is superseded.)

Only the apex redirects. `www`, the default `*.up.railway.app` domain and
`localhost` pass through, so this cannot lock out the service, and there is a
loop guard in case `NEXT_PUBLIC_SITE_URL` is ever misconfigured to the bare apex.

### The redirect also needs DNS and a Railway domain

The middleware only fires for requests that reach the app, and **the apex
domain currently has no DNS record at all** (`NXDOMAIN`). Until both of these
are done the redirect does nothing, because the hostname never resolves:

1. **Railway** — Settings → Domains → add `hiremyescort.com` (apex) to the same
   service that already serves `www.hiremyescort.com`. Railway provisions the
   certificate.
2. **Hostinger DNS** — add the `hiremyescort.com` A/ALIAS record Railway gives
   you in step 1, pointing at the same Railway target as the `www` CNAME
   (`j1izwn54.up.railway.app`). Do **not** also add a `www` A record — that
   CNAME must stay.

Then confirm both halves:

```bash
curl -sSI https://hiremyescort.com/call-girls/delhi | grep -iE '^(HTTP|location)'
# HTTP/2 301
# location: https://www.hiremyescort.com/call-girls/delhi
```

---

## What gets indexed

Deliberately small. The indexable set is the homepage, the three category pages,
the static/legal pages, and the **city** pages — one URL per category/city pair.

| Page type | Indexed | Behaviour for crawlers |
|---|---|---|
| Homepage, `/call-girls` etc, `/terms`, `/privacy-policy`, `/contact`, `/about`, `/safety` | yes | — |
| `/{category}/{city}` — city listing | **yes** | the index target |
| `/{category}/{city}/{location}` — area listing | no | **302 → its city** |
| `/{category}/{city}/…/details/{id}` — ad profile | no | **302 → its city** |

Area and ad pages are not index targets: an area is one locality inside a city
that already has a page, and ad profiles churn with the catalogue, so an index
full of either is mostly stale results. Three signals agree on this — they are
absent from `/sitemap.xml`, they send `noindex` with the **city** as canonical,
and middleware redirects crawlers there. Humans still get the real page; only the
indexing is withdrawn.

Both patterns in `src/middleware.js` are anchored on the three category slugs
rather than on segment count, because several app routes have the same shape —
a crawler hitting `/dashboard/ads/locations` must not be treated as a locality.

A city still has one URL per category (`/call-girls/delhi` and `/massage/delhi`),
so a city carrying ads in two categories is listed twice — once per category, and
never more than that however many ads it has.

### Localities come from the admin list

An ad's area is chosen from the localities configured for its city, never typed:

- City **has** areas → dropdown of those areas.
- City has **no** areas → the field is a single locked option reading "Whole
  city", and the ad is filed against the city.

`resolveLocation()` in `backend/utils/adValidation.js` enforces the same rule
server-side, because the form is not the only way to call the endpoint. An
unconfigured area is a **400**, not a silent drop, so a typo is visible instead
of quietly becoming an unlisted page.

### Private routes send `noindex`, they are not blocked

Every admin and account route (`/dashboard/*`, `/my-dashboard`, `/post-ad`,
`/profile/*`) and every auth route (`/login`, `/signup`, `/forgot-password`,
`/reset-password`, `/verify`) returns **`noindex, nofollow`**. The rule is
declared once on `(account)/layout.jsx`, so a newly added admin page inherits it
instead of being indexable by omission.

They are deliberately **allowed** in `robots.txt`, because the two halves of
"don't index this" work against each other:

- `noindex` in the page removes it from the index.
- `Disallow` in robots.txt stops the crawler from **fetching** the page — so it
  never reads the `noindex`, and the URL lingers as a bare result that Search
  Console reports as *"Indexed, though blocked by robots.txt"*.

`robots.txt` therefore disallows only `/api/` (no document, nothing to index) and
the `?`/`&` filter permutations (unlinked, and unbounded). Adding an admin path
to that list would reintroduce the exact problem it appears to solve.

---

## Ad rules

One table, enforced in `backend/utils/adValidation.js` and mirrored for the
client in `src/lib/adRules.js`. The backend is authoritative and re-checks
everything; the client mirror exists so the form does not offer something the
server will reject. `backend/tests/adRules.test.js` asserts both sides agree.

| | Free | Golden | Premium |
|---|---|---|---|
| Coins | 0 | 100 | 200 |
| Photos | **none** | up to 2 | up to 4 |
| Contact details collected | none | phone + WhatsApp | phone + WhatsApp |
| Call / WhatsApp on **detail page** | none | **yes** | **yes** |
| Call / WhatsApp in **listings** | none | none | **yes** |
| Lifetime after approval | 24 hours | 4 days | 1 week |
| Refund if it expires | no | no | no |

Contact is decided per page as well as per type:

- **Detail page** — Golden and Premium show call/WhatsApp. Free collects none.
- **Listings** — Premium only. Golden holds a number for its own profile but
  does not advertise it across a page of results, and a listing is a comparison
  surface, so the direct action is reserved for the type that paid for boosted
  placement. The homepage "latest ads" rail and the related-profiles rail are
  grids too, so Premium rows show the buttons there as well.

- **One live free ad per account**, and an account cannot run the same ad twice:
  the title is compared on normalised equality and the description on ~80% word
  overlap, so a re-post with one word changed is still caught. Only live
  (pending/approved, unexpired) ads count, so posting the same copy again once
  the old one has expired is allowed — which is what keeps a 24-hour free ad
  usable.
- A **free** ad collects no contact details. The fields are stripped on the way
  in rather than hidden on the way out, so the numbers are never written to the
  database, and downgrading a Golden or Premium ad to Free clears them.
- Expiry is counted from the **approval** date, not creation, so an ad does not
  burn its paid window waiting in the admin queue. Reaching the end of the
  window is not a refundable event; only an admin rejection refunds.
- A **free** ad's photo is suppressed in the gallery, in `og:image` and in the
  JSON-LD — ads posted before the no-photo rule still have one stored, and
  leaving it in would keep publishing it.

Two places leak data if they are not gated, which is why the gate is not only in
the button component:

- `StickyContactBar` is a **client component**, so passing it the product makes
  Next serialise the whole object into the RSC payload in the page source. The
  number would be readable in the HTML even with no button rendering it, so the
  call site passes a minimal object and only for the types that collect contact.
- `RefinedAdGrid` is also a **client component** (the quick filters re-sort in
  place), so the listing has to send its whole ad list to the browser. Contact is
  therefore stripped from everything but Premium before it crosses that
  boundary — a Golden number no row renders would still be published in the
  listing HTML.
- `serviceSchema` reads `productImg` directly and would re-publish a free ad's
  photo as a structured-data image.

---

## What changed, and why

### SEO — the big one

The React app mutated `<head>` from `useEffect`. Crawlers that did not execute
JavaScript saw `index.html`'s homepage defaults on **every** URL, so
`/call-girls/delhi` shipped a canonical pointing at `https://www.hiremyescort.com`
and a 404 shipped the homepage canonical too.

Everything is now rendered on the server:

- `generateMetadata` per route — unique title, description, keywords, canonical,
  OG and Twitter tags from the live `/api/v1/seo` record, with generated copy as
  the fallback.
- JSON-LD: `Organization`, `WebSite`/`SearchAction`, `BreadcrumbList`,
  `CollectionPage`+`ItemList`, `LocalBusiness`, `Service`, `FAQPage`.
- `robots.js` and `sitemap.js` build live from the API. The old build copied
  static XML the backend generated, so both went stale when an ad or city
  changed. The sitemap now emits **~1,700 URLs** including all 732 live ad
  profiles with `<image:image>` tags, refreshed hourly.
- Pages with zero results are `noindex, nofollow` rather than thin content.
- FAQ answers and the details rail are in the DOM on first paint.

### Performance

The old app's worst offender: the profile page called
`GET /api/v1/product/getallproducts` — **1.1 MB, ~5.7 s** — on every visit, then
`.find()`ed through 733 records in the browser.

| | React/Vite | Next.js |
|---|---|---|
| Profile page data | 1.1 MB per visitor | server-side, cached 5 min, id lookup |
| Listing filters | client round trip | URL → server render |
| Filters out of URL | no | yes (crawlable) |
| Public page JS | ~1 state tree | 127 kB first load |
| Listing TTFB (warm) | — | ~25 ms |
| Profile TTFB (warm) | 5.7 s | ~25 ms |

Caching lives in `src/lib/api.js`; every fetch declares a revalidation budget
(`search` 2 m, `ads` 5 m, `states` 24 h, `seo` 1 h, `banner` 5 m). The home page
streams the hero first and the ad grid in a Suspense boundary behind a skeleton.

### Design

A real design system in `globals.css` — one pink (`#ec1760`) reserved for brand
and primary CTAs, green (`#16a34a`) reserved for WhatsApp, a single spacing
scale, one radius scale, subtle border-led shadows. Deliberately *not* pink
everywhere.

New: mobile bottom nav, sticky contact bar on profile pages, bottom-sheet
filters, ad-type/age/photo quick filters, dark-sidebar admin panel, consistent
4:5 ad card, empty/loading/error states, focus-visible rings, `sr-only` labels.

### Fixed along the way

Behaviour bugs carried over from the React app, corrected here:

- Listing card WhatsApp and Call buttons had **no `onClick`** — they were inert.
  Contact actions now work from the profile, which only Premium ads show.
- Profile pages read the product from `location.state`, so a direct visit or a
  crawler hit rendered the *listing* page instead of the profile. Detail pages
  now resolve from the id alone.
- `useAxiosInterceptors` ran on 401/403 from **any** request, so a 403 from the
  public `/api/v1/seo` or `/api/v1/banner` endpoint silently logged users out.
  Session handling is now scoped to authenticated calls. (The backend actually
  answers invalid tokens with **400**, not 401 — which the old interceptor
  missed entirely, leaving users "logged in" with every request failing.)
- Category card images used a relative path, so they 404'd on every listing page.
- `/terms` shipped a literal `(replace with your actual email)` placeholder.
- `/location-search`, `/contact`, `/terms` and `/privacy-policy` had no metadata
  at all and inherited the homepage's.
- Pagination was `1 … cur … last` with buttons and no links, so crawlers could
  not reach page 2+. Now real `<a href>` with `rel=prev/next`.
- The age gate only ran in `useEffect`, so it never appeared in server HTML. It
  is now server-rendered and CSS-gated by an inline pre-paint script, so
  crawlers and no-JS visitors see it and returning visitors get no flash.
- Free ads accept **1** photo, Golden/Premium accept 4. The old form always
  allowed 4, so a free ad with extra photos failed with a raw server error.

---

## Routes

| Route | Rendering | Notes |
|---|---|---|
| `/` | Static + ISR (2 m) | Hero, trust strip, categories, latest ads, cities, scam alert, FAQ |
| `/[categorySlug]` | Dynamic | Category listing |
| `/[categorySlug]/[citySlug]` | Dynamic | City listing |
| `/[categorySlug]/[citySlug]/[locationSlug]` | Dynamic | Area listing |
| `/[categorySlug]/[citySlug]/[details]/[productId]` | Dynamic | Ad detail, 5 m |
| `/search/location` | Static shell + client fetch | Free-form state/city/area search |
| `/post-ad` | Client | `?edit=<id>` renders the same form pre-filled |
| `/login` `/signup` `/forgot-password` `/reset-password` `/verify` `/verify/[token]` | Static | |
| `/profile/[id]` `/my-dashboard` | Client | Member hub, guarded |
| `/dashboard/*` (9 pages) | Client | Admin, guarded by `role === "admin"` |
| `/terms` `/privacy-policy` `/safety` `/about` `/contact` | Static | |
| `/robots.txt` `/sitemap.xml` | Static + revalidate | Generated from the live API |

URLs and slugs are unchanged, so existing links and the old sitemap keep working.

---

## Structure

```
src/
├── app/
│   ├── layout.jsx              # html/body, providers, site-wide JSON-LD
│   ├── (public)/               # header + footer + bottom nav + age gate
│   │   ├── page.jsx            # home
│   │   ├── [categorySlug]/…    # listings + ad detail
│   │   └── …auth + static pages
│   └── (account)/              # own chrome (dark rail / dashboard shell)
│       ├── profile/[id]/  my-dashboard/  post-ad/
│       └── dashboard/…         # overview, requests, ads, users,
│                                # top-cities, locations, seo, banners, settings
├── components/
│   ├── layout/  ui/  ads/  search/  contact/  forms/  marketing/
│   ├── admin/                   # admin shell, hooks, tables, modals
│   └── dashboard/               # member hub, ad manager, coins, profile
├── context/AuthContext.jsx      # replaces redux + redux-persist + interceptors
└── lib/
    ├── apiConfig.js             # every endpoint, from API_BASE_URL
    ├── api.js                   # server-only fetchers + cache budgets
    ├── statesClient.js          # browser-safe /states fetch
    ├── seo.js                   # buildMetadata + JSON-LD builders
    ├── site.js                  # brand, contact, coin packages, storage keys
    ├── categories.js  slug.js  content.js  utils.js
```

Server components do the data fetching; `"use client"` is reserved for
interactivity. `src/lib/api.js` is server-only — client components use
`statesClient.js`, because Next drops `next: { revalidate }` in the browser and
would otherwise ship a 90 KB uncached download to the client.

---

## Admin

Every admin call is one the React admin already made — same method, same body:

- **Overview** counts, queue health, recent submissions
- **Ad requests** live queue (8 s poll, state only replaced on real change),
  approve / reject with reason, re-approve with coin re-deduction
- **Manage ads** all statuses in a table, with search, approve/reject, delete
- **Users** table + detail view: coins balance, add coins, delete, ads by status
- **Top cities** toggles feeding the home page city rail
- **States & cities** add/delete states, cities, areas
- **SEO** per category/city/area title, description, keywords, link tags, body snippet
- **Banners** scoped sponsor banners (area > city > category)
- **Settings** environment info, contact-form test

---

## Notes

- **Account deletion** is admin-only on the backend, so the self-service panel is
  shown only to admins; members get a "request deletion" mail link instead of a
  button that would always 403.
- **Messaging** is in the design brief but has no backend endpoints, so there is
  no messages UI. Nothing was invented for it.
- The old app's unused code (`Products.jsx`, `CategoryAds.jsx`, `Profile1.jsx`,
  `AdminCities.jsx`, dead `adSlug` parsing) was not carried over. All of it was
  either unrouted or superseded.
