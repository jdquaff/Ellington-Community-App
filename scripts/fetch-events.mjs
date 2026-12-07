#!/usr/bin/env node
// Pulls every calendar in event-sources.mjs and writes one normalized file,
// public/data/events.json, that the app reads at runtime.
//
// Run it locally with `npm run fetch:events`; the deploy workflow runs it on a
// schedule so the published site stays current. If a source fails, its events
// from the previous run are kept so one outage doesn't empty the calendar.

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseIcs } from './ics.mjs';
import { SOURCES } from './event-sources.mjs';

const TZ = 'America/New_York';
const DAYS_BACK = 1;
const DAYS_AHEAD = 120;
const UA = 'myEllington community calendar';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outFile = resolve(root, 'public/data/events.json');

const now = new Date();
const windowStart = new Date(now.getTime() - DAYS_BACK * 864e5);
const windowEnd = new Date(now.getTime() + DAYS_AHEAD * 864e5);
const ymd = (d) => d.toLocaleDateString('en-CA', { timeZone: TZ }); // YYYY-MM-DD

async function get(url, accept) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: accept } });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res;
}

function cleanText(s = '', max = 700) {
  const text = s
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return text.length > max ? text.slice(0, max).replace(/\s+\S*$/, '') + '…' : text;
}

function inWindow(ev) {
  const start = ev.allDay ? new Date(`${ev.start}T12:00:00Z`) : new Date(ev.start);
  const end = ev.end ? (ev.allDay ? new Date(`${ev.end}T12:00:00Z`) : new Date(ev.end)) : start;
  return end >= windowStart && start <= windowEnd;
}

async function fromIcs(src) {
  const text = await (await get(src.url, 'text/calendar')).text();
  return parseIcs(text, TZ)
    .filter((e) => e.DTSTART && e.SUMMARY)
    .filter((e) => !(src.excludeCategories ?? []).includes(e.CATEGORIES))
    .map((e) => {
      const allDay = e.DTSTART.allDay;
      return {
        id: `${src.id}:${e.UID ?? e.SUMMARY + (e.DTSTART.iso ?? e.DTSTART.date)}`,
        title: e.SUMMARY,
        start: allDay ? e.DTSTART.date : e.DTSTART.iso,
        // iCalendar all-day DTEND is exclusive; store the last day inclusive.
        end: e.DTEND ? (allDay ? inclusiveEnd(e.DTSTART.date, e.DTEND.date) : e.DTEND.iso) : null,
        allDay,
        location: e.LOCATION || src.defaultLocation || '',
        description: cleanText((src.dropFromDescription ?? []).reduce((d, re) => d.replace(re, ''), e.DESCRIPTION ?? '')),
        url: e.URL || src.link,
        tags: e.CATEGORIES ? e.CATEGORIES.split(',').map((t) => t.trim()) : [],
        status: /cancel/i.test(e.STATUS ?? '') ? 'cancelled' : undefined,
      };
    });
}

function inclusiveEnd(start, endExclusive) {
  const d = new Date(`${endExclusive}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  const last = d.toISOString().slice(0, 10);
  return last < start ? start : last;
}

async function fromSchoolsApi(src) {
  const url = new URL(`https://www.ellingtonpublicschools.org/api/calendars/${src.calendarId}/events`);
  url.searchParams.set('start_date', ymd(windowStart));
  url.searchParams.set('end_date', ymd(windowEnd));
  const body = await (await get(url, 'application/json')).json();
  if (!body.success) throw new Error(body.error || 'API returned success=false');
  return body.data.events
    .filter((e) => !src.onlyCalendarNames || src.onlyCalendarNames.includes(e.calendar_name))
    .map((e) => ({
      id: `${src.id}:${e.id}:${e.start_date}`,
      title: e.title.trim(),
      start: e.all_day ? e.start_date : new Date(e.start_datetime).toISOString(),
      end: e.all_day ? e.end_date : e.end_datetime ? new Date(e.end_datetime).toISOString() : null,
      allDay: Boolean(e.all_day),
      location: (e.address || '').trim(),
      description: cleanText(e.description),
      url: e.link ? new URL(e.link, 'https://www.ellingtonpublicschools.org').toString() : src.link,
      tags: [],
    }));
}

const loaders = { ics: fromIcs, 'schools-api': fromSchoolsApi };

// Calendars announce changes in the title ("… Meeting - CANCELED",
// "… CHANGED: This event has been changed."). Move that into status and tags
// so the app can show it consistently, and give each event its group.
const CANCELLED = /\bcancel+ed\b/i;
function tidy(ev, src) {
  let title = ev.title.replace(/\s+/g, ' ').trim();
  const tags = [...ev.tags];
  let status = ev.status;
  if (CANCELLED.test(title)) {
    status = 'cancelled';
    title = title.replace(/^cancel+ed\s*[-:–]\s*/i, '').replace(/\s*[-–:]?\s*\(?cancel+ed\)?\s*$/i, '');
  }
  if (/\bchanged:/i.test(title)) {
    title = title.replace(/\s*changed:.*$/i, '');
    tags.push('Updated');
  }
  const group = (src.classify ?? []).find(([re]) => re.test(title))?.[1] ?? src.group;
  return { ...ev, title: title || ev.title, tags, status, group };
}

// Some feeds publish "all day" programs as 12:15 AM – 11:55 PM. Treat anything
// that long as an all-day event so it doesn't clutter the timed list.
function normalizeAllDay(ev) {
  if (ev.allDay || !ev.end) return ev;
  if (new Date(ev.end) - new Date(ev.start) < 20 * 3600e3) return ev;
  return { ...ev, allDay: true, start: ymd(new Date(ev.start)), end: ymd(new Date(ev.end)) };
}

let previous = { events: [] };
try {
  previous = JSON.parse(await readFile(outFile, 'utf8'));
} catch {
  /* first run */
}

const sourcesOut = [];
const events = [];

for (const src of SOURCES) {
  try {
    const list = (await loaders[src.type](src)).map((ev) => tidy(normalizeAllDay(ev), src)).filter(inWindow);
    for (const ev of list) events.push({ ...ev, source: src.id });
    sourcesOut.push({ id: src.id, name: src.name, group: src.group, link: src.link, linkLabel: src.linkLabel, ok: true, count: list.length });
    console.log(`✓ ${src.name}: ${list.length} events`);
  } catch (err) {
    const kept = (previous.events ?? []).filter((e) => e.source === src.id && inWindow(e));
    events.push(...kept);
    sourcesOut.push({ id: src.id, name: src.name, group: src.group, link: src.link, linkLabel: src.linkLabel, ok: false, count: kept.length });
    console.warn(`✗ ${src.name}: ${err.message} (kept ${kept.length} from last run)`);
  }
}

// De-duplicate (some feeds repeat each other) and sort chronologically.
const seen = new Set();
const unique = events.filter((e) => {
  const key = `${e.title.toLowerCase()}|${e.start}`;
  if (seen.has(key)) return false;
  seen.add(key);
  return true;
});
unique.sort((a, b) => sortKey(a).localeCompare(sortKey(b)));
function sortKey(e) {
  return e.allDay ? `${e.start}T00:00:00.000Z` : e.start;
}

await mkdir(dirname(outFile), { recursive: true });
await writeFile(
  outFile,
  JSON.stringify({ generatedAt: now.toISOString(), timeZone: TZ, sources: sourcesOut, events: unique }) + '\n',
);
console.log(`Wrote ${unique.length} events to ${outFile}`);
if (sourcesOut.every((s) => !s.ok)) process.exitCode = 1;
