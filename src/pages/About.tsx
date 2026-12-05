import { Link } from 'react-router-dom';
import { TOWN } from '../config';
import { useEvents } from '../lib/events';

export default function AboutPage() {
  const { feed } = useEvents();
  return (
    <div className="stack">
      <section className="card pad prose">
        <h2>About myEllington</h2>
        <p>
          myEllington gathers what’s happening around Ellington, Connecticut — library programs, school events, public meetings, trails, town
          contacts and a little local history — into one place you can keep on your phone’s home screen.
        </p>
        <p>
          It’s a community project. <strong>It isn’t run by the Town of Ellington</strong>, and the official versions of all records, schedules and
          contact details are on the Town’s, schools’ and library’s own websites.
        </p>

        <h3>Add it to your home screen</h3>
        <p>
          <strong>iPhone:</strong> open this site in Safari, tap Share, then “Add to Home Screen”.
          <br />
          <strong>Android:</strong> open it in Chrome, tap the ⋮ menu, then “Add to Home screen” or “Install app”.
        </p>

        <h3>Where the information comes from</h3>
        <ul>
          <li>Events: the calendars listed on the <Link to="/calendar">Calendar</Link> page, refreshed several times a day.</li>
          <li>Weather and alerts: the National Weather Service.</li>
          <li>Trails: the Northern Connecticut Land Trust, exploreCT and OpenStreetMap.</li>
          <li>History: the Ellington Historical Society and connecticuthistory.org.</li>
          <li>Contacts: the Town, Ellington Public Schools and Hall Memorial Library websites.</li>
        </ul>
        {feed && (
          <p className="muted small">
            Calendar last updated {new Date(feed.generatedAt).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}.
          </p>
        )}

        <h3>Privacy</h3>
        <p>
          There are no accounts and no tracking. Your Explore stamps and quiz score are saved only in this browser. When you check in, your location is
          compared with the landmark on your device and is never sent anywhere.
        </p>

        <h3>Help improve it</h3>
        <p>
          Spotted a wrong number, a missing trail or an event calendar we should include?{' '}
          {TOWN.feedbackUrl ? (
            <a href={TOWN.feedbackUrl} target="_blank" rel="noreferrer">
              Send a correction
            </a>
          ) : (
            'Let the people who run this site know.'
          )}
        </p>
      </section>
    </div>
  );
}
