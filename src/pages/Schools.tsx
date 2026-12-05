import { Link } from 'react-router-dom';
import { DatedEventList, upcoming } from '../components/EventList';
import { Icon } from '../components/Icon';
import { LinkList } from '../components/LinkList';
import { CONTACT_GROUPS } from '../data/contacts';
import { SCHOOL_LINKS } from '../data/links';
import { useEvents } from '../lib/events';

function UpcomingSchoolEvents() {
  const { feed } = useEvents();
  if (!feed) return <p className="muted pad">Loading…</p>;
  return <DatedEventList events={upcoming(feed, ['schools', 'meetings'], 14)} feed={feed} empty="Nothing on the school calendars in the next two weeks." />;
}

export default function SchoolsPage() {
  const schools = CONTACT_GROUPS.find((g) => g.id === 'schools')!.contacts;
  return (
    <div className="stack">
      <section className="card">
        <div className="card-head">
          <h2>Next two weeks</h2>
          <Link to="/calendar?filter=schools" className="link-more">
            Calendar
          </Link>
        </div>
        <UpcomingSchoolEvents />
      </section>

      <section className="card">
        <h2 className="card-title">Our schools</h2>
        <ul className="school-list">
          {schools.map((s) => (
            <li key={s.name}>
              <div>
                <strong>{s.name}</strong>
                <span className="muted small">{[s.detail, s.address].filter(Boolean).join(' · ')}</span>
              </div>
              <div className="contact-actions">
                {s.phone && (
                  <a className="round-btn call" href={`tel:${s.phone.replace(/\D/g, '')}`} aria-label={`Call ${s.name}`}>
                    <Icon name="phone" size={18} />
                  </a>
                )}
                {s.web && (
                  <a className="round-btn web" href={s.web} target="_blank" rel="noreferrer" aria-label={`${s.name} website`}>
                    <Icon name="globe" size={18} />
                  </a>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h2 className="card-title">District links</h2>
        <LinkList items={SCHOOL_LINKS} />
      </section>
    </div>
  );
}
