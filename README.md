# EllingtonHub

A community app for **Ellington, Connecticut**: today's events, weather, trails,
town contacts, school info and a local-history game, in one place that residents
can add to their phone's home screen.

It's an installable web app (PWA). It has no accounts, runs on any static host,
and works offline once it has been opened. The app itself needs no server;
optional push notifications use a small separate service in `push/`.

## What's in it

| Section | What it does | Where the data comes from |
|---|---|---|
| **Home** | Weather (now, +4h, +12h, tomorrow, 5-day), NWS weather alerts, the newest town news post while it's under a week old, today's events, a daily "get outside" spot | National Weather Service API; `public/data/events.json`; `public/data/news.json`; `src/data/places.ts` |
| **Calendar** | Week and month views; filters for Library, Schools, Meetings, Town, Parks & Rec and Kids & family; event details; "Add to my calendar" (.ics). A **Programs** tab lists Parks & Recreation programs with dates, ages, fees and registration status (open, spots left, full), with filters for kids, adults and open registration | Town & Community Calendar (ellington-ct.gov iCal feed), Hall Memorial Library (LibCal iCal feed), Ellington Recreation Department's ActiveNet catalog, Ellington Public Schools calendars, Board of Education |
| **Explore** | "Ellington Passport": check in at landmarks using your phone's location to collect stamps. Also a daily figure from local history, a 7-question quiz and badges. Progress is saved on the device | `src/data/explore.ts` |
| **Town Hall** | Upcoming public meetings (town boards and Board of Education), town office closures, the latest town news, online services (taxes, land records, permits, report a problem or request a service), job openings with the Town and the schools (plus recent town news posts about jobs), boards & commissions, links to the Town's Facebook, Instagram and X accounts | `src/data/links.ts` + Town and school calendars; the Town's "Alerts, News and Events" board (Atom feed) |
| **Schools** | School events for the next two weeks, every school with call/website buttons, district links | School calendars; `src/data/contacts.ts` |
| **Contacts** | Emergency, Town Hall, schools and community numbers, with search and one-tap call/email/map/web | `src/data/contacts.ts` |
| **Outdoors** | Town trails, land trust preserves, state forests and Crystal Lake, with directions and trail maps. **Sort by distance** asks for your location only when tapped and works out distances on the device | `src/data/places.ts` (coordinates from OpenStreetMap) |
| **About & settings** | Privacy notes, data sources, opt-in **notifications** by topic (meetings cancelled or changed, town office closures, weather advisories, town news; shown only when a push service is configured), and **Smellington mode**: an optional switch that changes the icon to a cow, the name to SmellingtonHub (in the app, the browser tab, and on the home screen if it's switched on before the app is added there), and every "Ellington" in the app, its tab title and its notifications to "Smellington". Only the words on screen change: links, search and saved items still use the real name | `push/` and `scripts/diff-notify.mjs` for notifications; `src/lib/brand.ts`, `src/lib/smellify.ts`, `public/manifest-smellington.webmanifest`, `public/icons/cow*` |

## Run it locally

Requires Node 20 or newer.

```bash
npm install
npm run fetch:events   # pull the latest events and programs into public/data/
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

The Town's calendar mixes meetings, office closures and community events. Its
entry in `event-sources.mjs` uses `classify` to send anything titled like a
meeting (board, commission, committee, hearing…) to the Meetings filter, and the
fetcher turns "CANCELED" or "CHANGED" in a title into a Cancelled or Updated
label.

The Town's feed doesn't include agenda links, so the fetcher
(`scripts/agenda-links.mjs`) reads the board tabs on the Town's Agendas &
Minutes page and points each meeting's "Agendas & minutes" button at its
board's section (for example `…/agendas-and-minutes#fs-panel-3023` for the Board
of Selectmen). Meetings are matched to boards by the words in their titles;
meetings that don't match keep the general page. If the page can't be read, the
board list saved in `events.json` by the previous run is used.

Parks & Recreation programs come from the department's public ActiveNet
catalog (the `activenet` source type). The fetcher writes every current program
to `public/data/programs.json` for the Programs tab. Most schedules there are
typed as free text, so the calendar only gets dates it can read reliably: a
one-day program on its date, and a multi-week program's first session, marked
"Starts". The program's full schedule is shown in its details. Programs that
have ended, and monthly preschool tuition entries, are left out.

