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
import { parseIcs, zonedTimeToUtc } from './ics.mjs';
import { SOURCES } from './event-sources.mjs';

const TZ = 'America/New_York';
const DAYS_BACK = 1;
const DAYS_AHEAD = 120;
const UA = 'EllingtonHub community calendar';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outFile = resolve(root, 'public/data/events.json');
const programsFile = resolve(root, 'public/data/programs.json');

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
    .replace(/<\/(p|div|li|h[1-6]|tr)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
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

// ---- Parks & Recreation (ActiveNet) ----------------------------------------
// Uses the same public JSON endpoints as the department's own catalog pages:
// a paged list, then one detail request per program. Schedules there are
// mostly free text ("Mondays, Nov 2 – Dec 7, 4:30-6pm"), so each program gets
// a Programs entry, and the calendar gets one-day programs and first sessions.

const ACTIVENET_SEARCH = {
  activity_search_pattern: {
    skills: [], time_after_str: '', days_of_week: null, activity_select_param: 2, center_ids: [], time_before_str: '',
    open_spots: null, activity_id: null, activity_category_ids: [], date_before: '', min_age: null, date_after: '',
    activity_type_ids: [], site_ids: [], for_map: false, geographic_area_ids: [], season_ids: [], activity_department_ids: [],
    activity_other_category_ids: [], child_season_ids: [], activity_keyword: '', instructor_ids: [], max_age: null,
    custom_price_from: '', custom_price_to: '',
  },
  activity_transfer_pattern: {},
};

let programsOut = null; // set by fromActiveNet, written after the main loop

function decodeEntities(s = '') {
  return s.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n))).replace(/&amp;/g, '&');
}

function agesLabel(raw = '') {
  const t = decodeEntities(raw).trim();
  if (!t || /^(any|all ages)$/i.test(t)) return { label: 'All ages', youth: true };
  if (/^grades?:/i.test(t)) return { label: t.replace(/^grades?:\s*/i, 'Grades '), youth: true };
  // "At least 2 but less than 4", "At least 4 but less than 4y 11m"
  const m = t.match(/at least ([\d½.]+).*?but less than (\d+)\s*(y\s*\d+\s*m)?/i);
  if (m) {
    const lo = m[1];
    const hi = m[3] ? Number(m[2]) : Number(m[2]) - 1; // oldest age that qualifies
    const kids = parseFloat(lo) < 18; // open to children or teens
    if (hi >= 98) return { label: kids ? `Ages ${lo}+` : `Adults ${lo}+`, youth: kids };
    return { label: lo === String(hi) ? `Age ${lo}` : `Ages ${lo}–${hi}`, youth: kids };
  }
  const under = t.match(/^less than (\d+)/i);
  if (under) return { label: `Under ${under[1]}`, youth: Number(under[1]) <= 19 };
  return { label: t, youth: false };
}

// First "5:30pm-6:30pm" / "5-6pm" / "6:15-7:45pm" style range in the text.
function parseTimeRange(text) {
  const m = text.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\s*[-–]\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i);
  if (!m) return null;
  const [, h1, m1 = '0', ap1, h2, m2 = '0', ap2] = m;
  const to24 = (h, ap) => (Number(h) % 12) + (ap.toLowerCase() === 'pm' ? 12 : 0);
  const end = [to24(h2, ap2), Number(m2)];
  let startAp = ap1 ?? ap2;
  let start = [to24(h1, startAp), Number(m1)];
  if (!ap1 && start[0] * 60 + start[1] > end[0] * 60 + end[1]) start = [to24(h1, 'am'), Number(m1)]; // "11-1pm"
  if (start[0] > 23 || end[0] > 23 || start[1] > 59 || end[1] > 59) return null;
  return { start, end };
}

function atLocal(dateKey, [h, mi]) {
  const [y, mo, d] = dateKey.split('-').map(Number);
  return zonedTimeToUtc(y, mo, d, h, mi, 0, TZ).toISOString();
}

function programStatus(a) {
  const urgent = (a.urgent_message?.status_description || '').trim();
  const canEnroll = a.action_link?.label === 'Enroll Now';
  if (/^full$/i.test(urgent)) return { kind: 'full', label: 'Full' };
  if (/^closed$/i.test(urgent)) return { kind: 'closed', label: 'Registration closed' };
  if (/space/i.test(urgent)) return { kind: 'limited', label: urgent.replace(/space\(s\)/i, 'spots') };
  if (canEnroll) return { kind: 'open', label: urgent ? `${urgent} · registration open` : 'Registration open' };
  return { kind: 'info', label: urgent || 'See details' };
}

