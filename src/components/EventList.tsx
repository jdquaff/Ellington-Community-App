import { useState } from 'react';
import { addDays, formatDay, formatTime, relativeDayLabel, todayKey } from '../lib/dates';
import { compareEvents, eventDays, groupOf, icsFor, MARKER_TAGS, timeLabel, type EventFeed, type EventGroup, type TownEvent } from '../lib/events';
import { Icon } from './Icon';
import { Sheet } from './Sheet';

export function sourceOf(feed: EventFeed, e: TownEvent) {
  return feed.sources.find((s) => s.id === e.source);
}

function metaLine(e: TownEvent, sourceName?: string): string {
  if (!e.location) return sourceName ?? '';
  if (!sourceName || e.location.toLowerCase().includes(sourceName.toLowerCase())) return e.location;
  return `${sourceName} · ${e.location}`;
}

export function EventRow({ e, feed, onOpen, note }: { e: TownEvent; feed: EventFeed; onOpen: (e: TownEvent) => void; note?: string }) {
  const src = sourceOf(feed, e);
  return (
    <li>
      <button className={`event-row group-${groupOf(feed, e)}${e.status === 'cancelled' ? ' cancelled' : ''}`} onClick={() => onOpen(e)}>
        <span className="event-time">
          {e.allDay ? 'All day' : formatTime(e.start)}
          {!e.allDay && e.end && e.end !== e.start && <span className="event-end">to {formatTime(e.end)}</span>}
        </span>
        <span className="event-main">
          <span className="event-title">
            {e.status === 'cancelled' && <span className="flag flag-cancelled">Cancelled</span>}
            {e.tags.includes('Updated') && <span className="flag">Updated</span>}
            {e.tags.includes('Starts') && <span className="flag flag-starts">Starts</span>}
            <span className="event-title-text">{e.title}</span>
          </span>
          <span className="event-meta">{metaLine(e, src?.name)}</span>
          {note && <span className="event-note">{note}</span>}
        </span>
      </button>
    </li>
  );
}

export function EventDetails({ e, feed, onClose }: { e: TownEvent | null; feed: EventFeed; onClose: () => void }) {
  if (!e) return null;
  const src = sourceOf(feed, e);
  const topics = e.tags.filter((t) => !MARKER_TAGS.includes(t));
  const dayLabel = e.allDay
    ? formatDay(e.start, { weekday: 'long', month: 'long', day: 'numeric' }) +
      (e.end && e.end !== e.start ? ` – ${formatDay(e.end, { weekday: 'long', month: 'long', day: 'numeric' })}` : '')
    : new Date(e.start).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: feed.timeZone });

  const download = () => {
    const blob = new Blob([icsFor(e)], { type: 'text/calendar' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${e.title.replace(/[^\w]+/g, '-').slice(0, 40)}.ics`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  return (
    <Sheet open onClose={onClose} title={e.title}>
      {e.status === 'cancelled' && <p className="badge badge-warn">Cancelled</p>}
      {e.tags.includes('Starts') && <p className="muted small sheet-note">First session of a multi-week program. The full schedule is below.</p>}
      <dl className="facts">
        <div>
          <dt>
            <Icon name="calendar" size={18} />
          </dt>
          <dd>
            {dayLabel}
            <br />
            <span className="muted">{timeLabel(e)}</span>
          </dd>
        </div>
        {e.location && (
          <div>
            <dt>
              <Icon name="pin" size={18} />
            </dt>
            <dd>{e.location}</dd>
          </div>
        )}
        {src && (
          <div>
            <dt>
              <Icon name="info" size={18} />
            </dt>
            <dd>
              {src.name}
              {topics.length > 0 && <span className="muted"> · {topics.join(', ')}</span>}
            </dd>
          </div>
        )}
      </dl>
      {e.description && <p className="event-desc">{e.description}</p>}
      <div className="actions">
        <button className="btn" onClick={download}>
          <Icon name="calendar-plus" size={18} /> Add to my calendar
        </button>
        {e.url && (
          <a className="btn btn-quiet" href={e.url} target="_blank" rel="noreferrer">
            <Icon name="external" size={18} /> {src?.linkLabel ?? 'Details & sign-up'}
          </a>
        )}
      </div>
    </Sheet>
  );
}

/**
 * A list of events with its own details sheet.
 * collapseRepeats folds same-titled sessions (e.g. four 30-minute workshop
 * slots) into one row with a note.
 */
export function EventList({ events, feed, empty, collapseRepeats, limit }: { events: TownEvent[]; feed: EventFeed; empty?: string; collapseRepeats?: boolean; limit?: number }) {
  const [open, setOpen] = useState<TownEvent | null>(null);
  if (!events.length) return <p className="muted pad">{empty ?? 'Nothing scheduled.'}</p>;

  let rows: { e: TownEvent; note?: string }[] = events.map((e) => ({ e }));
  if (collapseRepeats) {
    const byTitle = new Map<string, TownEvent[]>();
    for (const e of events) {
      const k = `${e.source}|${e.title}`;
      if (!byTitle.has(k)) byTitle.set(k, []);
      byTitle.get(k)!.push(e);
    }
    rows = [...byTitle.values()].map((list) => ({
      e: list[0],
      note: list.length > 1 ? `Also at ${list.slice(1).map((x) => formatTime(x.start)).join(', ')}` : undefined,
    }));
  }

  return (
    <>
      <ul className="event-list">
        {rows.slice(0, limit ?? rows.length).map(({ e, note }) => (
          <EventRow key={e.id} e={e} feed={feed} onOpen={setOpen} note={note} />
        ))}
      </ul>
      <EventDetails e={open} feed={feed} onClose={() => setOpen(null)} />
    </>
  );
}

/** Upcoming events grouped under date headings (used by Town Hall and Schools). */
export function DatedEventList({ events, feed, empty }: { events: TownEvent[]; feed: EventFeed; empty: string }) {
  if (!events.length) return <p className="muted pad">{empty}</p>;
  const groups = new Map<string, TownEvent[]>();
  for (const e of events) {
    const d = eventDays(e)[0];
    if (!groups.has(d)) groups.set(d, []);
    groups.get(d)!.push(e);
  }
  return (
    <>
      {[...groups].map(([d, list]) => (
        <div key={d}>
          <h3 className="mini-head">{relativeDayLabel(d) === formatDay(d, { weekday: 'long' }) ? formatDay(d, { weekday: 'short', month: 'short', day: 'numeric' }) : `${relativeDayLabel(d)} · ${formatDay(d, { month: 'short', day: 'numeric' })}`}</h3>
          <EventList events={list} feed={feed} />
        </div>
      ))}
    </>
  );
}

/** Events from the given source groups that start between today and `days` from now. */
export function upcoming(feed: EventFeed, groups: EventGroup[], days: number): TownEvent[] {
  const today = todayKey();
  const until = addDays(today, days);
  return feed.events
    .filter((e) => groups.includes(groupOf(feed, e)))
    .filter((e) => {
      const d = eventDays(e)[0];
      return d >= today && d <= until;
    })
    .sort((a, b) => eventDays(a)[0].localeCompare(eventDays(b)[0]) || compareEvents(a, b));
}
