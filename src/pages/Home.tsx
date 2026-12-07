import { Link } from 'react-router-dom';
import { EventList } from '../components/EventList';
import { Icon } from '../components/Icon';
import { Tiles } from '../components/Tiles';
import { WeatherCard } from '../components/WeatherCard';
import { addDays, todayKey } from '../lib/dates';
import { eventsByDay, useEvents } from '../lib/events';
import { isFresh, useNews } from '../lib/news';
import { directionsUrl, placeOfTheDay } from '../data/places';

function TodayCard() {
  const { feed, error } = useEvents();
  if (error) return null;
  if (!feed) {
    return (
      <section className="card">
        <p className="muted pad">Loading today’s events…</p>
      </section>
    );
  }

  const byDay = eventsByDay(feed.events);
  const today = todayKey();
  // Hide events that have already ended today.
  const now = Date.now();
  const upcomingToday = (byDay.get(today) ?? []).filter((e) => e.allDay || !e.end || Date.parse(e.end) > now);
  const showTomorrow = upcomingToday.length === 0;
  const list = showTomorrow ? byDay.get(addDays(today, 1)) ?? [] : upcomingToday;

  return (
    <section className="card">
      <div className="card-head">
        <h2>{showTomorrow ? 'Tomorrow in Ellington' : 'Today in Ellington'}</h2>
        <Link to="/calendar" className="link-more">
          Calendar <Icon name="chevron-right" size={16} />
        </Link>
      </div>
      <EventList events={list} feed={feed} collapseRepeats limit={5} empty="Nothing on the calendar — a good day for a walk." />
      <Link to={showTomorrow ? `/calendar?day=${addDays(today, 1)}` : '/calendar'} className="see-all">
        See {showTomorrow ? 'tomorrow' : 'the week'} on the calendar
      </Link>
    </section>
  );
}

/** The newest town news post, shown only in the week after it's published. */
function NewsBanner() {
  const { feed } = useNews();
  const latest = feed?.items[0];
  if (!latest || !isFresh(latest)) return null;
  return (
    <a className="news-banner" href={latest.url} target="_blank" rel="noreferrer">
      <Icon name="news" size={18} />
      <span className="news-banner-label">Town news</span>
      <span className="news-banner-title">{latest.title}</span>
      <Icon name="chevron-right" size={16} />
    </a>
  );
}

function SpotCard() {
  const place = placeOfTheDay();
  return (
    <section className="card spot">
      <div className="card-head">
        <h2>
          <span className="eyebrow">Get outside today</span>
          {place.name}
        </h2>
      </div>
      <div className="chips">
        {place.facts.slice(0, 3).map((f) => (
          <span key={f} className="chip">
            {f}
          </span>
        ))}
      </div>
      <p className="spot-summary">{place.summary}</p>
      <div className="actions">
        <a className="btn" href={directionsUrl(place)} target="_blank" rel="noreferrer">
          <Icon name="directions" size={18} /> Directions
        </a>
        <Link className="btn btn-quiet" to={`/outdoors#${place.id}`}>
          <Icon name="trees" size={18} /> More places
        </Link>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <div className="stack">
      <WeatherCard />
      <NewsBanner />
      <Tiles />
      <TodayCard />
      <SpotCard />
    </div>
  );
}
