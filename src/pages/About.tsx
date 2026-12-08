import { Link } from 'react-router-dom';
import { NotificationSettings } from '../components/NotificationSettings';
import { TOWN } from '../config';
import { brandFor, setSmellington, useBrand } from '../lib/brand';
import { useEvents } from '../lib/events';
import { pushConfigured } from '../lib/push';

export default function AboutPage() {
  const { feed } = useEvents();
  const brand = useBrand();
  return (
    <div className="stack">
      <section className="card pad prose" id="settings">
        <h2>Settings</h2>
        <div className="setting">
          <img src={brandFor(true).icon} alt="" width={44} height={44} />
          <div className="setting-text">
            <h3 id="smellington-label">Smellington mode</h3>
            <p className="muted small" data-smellington="keep">
              Swaps the barn for a cow and turns every “Ellington” in the app into “Smellington”. For anyone who knows what Ellington smells like in
              spring.
            </p>
          </div>
          <button
            role="switch"
            aria-checked={brand.smellington}
            aria-labelledby="smellington-label"
            className={`switch${brand.smellington ? ' on' : ''}`}
            onClick={() => setSmellington(!brand.smellington)}
          >
            <span />
          </button>
        </div>
        <p className="muted small">
          Already added the app to your home screen? Your phone keeps the icon and name it had when you added it. To change them there, remove the app
          from your home screen and add it again.
        </p>
      </section>

      <NotificationSettings />

      <section className="card pad prose">
        <h2>About {brand.name}</h2>
        <p>
          {brand.name} gathers what’s happening around Ellington, Connecticut — library programs, school events, public meetings, trails, town
          contacts and a little local history — into one place you can keep on your phone’s home screen.
        </p>
        <p>
          This is a community project. <strong>It isn’t run by the Town of Ellington</strong>, and the official versions of all records, schedules and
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
          <li>Town news: the Town of Ellington’s “Alerts, News and Events” page.</li>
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
          There are no accounts and no tracking. Your Explore stamps and quiz score are saved only in this browser. When you check in on Explore or sort
          Outdoors by distance, your location is used on your device only. It is never sent anywhere or saved.
        </p>
        <p>
          The forecast comes straight from the National Weather Service, and town news pictures load from the Town website’s image service. Like any
          website, those services see your device’s internet address. Nothing else about you is sent.
        </p>
        {pushConfigured && (
          <p>
            Notifications are off unless you turn them on. If you do, the topics you chose and your browser’s push address (an address and
            encryption keys your browser’s push service — Apple, Google or Mozilla — gives this app, not your name or phone number) are stored
            by {brand.name}’s notification service, which runs on Cloudflare. Messages are delivered through your browser’s push service.
            Turning every switch off deletes what was stored.
          </p>
        )}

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
