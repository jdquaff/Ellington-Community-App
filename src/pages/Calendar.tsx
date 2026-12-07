import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { EventDetails, EventRow } from '../components/EventList';
import { Icon } from '../components/Icon';
import { addDays, formatDay, keyToDate, relativeDayLabel, startOfWeek, todayKey } from '../lib/dates';
import { PROGRAM_FILTERS, ProgramsView, type ProgramFilterId } from './Programs';
import { eventsByDay, GROUP_LABELS, groupOf, isKidFriendly, useEvents, type EventFeed, type TownEvent } from '../lib/events';

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'library', label: 'Library' },
  { id: 'schools', label: 'Schools' },
  { id: 'meetings', label: 'Meetings' },
  { id: 'town', label: 'Town' },
  { id: 'recreation', label: 'Parks & Rec' },
  { id: 'kids', label: 'Kids & family' },
] as const;
type FilterId = (typeof FILTERS)[number]['id'];

function applyFilter(feed: EventFeed, filter: FilterId): TownEvent[] {
  if (filter === 'all') return feed.events;
  if (filter === 'kids') return feed.events.filter(isKidFriendly);
  return feed.events.filter((e) => groupOf(feed, e) === filter);
}

export default function CalendarPage() {
  const { feed, error } = useEvents();
  const [params, setParams] = useSearchParams();
  const [open, setOpen] = useState<TownEvent | null>(null);

  const today = todayKey();
  const viewParam = params.get('view');
  const view = viewParam === 'month' || viewParam === 'programs' ? viewParam : 'week';
  const programFilter = (PROGRAM_FILTERS.find((f) => f.id === params.get('who'))?.id ?? 'all') as ProgramFilterId;
  const filter = (FILTERS.find((f) => f.id === params.get('filter'))?.id ?? 'all') as FilterId;
  const selected = params.get('day'); // a single chosen day, or null for "whole week"
  const anchor = params.get('from') ?? selected ?? today;

  const update = (next: Record<string, string | null>) => {
    const p = new URLSearchParams(params);
    for (const [k, v] of Object.entries(next)) (v === null ? p.delete(k) : p.set(k, v));
    setParams(p, { replace: true });
  };

  const byDay = useMemo(() => (feed ? eventsByDay(applyFilter(feed, filter)) : new Map<string, TownEvent[]>()), [feed, filter]);

  const viewTabs = (
    <div className="toolbar">
      <div className="segmented" role="tablist" aria-label="Calendar view">
        {(['week', 'month', 'programs'] as const).map((v) => (
          <button key={v} role="tab" aria-selected={view === v} className={view === v ? 'on' : ''} onClick={() => update({ view: v === 'week' ? null : v, day: null })}>
            {v === 'week' ? 'Week' : v === 'month' ? 'Month' : 'Programs'}
          </button>
        ))}
      </div>
    </div>
  );

  if (view === 'programs') {
    return (
      <div className="stack">
        {viewTabs}
        <ProgramsView filter={programFilter} onFilter={(f) => update({ who: f === 'all' ? null : f })} />
      </div>
    );
  }

  if (error) return <p className="card pad">The calendar couldn’t be loaded. Check your connection and try again.</p>;
  if (!feed) return <p className="card pad muted">Loading the calendar…</p>;

  // Which days to list below the picker.
  let days: string[];
  if (selected) days = [selected];
  else if (view === 'week') {
    const start = startOfWeek(anchor);
    days = Array.from({ length: 7 }, (_, i) => addDays(start, i)).filter((d) => d >= today || startOfWeek(today) !== start);
  } else {
    days = [];
  }

  return (
    <div className="stack">
      {viewTabs}

      <div className="chips scroll-x" role="group" aria-label="Filter events">
        {FILTERS.map((f) => (
          <button key={f.id} className={`chip chip-btn${filter === f.id ? ' on' : ''}`} onClick={() => update({ filter: f.id === 'all' ? null : f.id })}>
            {f.label}
          </button>
        ))}
      </div>

      {view === 'week' ? (
        <WeekStrip anchor={anchor} selected={selected} byDay={byDay} onPick={(d) => update({ day: d === selected ? null : d, from: d })} onShift={(n) => update({ from: addDays(startOfWeek(anchor), n * 7), day: null })} />
      ) : (
        <MonthGrid anchor={anchor} selected={selected} byDay={byDay} onPick={(d) => update({ day: d === selected ? null : d, from: d })} onShift={(n) => update({ from: shiftMonth(anchor, n), day: null })} />
      )}

      {view === 'month' && !selected && <p className="muted center small">Tap a day to see its events.</p>}

      {days.map((d) => {
        const list = byDay.get(d) ?? [];
        return (
          <section key={d} className="card day-block">
            <h2 className="day-head">
              {relativeDayLabel(d)}
              <span className="muted"> · {formatDay(d, { month: 'short', day: 'numeric' })}</span>
            </h2>
            {list.length ? (
              <ul className="event-list">
                {list.map((e) => (
                  <EventRow key={e.id} e={e} feed={feed} onOpen={setOpen} />
                ))}
              </ul>
            ) : (
              <p className="muted pad-sm">Nothing scheduled.</p>
            )}
          </section>
        );
      })}

      <section className="card pad sources">
        <h2>Calendars included</h2>
        <ul>
          {feed.sources.map((s) => (
            <li key={s.id}>
              <a href={s.link} target="_blank" rel="noreferrer">
                {s.name}
              </a>{' '}
              <span className="muted small">
                {GROUP_LABELS[s.group]}
                {!s.ok && ' · showing the last copy we could fetch'}
              </span>
            </li>
          ))}
        </ul>
        <p className="muted small">
          Updated {new Date(feed.generatedAt).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}. Times and details can change —
          check with the organizer before you go.
        </p>
      </section>

      <EventDetails e={open} feed={feed} onClose={() => setOpen(null)} />
    </div>
  );
}

