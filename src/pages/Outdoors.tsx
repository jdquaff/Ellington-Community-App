import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { directionsUrl, PLACE_GROUPS, PLACES, placeOfTheDay } from '../data/places';

export default function OutdoorsPage() {
  const { hash } = useLocation();
  const spot = placeOfTheDay();

  useEffect(() => {
    if (!hash) return;
    const el = document.getElementById(hash.slice(1));
    if (el) {
      el.scrollIntoView({ block: 'start' });
      el.classList.add('flash');
    }
  }, [hash]);

  return (
    <div className="stack">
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
            <article key={p.id} id={p.id} className="card place">
              <h3>
                {p.name}
                {p.id === spot.id && <span className="badge">Today’s pick</span>}
              </h3>
              <div className="chips">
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
          ))}
        </section>
      ))}

      <p className="muted small center pad">
        Trail details come from the Northern Connecticut Land Trust, exploreCT and OpenStreetMap. Conditions change — check posted rules at the
        trailhead.
      </p>
    </div>
  );
}
