# myEllington

A community app for **Ellington, Connecticut**: today's events, weather, trails,
town contacts, school info and a local-history game, in one place that residents
can add to their phone's home screen.

It's an installable web app (PWA). It has no accounts and no server, runs on any
static host, and works offline once it has been opened.

## What's in it

| Section | What it does | Where the data comes from |
|---|---|---|
| **Home** | Weather (now, +4h, +12h, tomorrow, 5-day), NWS weather alerts, today's events, a daily "get outside" spot | National Weather Service API; `public/data/events.json`; `src/data/places.ts` |
| **Calendar** | Week and month views; filters for Library, Schools, Meetings and Kids & family; event details; "Add to my calendar" (.ics) | Hall Memorial Library (LibCal iCal feed), Ellington Public Schools calendars, Board of Education |
| **Explore** | "Ellington Passport": check in at landmarks using your phone's location to collect stamps. Also a daily figure from local history, a 7-question quiz and badges. Progress is saved on the device | `src/data/explore.ts` |
| **Town Hall** | Upcoming public meetings, online services (taxes, land records, permits), boards & commissions | `src/data/links.ts` + meetings feed |
| **Schools** | School events for the next two weeks, every school with call/website buttons, district links | School calendars; `src/data/contacts.ts` |
| **Contacts** | Emergency, Town Hall, schools and community numbers, with search and one-tap call/email/map/web | `src/data/contacts.ts` |
| **Outdoors** | Town trails, land trust preserves, state forests and Crystal Lake, with directions and trail maps | `src/data/places.ts` |

## Run it locally

Requires Node 20 or newer.

```bash
npm install
npm run fetch:events   # pull the latest events into public/data/events.json
npm run dev            # http://localhost:5173
```

Other scripts: `npm run build` (type-check and production build into `dist/`),
`npm run preview` (serve the build), `npm run typecheck`.

## How the calendar works

`scripts/fetch-events.mjs` reads every feed listed in
`scripts/event-sources.mjs`. It normalizes the events and writes one file,
`public/data/events.json`, which the app loads at runtime. Running it in a build
step, rather than in the browser, avoids CORS problems. It also lets the script
drop entries that aren't public programs, such as the library's room bookings
and staff-only holds.

- To **add a calendar**, append an entry to `scripts/event-sources.mjs`. It can be
  any iCal (`.ics`) feed, such as LibCal, Google Calendar or CivicPlus, or another
  Ellington Public Schools calendar ID. Then run `npm run fetch:events`.
- If a feed is down, the script keeps that feed's events from the previous run.
- The committed `events.json` is a snapshot. The deploy workflow refreshes it
  every 4 hours.

Feeds worth adding next:

- **Town of Ellington calendar** (Board of Selectmen, Planning & Zoning and other
  meetings). ellington-ct.gov blocks automated requests, so ask the Town for an
  iCal or RSS feed URL.
- **Parks & Recreation** programs (registration runs through ActiveNet).
- **Northern Connecticut Land Trust** walks (northernctlandtrust.org/events).

## Deploying

`.github/workflows/deploy.yml` builds the site, refreshes events and publishes
to **GitHub Pages** on every push to `main`, every 4 hours, and on demand.

1. In the repository on GitHub, go to **Settings → Pages** and set
   **Source: GitHub Actions**.
2. Merge to `main`. The site appears at
   `https://<owner>.github.io/Ellington-Community-App/`.

GitHub Pages on a **private** repository needs a paid GitHub plan. Any static
host works the same way, for example Netlify or Cloudflare Pages:

- Build command: `npm run fetch:events; npm run build`
- Output directory: `dist`
- Environment variable `BASE_PATH=/` (the default)
- Set up a scheduled rebuild (a "build hook" called on a timer) so events stay
  current.

To use a custom domain such as `myellington.org`, build with `BASE_PATH=/`.

## Keeping the information accurate

All contact numbers, trail facts and history in `src/data/` were gathered in
December 2026 from the Town, school district, library, Historical Society, land
trust, exploreCT and OpenStreetMap. A few numbers came only from third-party
directories. They are marked `verify: true` in `src/data/contacts.ts`; confirm
them with the Town before a public launch:

- Resident State Trooper's Office: 860-875-1522
- Tax & Revenue Collector: 860-870-3113
- Town Clerk: 860-870-3105

Set `feedbackUrl` in `src/config.ts` (a form, a `mailto:` link or an issue
tracker) to add a "Send a correction" link to the About page.

## Project layout

```
scripts/            event feed fetcher (runs at build time)
public/data/        events.json produced by the fetcher
public/sw.js        service worker (offline support)
src/config.ts       town name, coordinates, weather grid
src/data/           contacts, places, explore game, links: edit these to update content
src/lib/            events, weather, dates, local storage helpers
src/components/     shared UI (header, tiles, weather card, event list, sheet)
src/pages/          one file per section
```

## Ideas for later

- Local business directory or a "shop local" rewards program (needs a small backend)
- Push notifications for school closings and town alerts
- A searchable index of meeting agendas and minutes
- Seasonal guide: Crystal Lake beach season, farm stands, pick-your-own

---

myEllington is an independent community project. It is not affiliated with or
endorsed by the Town of Ellington.