function shiftMonth(key: string, n: number): string {
  const d = keyToDate(key);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1, 12)).toISOString().slice(0, 10);
}

type PickerProps = {
  anchor: string;
  selected: string | null;
  byDay: Map<string, TownEvent[]>;
  onPick: (day: string) => void;
  onShift: (n: number) => void;
};

function WeekStrip({ anchor, selected, byDay, onPick, onShift }: PickerProps) {
  const start = startOfWeek(anchor);
  const today = todayKey();
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  return (
    <div className="card picker">
      <div className="picker-head">
        <button className="icon-btn" onClick={() => onShift(-1)} aria-label="Previous week">
          <Icon name="chevron-left" />
        </button>
        <span>
          {formatDay(days[0], { month: 'short', day: 'numeric' })} – {formatDay(days[6], { month: 'short', day: 'numeric' })}
        </span>
        <button className="icon-btn" onClick={() => onShift(1)} aria-label="Next week">
          <Icon name="chevron-right" />
        </button>
      </div>
      <div className="week">
        {days.map((d) => {
          const n = byDay.get(d)?.length ?? 0;
          return (
            <button
              key={d}
              className={`week-day${d === selected ? ' on' : ''}${d === today ? ' today' : ''}${d < today ? ' past' : ''}`}
              onClick={() => onPick(d)}
              aria-pressed={d === selected}
              aria-label={`${formatDay(d, { weekday: 'long', month: 'long', day: 'numeric' })}, ${n} events`}
            >
              <span className="wd">{formatDay(d, { weekday: 'short' })}</span>
              <span className="dn">{formatDay(d, { day: 'numeric' })}</span>
              <span className="count">{n ? n : ''}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function MonthGrid({ anchor, selected, byDay, onPick, onShift }: PickerProps) {
  const a = keyToDate(anchor);
  const first = new Date(Date.UTC(a.getUTCFullYear(), a.getUTCMonth(), 1, 12)).toISOString().slice(0, 10);
  const gridStart = startOfWeek(first);
  const month = a.getUTCMonth();
  const today = todayKey();
  const cells = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
  const weeks = cells[35] && keyToDate(cells[35]).getUTCMonth() !== month ? 5 : 6;

  return (
    <div className="card picker">
      <div className="picker-head">
        <button className="icon-btn" onClick={() => onShift(-1)} aria-label="Previous month">
          <Icon name="chevron-left" />
        </button>
        <span>{formatDay(first, { month: 'long', year: 'numeric' })}</span>
        <button className="icon-btn" onClick={() => onShift(1)} aria-label="Next month">
          <Icon name="chevron-right" />
        </button>
      </div>
      <div className="month">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((w, i) => (
          <span key={i} className="month-wd" aria-hidden="true">
            {w}
          </span>
        ))}
        {cells.slice(0, weeks * 7).map((d) => {
          const n = byDay.get(d)?.length ?? 0;
          const inMonth = keyToDate(d).getUTCMonth() === month;
          return (
            <button
              key={d}
              className={`month-day${inMonth ? '' : ' out'}${d === selected ? ' on' : ''}${d === today ? ' today' : ''}`}
              onClick={() => onPick(d)}
              aria-label={`${formatDay(d, { weekday: 'long', month: 'long', day: 'numeric' })}, ${n} events`}
            >
              <span>{formatDay(d, { day: 'numeric' })}</span>
              <span className="dots-row" aria-hidden="true">
                {Array.from({ length: Math.min(n, 3) }, (_, i) => (
                  <i key={i} />
                ))}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
