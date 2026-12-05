import { Link } from 'react-router-dom';
import { DatedEventList, upcoming } from '../components/EventList';
import { LinkList } from '../components/LinkList';
import { BOARDS, ONLINE_SERVICES, TOWN_INFO } from '../data/links';
import { useEvents } from '../lib/events';

function Meetings() {
  const { feed } = useEvents();
  if (!feed) return <p className="muted pad">Loading meetings…</p>;
  return <DatedEventList events={upcoming(feed, ['meetings'], 45)} feed={feed} empty="No public meetings on the calendars we follow in the next six weeks." />;
}

export default function TownHallPage() {
  return (
    <div className="stack">
      <section className="card">
        <div className="card-head">
          <h2>Upcoming public meetings</h2>
          <Link to="/calendar?filter=meetings" className="link-more">
            Calendar
          </Link>
        </div>
        <Meetings />
        <p className="muted small pad-sm">
          Currently includes Board of Education meetings. Agendas and minutes for town boards are posted on each board’s page below.
        </p>
      </section>

      <section className="card">
        <h2 className="card-title">Do it online</h2>
        <LinkList items={ONLINE_SERVICES} />
      </section>

      <section className="card">
        <h2 className="card-title">Boards & commissions</h2>
        <LinkList items={BOARDS} />
      </section>

      <section className="card">
        <h2 className="card-title">Town information</h2>
        <LinkList items={TOWN_INFO} />
      </section>

      <p className="muted small center pad">
        Town Hall is at 55 Main Street. Phone numbers for every office are in <Link to="/contacts#town">Contacts</Link>.
      </p>
    </div>
  );
}
