#!/usr/bin/env node
// Compares the freshly fetched public/data/events.json and news.json with the
// copies on the live site and asks the push service (push/) to notify
// subscribers about:
//   meetings  a public meeting that became cancelled, or gained "changed"/"updated"
//   closures  a new town office closure (same test as OfficeHours in src/pages/TownHall.tsx)
//   news      a new post on the Town's news board
//
// Runs in the deploy workflow on main, after "Refresh events". If the live copy
// of a file can't be downloaded (a first deploy, an outage), nothing is sent
// for it, so people aren't flooded. Each message carries an id, and the push
// service skips ids it has already sent, so a failed deploy that re-runs this
// doesn't repeat anything.
//
// Environment: SITE_URL (the live app, e.g. https://jdquaff.github.io/EllingtonHub/),
// PUSH_API (the push service's address) and PUSH_SECRET (its SEND_SECRET).
// `--dry-run` prints the messages instead of sending them.

import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { TZ, UA } from './fetch-util.mjs';

const dryRun = process.argv.includes('--dry-run');
const { PUSH_API = '', PUSH_SECRET = '', SITE_URL = '' } = process.env;
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

// Office closures: keep in step with OfficeHours in src/pages/TownHall.tsx.
const CLOSURE = /\bclos(ed|e|es|ing)\b/i;
const UPDATED = /\b(changed|updated)\b/i;
const MAX_PER_TOPIC = { meetings: 5, closures: 3, news: 3 };

if (!SITE_URL) {
  console.log('SITE_URL not set: no notifications sent.');
  process.exit(0);
}
if (!dryRun && (!PUSH_API || !PUSH_SECRET)) {
  console.log('PUSH_API or PUSH_SECRET not set: no notifications sent.');
  process.exit(0);
}
const site = SITE_URL.replace(/\/?$/, '/');
const now = new Date();

async function live(name) {
  try {
    const res = await fetch(new URL(`data/${name}`, site), { headers: { 'User-Agent': UA, 'Cache-Control': 'no-cache' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    console.warn(`Couldn't download the live ${name} (${err.message}); sending nothing for it.`);
    return null;
  }
}

async function fresh(name) {
  try {
    return JSON.parse(await readFile(resolve(root, 'public/data', name), 'utf8'));
  } catch {
    return null;
  }
}

/** Both copies, or null when there's nothing new to compare (the refresh failed and the old snapshot was kept). */
async function pair(name) {
  const [before, after] = await Promise.all([live(name), fresh(name)]);
  if (!before || !after) return null;
  if (!(after.generatedAt > before.generatedAt)) {
    console.log(`${name} wasn't refreshed in this run; nothing to compare.`);
    return null;
  }
  return { before, after };
}

const dayOf = (e) => (e.allDay ? e.start : new Date(e.start).toLocaleDateString('en-CA', { timeZone: TZ }));
const startsAfterNow = (e) => (e.allDay ? e.start >= now.toLocaleDateString('en-CA', { timeZone: TZ }) : new Date(e.start) > now);
function when(e) {
  const day = new Date(`${dayOf(e)}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
  if (e.allDay) return day;
  return `${day}, ${new Date(e.start).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: TZ })}`;
}

function eventMessages({ before, after }) {
  const groupOf = (feed, e) => e.group ?? feed.sources.find((s) => s.id === e.source)?.group;
  const fetched = new Set(after.sources.filter((s) => s.ok).map((s) => s.id));
  const old = new Map(before.events.map((e) => [e.id, e]));
  const isUpdated = (e) => e.tags?.includes('Updated') || UPDATED.test(e.title);
  const out = { meetings: [], closures: [] };

  for (const e of after.events) {
    if (!fetched.has(e.source) || !startsAfterNow(e)) continue;
    const was = old.get(e.id);
    const group = groupOf(after, e);
    if (group === 'meetings' && was) {
      const url = `${site}calendar?day=${dayOf(e)}&filter=meetings`;
      const body = [when(e), e.location].filter(Boolean).join(' · ');
      if (e.status === 'cancelled' && was.status !== 'cancelled') {
        out.meetings.push({ id: `meeting:${e.id}:cancelled`, topic: 'meetings', title: `Cancelled: ${e.title}`, body, url });
      } else if (e.status !== 'cancelled' && isUpdated(e) && !isUpdated(was)) {
        out.meetings.push({ id: `meeting:${e.id}:changed:${e.start}`, topic: 'meetings', title: `Changed: ${e.title}`, body, url });
      }
    }
    const soon = dayOf(e) <= new Date(now.getTime() + 60 * 864e5).toLocaleDateString('en-CA', { timeZone: TZ });
    if (group === 'town' && e.source === 'town' && CLOSURE.test(e.title) && !was && soon) {
      out.closures.push({ id: `closure:${e.id}`, topic: 'closures', title: 'Town office closure', body: `${e.title} · ${when(e)}`, url: `${site}town-hall` });
    }
  }
  return [...out.meetings.slice(0, MAX_PER_TOPIC.meetings), ...out.closures.slice(0, MAX_PER_TOPIC.closures)];
}

function newsMessages({ before, after }) {
  const seen = new Set(before.items.map((n) => n.id));
  return after.items
    .filter((n) => !seen.has(n.id))
    .slice(0, MAX_PER_TOPIC.news)
    .reverse() // oldest first, so the newest is the one left showing
    .map((n) => ({ id: `news:${n.id}`, topic: 'news', title: 'Town news', body: n.title, url: n.url }));
}

const messages = [];
const events = await pair('events.json');
if (events) messages.push(...eventMessages(events));
const news = await pair('news.json');
if (news) messages.push(...newsMessages(news));

if (!messages.length) console.log('No changes to notify about.');
for (const m of messages) {
  if (dryRun) {
    console.log(`[dry run] ${m.topic}: ${m.title} — ${m.body} → ${m.url}`);
    continue;
  }
  try {
    const res = await fetch(`${PUSH_API.replace(/\/$/, '')}/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Push-Secret': PUSH_SECRET },
      body: JSON.stringify(m),
    });
    const result = await res.json().catch(() => ({}));
    console.log(`${res.ok ? '✓' : '✗'} ${m.topic}: ${m.title} ${JSON.stringify(result)}`);
  } catch (err) {
    console.warn(`✗ ${m.topic}: ${m.title} (${err.message})`);
  }
}
