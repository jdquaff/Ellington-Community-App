import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { directionsUrl, PLACE_GROUPS, PLACES, placeOfTheDay, type Place } from '../data/places';
import { currentPosition, describeDistance, metersBetween, type LatLon } from '../lib/geo';

function PlaceCard({ p, pick, distance }: { p: Place; pick: boolean; distance?: number }) {
  return (
    <article id={p.id} className="card place">
      <h3>
        {p.name}
        {pick && <span className="badge">Today’s pick</span>}
      </h3>
      <div className="chips">
        {distance !== undefined && (
          <span className="chip chip-distance">
            <Icon name="locate" size={14} /> {describeDistance(distance)}
          </span>
        )}
        {p.facts.map((f) => (
          <span key={f} className="chip">
            {f}
          </span>
        ))}
      </div>
      <p>{p.summary}</p>
      {p.parking && (
        <p className="muted small">
          <strong>Parking:</strong> {p.parking}
        </p>
      )}
      <div className="actions">
        <a className="btn" href={directionsUrl(p)} target="_blank" rel="noreferrer">
          <Icon name="directions" size={18} /> Directions
        </a>
        {p.map && (
          <a className="btn btn-quiet" href={p.map} target="_blank" rel="noreferrer">
            <Icon name="map" size={18} /> Trail map
          </a>
        )}
        {p.web && (
          <a className="btn btn-quiet" href={p.web} target="_blank" rel="noreferrer">
            <Icon name="external" size={18} /> Website
          </a>
        )}
      </div>
    </article>
  );
}

export default function OutdoorsPage() {
  const { hash } = useLocation();
  const spot = placeOfTheDay();
  // The position lives only in this component's state: never sent or saved.
  const [here, setHere] = useState<LatLon | null>(null);
  const [locating, setLocating] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    if (!hash) return;
    const el = document.getElementById(hash.slice(1));
    if (el) {
      el.scrollIntoView({ block: 'start' });
      el.classList.add('flash');
    }
  }, [hash]);

  const sortByDistance = () => {
    setLocating(true);
    setProblem(null);
    currentPosition().then(
      (pos) => {
        setHere({ lat: pos.coords.latitude, lon: pos.coords.longitude });
        setLocating(false);
      },
      (err: Error) => {
        setProblem(`${err.message} Places are shown in their usual order.`);
        setLocating(false);
      },
    );
  };

  const nearest = here ? PLACES.map((p) => ({ p, d: metersBetween(here, p) })).sort((a, b) => a.d - b.d) : null;

  return (
    <div className="stack">
      <div className="near-bar">
        {nearest ? (
          <button className="btn btn-small btn-quiet" onClick={() => setHere(null)}>
            <Icon name="list" size={16} /> Show by type
          </button>
        ) : (
          <button className="btn btn-small" onClick={sortByDistance} disabled={locating}>
            <Icon name="locate" size={16} /> {locating ? 'Finding you…' : 'Sort by distance'}
          </button>
        )}
        {nearest && <span className="muted small">Nearest first, as the crow flies.</span>}
        {problem && (
          <p className="muted small near-problem" role="status">
            {problem}
          </p>
        )}
      </div>

      {nearest ? (
        <section className="stack-sm">
          {nearest.map(({ p, d }) => (
            <PlaceCard key={p.id} p={p} pick={p.id === spot.id} distance={d} />
          ))}
        </section>
      ) : (
        <>
          <div className="chips scroll-x">
            {PLACE_GROUPS.map((g) => (
              <a key={g.id} className="chip chip-btn" href={`#group-${g.id}`}>
                {g.title}
              </a>
            ))}
          </div>

          {PLACE_GROUPS.map((g) => (
            <section key={g.id} id={`group-${g.id}`} className="stack-sm">
              <header className="section-head">
                <h2>{g.title}</h2>
                <p className="muted">{g.blurb}</p>
              </header>
              {PLACES.filter((p) => p.group === g.id).map((p) => (
                <PlaceCard key={p.id} p={p} pick={p.id === spot.id} />
              ))}
            </section>
          ))}
        </>
      )}

      <p className="muted small center pad">
        Trail details come from the Northern Connecticut Land Trust, exploreCT and OpenStreetMap. Conditions change — check posted rules at the
        trailhead. Your location is only used on this device to sort the list.
      </p>
    </div>
  );
}
