import { useEffect, useState } from 'react';
import { addDays, dayKey, formatTime } from './dates';

export type EventGroup = 'library' | 'schools' | 'meetings' | 'town' | 'recreation' | 'community';

export type TownEvent = {
  id: string;
  title: string;
  start: string; // ISO instant, or YYYY-MM-DD when allDay
  end: string | null;
  allDay: boolean;
  location: string;
  description: string;
  url: string;
  tags: string[];
  status?: 'cancelled';
  source: string;
  /** Set by the fetcher; older data files fall back to the source's group. */
  group?: EventGroup;
};

export type EventSource = { id: string; name: string; group: EventGroup; link: string; linkLabel?: string; ok: boolean; count: number };

export type EventFeed = { generatedAt: string; timeZone: string; sources: EventSource[]; events: TownEvent[] };

let cache: Promise<EventFeed> | null = null;

export function loadEvents(): Promise<EventFeed> {
  cache ??= fetch(`${import.meta.env.BASE_URL}data/events.json`, { cache: 'no-cache' }).then((r) => {
    if (!r.ok) throw new Error(`Calendar unavailable (${r.status})`);
    return r.json() as Promise<EventFeed>;
  });
  cache.catch(() => (cache = null));
  return cache;
}

export function useEvents() {
  const [state, setState] = useState<{ feed?: EventFeed; error?: string }>({});
  useEffect(() => {
    let live = true;
    loadEvents().then(
      (feed) => live && setState({ feed }),
      (e: Error) => live && setState({ error: e.message }),
    );
    return () => {
      live = false;
    };
  }, []);
  return state;
}

/** Every local day (YYYY-MM-DD) an event touches. */
export function eventDays(e: TownEvent): string[] {
  const first = e.allDay ? e.start : dayKey(new Date(e.start));
  let last = first;
  if (e.end) {
    // A timed event ending exactly at midnight belongs to the previous day.
    last = e.allDay ? e.end : dayKey(new Date(new Date(e.end).getTime() - 1));
  }
  if (last < first) last = first;
  const days: string[] = [];
  for (let d = first; d <= last && days.length < 62; d = addDays(d, 1)) days.push(d);
  return days;
}

export function eventsByDay(events: TownEvent[]): Map<string, TownEvent[]> {
  const map = new Map<string, TownEvent[]>();
  for (const e of events) {
    for (const d of eventDays(e)) {
      if (!map.has(d)) map.set(d, []);
      map.get(d)!.push(e);
    }
  }
  for (const list of map.values()) list.sort(compareEvents);
  return map;
}

export function compareEvents(a: TownEvent, b: TownEvent): number {
  if (a.allDay !== b.allDay) return a.allDay ? -1 : 1;
  return a.start.localeCompare(b.start) || a.title.localeCompare(b.title);
}

export function timeLabel(e: TownEvent): string {
  if (e.allDay) return 'All day';
  const start = formatTime(e.start);
  if (!e.end || e.end === e.start) return start;
  return `${start} – ${formatTime(e.end)}`;
}

export const GROUP_LABELS: Record<EventGroup, string> = {
  library: 'Library',
  schools: 'Schools',
  meetings: 'Meetings',
  town: 'Town',
  recreation: 'Parks & Rec',
  community: 'Community',
};

export function groupOf(feed: EventFeed, e: TownEvent): EventGroup {
  return e.group ?? feed.sources.find((s) => s.id === e.source)?.group ?? 'town';
}

const KID_TAGS = ['Children', 'Teen', 'Family/All Ages', 'Youth'];

/** Tags the fetcher adds for display logic rather than as topics. */
export const MARKER_TAGS = ['Starts', 'Updated'];
export const isKidFriendly = (e: TownEvent) => e.tags.some((t) => KID_TAGS.includes(t));

/** Builds a one-event .ics file so people can add it to their own calendar. */
export function icsFor(e: TownEvent): string {
  const stamp = (iso: string) => iso.replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//EllingtonHub//EN', 'BEGIN:VEVENT', `UID:${e.id}@ellingtonhub`];
  lines.push(`DTSTAMP:${stamp(new Date().toISOString())}`);
  if (e.allDay) {
    lines.push(`DTSTART;VALUE=DATE:${e.start.replace(/-/g, '')}`);
    lines.push(`DTEND;VALUE=DATE:${addDays(e.end ?? e.start, 1).replace(/-/g, '')}`);
  } else {
    lines.push(`DTSTART:${stamp(e.start)}`);
    if (e.end) lines.push(`DTEND:${stamp(e.end)}`);
  }
  lines.push(`SUMMARY:${esc(e.title)}`);
  if (e.location) lines.push(`LOCATION:${esc(e.location)}`);
  if (e.description) lines.push(`DESCRIPTION:${esc(e.description)}`);
  if (e.url) lines.push(`URL:${e.url}`);
  lines.push('END:VEVENT', 'END:VCALENDAR');
  return lines.join('\r\n');
}