Town news comes from the Atom feed of the Town website's "Alerts, News and
Events" board. `scripts/fetch-news.mjs` runs as part of `npm run fetch:events`
and writes the newest 20 posts to `public/data/news.json`. If the feed can't be
read, the previous file is kept.

Feeds worth adding next:

- **Northern Connecticut Land Trust** walks (northernctlandtrust.org/events).

## Deploying

`.github/workflows/deploy.yml` builds the site, refreshes events and publishes
to **GitHub Pages** on every push to `main`, every 4 hours, and on demand.

1. In the repository on GitHub, go to **Settings → Pages** and set
   **Source: GitHub Actions**.
2. Merge to `main`. The site appears at
   `https://<owner>.github.io/EllingtonHub/`.

GitHub Pages on a **private** repository needs a paid GitHub plan. Any static
host works the same way, for example Netlify or Cloudflare Pages:

- Build command: `npm run fetch:events; npm run build`
- Output directory: `dist`
- Environment variable `BASE_PATH=/` (the default)
- Environment variable `SITE_URL` set to the site's full address, e.g.
  `https://ellingtonhub.org/`, so shared links get a preview image
- Set up a scheduled rebuild (a "build hook" called on a timer) so events stay
  current.

To use a custom domain such as `ellingtonhub.org`, build with `BASE_PATH=/`.

After the build, `scripts/postbuild.mjs` writes a copy of the app shell for
every page (`calendar.html`, `town-hall.html`, …) with its own title,
description and link-preview tags, so deep links such as `/calendar` answer
with HTTP 200. Page titles and descriptions live in `src/routes.json`; the app
reads the same file. `404.html` is kept for unknown paths.

## Notifications (optional)

Residents can turn on notifications by topic on the About page: a meeting
cancelled or changed, a new town office closure, a National Weather Service
advisory, or new town news. Emergency alerts aren't sent; the app points to
CT Alert for those.

This is the one feature that needs a server: `push/` is a Cloudflare Worker
that stores push subscriptions and sends notifications. Until it's deployed and
`pushApi` and `vapidPublicKey` are set in `src/config.ts`, the app shows no
notification settings. Setup steps are in [`push/README.md`](push/README.md).

On each scheduled build, `scripts/diff-notify.mjs` compares the freshly
fetched `events.json` and `news.json` with the copies on the live site and asks
the push service to notify subscribers about what changed. The weather topic is
sent by the Worker itself, which checks for new NWS alerts every 15 minutes.

## Keeping the information accurate

All contact numbers, trail facts and history in `src/data/` were gathered in
December 2026 from the Town, school district, library, Historical Society, land
trust, exploreCT and OpenStreetMap. The few numbers that came only from
third-party directories (Resident State Trooper, Tax & Revenue Collector, Town
Clerk) were confirmed as correct in December 2026. Re-check the list once a
year or when the Town reorganizes departments.

Set `feedbackUrl` in `src/config.ts` (a form, a `mailto:` link or an issue
tracker) to add a "Send a correction" link to the About page.

## Project layout

```
scripts/            event and news fetchers, agenda links, notification diff (run at build time)
public/data/        events.json, programs.json and news.json produced by the fetcher
public/sw.js        service worker (offline support)
src/config.ts       town name, coordinates, weather grid
src/data/           contacts, places, explore game, links: edit these to update content
src/lib/            events, weather, dates, local storage helpers
src/components/     shared UI (header, tiles, weather card, event list, sheet)
src/pages/          one file per section
push/               optional push notification service (Cloudflare Worker)
```

## Ideas for later

- Local business directory or a "shop local" rewards program (needs a small backend)
- Notifications for school closings and delays (needs a machine-readable
  source from the district)
- In-app issue reporting with map pins, photos and status updates. Someone at
  Town Hall has to receive and close the requests, so this waits for a
  partnership with the Town; meanwhile Town Hall links to the Town's request page
- A searchable index of meeting agendas and minutes
- Link each meeting straight to its agenda PDF. Each board's section on the
  Agendas & Minutes page loads its documents from a resource collection
  (`data-resource-collection-id` in the page) when it's opened; that request
  needs to be identified in a browser first
- Seasonal guide: Crystal Lake beach season, farm stands, pick-your-own

---

EllingtonHub is an independent community project. It is not affiliated with or
endorsed by the Town of Ellington.
