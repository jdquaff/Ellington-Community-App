import { Link } from 'react-router-dom';
import { DatedEventList, upcoming } from '../components/EventList';
import { LinkList } from '../components/LinkList';
import { NewsList } from '../components/NewsList';
import { BOARDS, JOBS, ONLINE_SERVICES, SOCIAL, TOWN_INFO, TOWN_NEWS } from '../data/links';
import { useEvents } from '../lib/events';
import { isFresh, isJobPost, useNews } from '../lib/news';

const SHOW_MEETINGS = 12;

function Meetings() {
  const { feed } = useEvents();
  if (!feed) return <p className="muted pad">Loading meetings…</p>;
  const meetings = upcoming(feed, ['meetings'], 45);
  return (
    <>
      <DatedEventList events={meetings.slice(0, SHOW_MEETINGS)} feed={feed} empty="No public meetings are scheduled in the next six weeks." />
      {meetings.length > SHOW_MEETINGS && (
        <Link to="/calendar?filter=meetings" className="see-all">
          See all {meetings.length} meetings on the calendar
        </Link>
      )}
    </>
  );
}

/** Holiday closures and early closings announced on the Town calendar. */
function OfficeHours() {
  const { feed } = useEvents();
  if (!feed) return null;
  const notices = upcoming(feed, ['town'], 60).filter((e) => e.source === 'town' && /\bclos(ed|e|es|ing)\b/i.test(e.title));
  if (!notices.length) return null;
  return (
    <section className="card">
      <h2 className="card-title">Town office closures</h2>
      <DatedEventList events={notices} feed={feed} empty="" />
    </section>
  );
}

const SHOW_NEWS = 5;

/** The latest posts from the Town's news board. */
function TownNews() {
  const { feed, error } = useNews();
  return (
    <section className="card">
      <h2 className="card-title">Town news</h2>
      {feed ? (
        <NewsList items={feed.items.slice(0, SHOW_NEWS)} />
      ) : (
        <p className="muted pad">{error ? 'Town news couldn’t be loaded right now.' : 'Loading town news…'}</p>
      )}
      <a href={TOWN_NEWS.href} target="_blank" rel="noreferrer" className="see-all">
        {TOWN_NEWS.title}
      </a>
    </section>
  );
}

/** Where to find openings, plus recent town news posts about jobs. */
function Jobs() {
  const { feed } = useNews();
  const posts = (feed?.items ?? []).filter((n) => isJobPost(n) && isFresh(n, 60)).slice(0, 3);
  return (
    <section className="card">
      <h2 className="card-title">Jobs</h2>
      {posts.length > 0 && <NewsList items={posts} />}
      <LinkList items={JOBS} />
    </section>
  );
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
          From the Town &amp; Community Calendar and the Board of Education calendar. Tap a meeting for its location and, where posted, how
          to join remotely.
        </p>
      </section>

      <OfficeHours />

      <TownNews />

      <section className="card">
        <h2 className="card-title">Do it online</h2>
        <LinkList items={ONLINE_SERVICES} />
      </section>

      <Jobs />

      <section className="card">
        <h2 className="card-title">Boards & commissions</h2>
        <LinkList items={BOARDS} />
      </section>

      <section className="card">
        <h2 className="card-title">Town information</h2>
        <LinkList items={TOWN_INFO} />
      </section>

      <section className="card">
        <h2 className="card-title">Follow the town</h2>
        <LinkList items={SOCIAL} />
      </section>

      <p className="muted small center pad">
        Town Hall is at 55 Main Street. Phone numbers for every office are in <Link to="/contacts#town">Contacts</Link>.
      </p>
    </div>
  );
}