async function fromActiveNet(src) {
  const base = `https://anc.apm.activecommunities.com/${src.org}/rest`;
  const items = [];
  for (let page = 1; page <= 10; page++) {
    const res = await fetch(`${base}/activities/list?locale=en-US`, {
      method: 'POST',
      headers: {
        'User-Agent': UA,
        Accept: 'application/json',
        'Content-Type': 'application/json;charset=utf-8',
        page_info: JSON.stringify({ order_by: '', page_number: page, total_records_per_page: 20 }),
      },
      body: JSON.stringify(ACTIVENET_SEARCH),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status} for program list`);
    const body = await res.json();
    items.push(...(body.body?.activity_items ?? []));
    if (page >= (body.headers?.page_info?.total_page ?? 1)) break;
  }

  const today = ymd(now);
  const programs = [];
  const events = [];
  for (const a of items) {
    const name = decodeEntities(a.name).replace(/\s+/g, ' ').trim();
    if ((src.excludeNames ?? []).some((re) => re.test(name))) continue;
    if (a.item_type !== 1) {
      // Day camps: keep only ones that haven't started.
      const start = (a.date_range_start || '').slice(0, 10);
      if (!start || start < today) continue;
    }
    let d = {};
    if (a.item_type === 1) {
      try {
        d = (await (await get(`${base}/activity/detail/${a.id}?locale=en-US`, 'application/json')).json()).body?.detail ?? {};
      } catch {
        d = {};
      }
    }
    const first = d.first_date || (a.date_range_start || '').slice(0, 10) || null;
    const last = d.last_date || (a.date_range_end || '').slice(0, 10) || first;
    if (last && last < today) continue;

    const rawSchedule = decodeEntities(a.date_range || a.date_range_description || '').replace(/\r/g, '');
    const lines = rawSchedule.split('\n').map((l) => l.trim()).filter(Boolean);
    const schedule = lines.filter((l) => !/\bfee\b|\$\s?\d|schools are closed/i.test(l)).join('\n');
    const feeLine = lines.find((l) => /\$\s?\d/.test(l));
    const fee = a.fee?.label?.startsWith('$') ? a.fee.label : feeLine?.replace(/^(fee|cost)[;:]?\s*/i, '').replace(/\s*;\s*/g, '; ') ?? null;
    const ages = agesLabel(a.ages || d.age_description);
    const status = programStatus(a);
    let location = decodeEntities(d.location_description || a.location?.label || '').replace(/^N\/A$/i, '');
    if (/^(mon|tues|wednes|thurs|fri|satur|sun)days?\b/i.test(location)) {
      // A schedule typed into the location field; look for a place in the schedule instead.
      location = lines.find((l) => /\b(school|center|gym|gymnasium|park|field|library|hall)\b/i.test(l)) ?? '';
    }
    const about = cleanText(d.catalog_description || '', 400);

    programs.push({
      id: a.id,
      name,
      category: d.category || null,
      season: d.season_name || null,
      ages: ages.label,
      youth: ages.youth,
      location,
      schedule,
      fee,
      firstDate: first,
      lastDate: last,
      status: status.label,
      statusKind: status.kind,
      description: about,
      url: a.detail_url || src.link,
    });

    if (!first) continue;
    const time = parseTimeRange(schedule);
    const oneDay = !last || last === first;
    events.push({
      id: `${src.id}:${a.id}`,
      title: name,
      start: time ? atLocal(first, time.start) : first,
      end: time ? atLocal(first, time.end) : first,
      allDay: !time,
      location,
      // Catalog descriptions often repeat the schedule; add it only when missing.
      description: [about, schedule && !about.includes(lines[0]) && `When: ${schedule}`, `Ages: ${ages.label}`, fee && `Fee: ${fee}`, status.label]
        .filter(Boolean)
        .join('\n\n'),
      url: a.detail_url || src.link,
      tags: [...(oneDay ? [] : ['Starts']), ...(ages.youth ? ['Youth'] : [])],
    });
  }

  programs.sort((x, y) => (x.firstDate ?? '9999').localeCompare(y.firstDate ?? '9999') || x.name.localeCompare(y.name));
  programsOut = { generatedAt: now.toISOString(), link: src.link, programs };
  return events;
}

const loaders = { ics: fromIcs, 'schools-api': fromSchoolsApi, activenet: fromActiveNet };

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
if (programsOut) {
  await writeFile(programsFile, JSON.stringify(programsOut) + '\n');
  console.log(`Wrote ${programsOut.programs.length} programs to ${programsFile}`);
}
if (sourcesOut.every((s) => !s.ok)) process.exitCode = 1;
