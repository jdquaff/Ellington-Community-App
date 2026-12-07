import { useState } from 'react';
import { Icon } from '../components/Icon';
import { Sheet } from '../components/Sheet';
import { formatDay, todayKey } from '../lib/dates';
import { canRegister, usePrograms, type Program } from '../lib/programs';

export const PROGRAM_FILTERS = [
  { id: 'all', label: 'All programs' },
  { id: 'kids', label: 'Kids & teens' },
  { id: 'adults', label: 'Adults' },
  { id: 'open', label: 'Open for registration' },
] as const;
export type ProgramFilterId = (typeof PROGRAM_FILTERS)[number]['id'];

function matches(p: Program, filter: ProgramFilterId): boolean {
  if (filter === 'kids') return p.youth;
  if (filter === 'adults') return /adult/i.test(p.ages) || /\badult\b/i.test(p.name);
  if (filter === 'open') return canRegister(p);
  return true;
}

function dateRange(p: Program): string {
  if (!p.firstDate) return 'Dates on the sign-up page';
  const short = (k: string) => formatDay(k, { month: 'short', day: 'numeric' });
  if (!p.lastDate || p.lastDate === p.firstDate) return formatDay(p.firstDate, { weekday: 'short', month: 'short', day: 'numeric' });
  return `${short(p.firstDate)} – ${short(p.lastDate)}`;
}

export function ProgramsView({ filter, onFilter }: { filter: ProgramFilterId; onFilter: (f: ProgramFilterId) => void }) {
  const { feed, error } = usePrograms();
  const [open, setOpen] = useState<Program | null>(null);

  if (error) return <p className="card pad">Programs couldn’t be loaded. Check your connection and try again.</p>;
  if (!feed) return <p className="card pad muted">Loading programs…</p>;

  const today = todayKey();
  const list = feed.programs.filter((p) => matches(p, filter));
  const upcoming = list.filter((p) => !p.firstDate || p.firstDate >= today);
  const underway = list.filter((p) => p.firstDate && p.firstDate < today);

  return (
    <>
      <div className="chips scroll-x" role="group" aria-label="Filter programs">
        {PROGRAM_FILTERS.map((f) => (
          <button key={f.id} className={`chip chip-btn${filter === f.id ? ' on' : ''}`} onClick={() => onFilter(f.id)}>
            {f.label}
          </button>
        ))}
      </div>

      {!list.length && <p className="card pad muted">No programs match right now. New seasons are added on the Recreation Department’s site as they open.</p>}

      {[
        { title: 'Coming up', items: upcoming },
        { title: 'Already under way', items: underway },
      ]
        .filter((g) => g.items.length)
        .map((g) => (
          <section key={g.title} className="card">
            <h2 className="card-title">{g.title}</h2>
            <ul className="program-list">
              {g.items.map((p) => (
                <li key={p.id}>
                  <button className="program-row" onClick={() => setOpen(p)}>
                    <span className="program-name">{p.name}</span>
                    <span className="program-meta">
                      {dateRange(p)} · {p.ages}
                    </span>
                    {p.location && <span className="program-meta">{p.location}</span>}
                    <span className={`status status-${p.statusKind}`}>{p.status}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}

      <section className="card pad sources">
        <h2>About these programs</h2>
        <p className="small">If Ellington Public Schools are closed, all Recreation programs are cancelled.</p>
        <p className="small">
          Sign-up and payment happen on the{' '}
          <a href={feed.link} target="_blank" rel="noreferrer">
            Recreation Department’s registration site
          </a>
          . Questions: Parks &amp; Recreation, <a href="tel:+18608703118">860-870-3118</a>.
        </p>
        <p className="muted small">
          Updated {new Date(feed.generatedAt).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}. Spots fill quickly, so check the
          sign-up page for the latest.
        </p>
      </section>

      <ProgramDetails p={open} onClose={() => setOpen(null)} />
    </>
  );
}

function ProgramDetails({ p, onClose }: { p: Program | null; onClose: () => void }) {
  if (!p) return null;
  return (
    <Sheet open onClose={onClose} title={p.name}>
      <p className={`status status-${p.statusKind} status-block`}>{p.status}</p>
      <dl className="facts">
        <div>
          <dt>
            <Icon name="calendar" size={18} />
          </dt>
          <dd>
            {dateRange(p)}
            {p.schedule && <span className="muted schedule">{p.schedule}</span>}
          </dd>
        </div>
        {p.location && (
          <div>
            <dt>
              <Icon name="pin" size={18} />
            </dt>
            <dd>{p.location}</dd>
          </div>
        )}
        <div>
          <dt>
            <Icon name="info" size={18} />
          </dt>
          <dd>
            {p.ages}
            {p.fee && <span className="muted"> · {p.fee}</span>}
            {(p.category || p.season) && <span className="muted schedule">{[p.category, p.season].filter(Boolean).join(' · ')}</span>}
          </dd>
        </div>
      </dl>
      {p.description && <p className="event-desc">{p.description}</p>}
      <div className="actions">
        <a className="btn" href={p.url} target="_blank" rel="noreferrer">
          <Icon name="external" size={18} /> {canRegister(p) ? 'Register' : 'Details'}
        </a>
      </div>
    </Sheet>
  );
}
