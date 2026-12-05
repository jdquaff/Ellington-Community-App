import { useState } from 'react';
import { Icon } from '../components/Icon';
import { BADGES, FIGURES, LANDMARKS, QUIZ, type Landmark } from '../data/explore';
import { directionsUrl } from '../data/places';
import { useStoredState } from '../lib/storage';

type Stamps = Record<string, string>; // landmark id -> ISO date of check-in

function metersBetween(aLat: number, aLon: number, bLat: number, bLon: number): number {
  const R = 6371e3;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(bLat - aLat);
  const dLon = toRad(bLon - aLon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function describeDistance(m: number): string {
  const miles = m / 1609.34;
  return miles < 0.2 ? `${Math.round(m * 3.281)} ft` : `${miles.toFixed(1)} mi`;
}

function dayNumber(d = new Date()) {
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
}

function FigureCard() {
  const n = dayNumber();
  const today = FIGURES[n % FIGURES.length];
  const next = [FIGURES[(n + 1) % FIGURES.length], FIGURES[(n + 2) % FIGURES.length]];
  return (
    <section className="card figure">
      <p className="eyebrow">Meet a neighbor from history</p>
      <h2>
        {today.name}
        {today.years && <span className="figure-years"> {today.years}</span>}
      </h2>
      <p>{today.story}</p>
      {today.link && (
        <a href={today.link} target="_blank" rel="noreferrer" className="link-more">
          Read more <Icon name="external" size={14} />
        </a>
      )}
      <p className="figure-next">
        <span>Tomorrow: {next[0].name}</span>
        <span>Then: {next[1].name}</span>
      </p>
    </section>
  );
}

function Passport({ stamps, setStamps }: { stamps: Stamps; setStamps: (s: Stamps) => void }) {
  const [status, setStatus] = useState<Record<string, string>>({});
  const count = LANDMARKS.filter((l) => stamps[l.id]).length;

  const checkIn = (l: Landmark) => {
    if (!('geolocation' in navigator)) {
      setStatus((s) => ({ ...s, [l.id]: 'Your device can’t share its location.' }));
      return;
    }
    setStatus((s) => ({ ...s, [l.id]: 'Finding you…' }));
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const d = metersBetween(pos.coords.latitude, pos.coords.longitude, l.lat, l.lon);
        // Allow for GPS error, but not more than 150 m of it.
        if (d <= l.radius + Math.min(pos.coords.accuracy, 150)) {
          setStamps({ ...stamps, [l.id]: new Date().toISOString() });
          setStatus((s) => ({ ...s, [l.id]: 'Stamped! Nice work.' }));
        } else {
          setStatus((s) => ({ ...s, [l.id]: `You’re about ${describeDistance(d)} away. Check in when you get there.` }));
        }
      },
      (err) =>
        setStatus((s) => ({
          ...s,
          [l.id]: err.code === err.PERMISSION_DENIED ? 'Location is turned off for this site. Allow it in your browser to check in.' : 'Couldn’t get your location. Try again outside.',
        })),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 },
    );
  };

  return (
    <section className="card">
      <div className="card-head">
        <h2>Ellington Passport</h2>
        <span className="progress-label">
          {count}/{LANDMARKS.length} stamps
        </span>
      </div>
      <div className="progress" aria-hidden="true">
        <span style={{ width: `${(count / LANDMARKS.length) * 100}%` }} />
      </div>
      <p className="muted small pad-sm">Visit a spot, tap “Check in”, and your phone’s location earns the stamp. Nothing leaves your device.</p>
      <ul className="passport">
        {LANDMARKS.map((l) => {
          const stamped = stamps[l.id];
          return (
            <li key={l.id} className={stamped ? 'stamped' : ''}>
              <span className={`stamp stamp-${l.kind}`} aria-hidden="true">
                <Icon name={stamped ? 'check' : l.kind === 'history' ? 'landmark' : 'trees'} size={22} />
              </span>
              <div className="passport-text">
                <strong>{l.name}</strong>
                <span className="small">{l.blurb}</span>
                {stamped && <span className="small stamped-on">Stamped {new Date(stamped).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>}
                {status[l.id] && !stamped && (
                  <span className="small status" role="status">
                    {status[l.id]}
                  </span>
                )}
                {!stamped && (
                  <div className="actions">
                    <button className="btn btn-small" onClick={() => checkIn(l)}>
                      <Icon name="locate" size={16} /> Check in
                    </button>
                    <a className="btn btn-small btn-quiet" href={directionsUrl({ directions: `${l.lat},${l.lon}` })} target="_blank" rel="noreferrer">
                      <Icon name="directions" size={16} /> Directions
                    </a>
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Quiz({ best, setBest }: { best: number; setBest: (n: number) => void }) {
  const [i, setI] = useState(-1); // -1 = not started
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);

  if (i === -1 || i >= QUIZ.length) {
    const finished = i >= QUIZ.length;
    return (
      <section className="card quiz">
        <div className="card-head">
          <h2>Town history quiz</h2>
          {best > 0 && <span className="progress-label">Best: {best}/{QUIZ.length}</span>}
        </div>
        {finished ? (
          <p className="quiz-result">
            You got <strong>{score}</strong> of {QUIZ.length}.{' '}
            {score === QUIZ.length ? 'A perfect score — you know your town!' : score >= 5 ? 'Nicely done.' : 'Visit the Nellie McKnight Museum and try again!'}
          </p>
        ) : (
          <p className="muted">{QUIZ.length} questions about Ellington’s past. How well do you know your town?</p>
        )}
        <button
          className="btn"
          onClick={() => {
            setI(0);
            setScore(0);
            setPicked(null);
          }}
        >
          <Icon name="quiz" size={18} /> {finished ? 'Play again' : 'Start the quiz'}
        </button>
      </section>
    );
  }

  const q = QUIZ[i];
  const answered = picked !== null;
  return (
    <section className="card quiz">
      <div className="card-head">
        <h2>Question {i + 1} of {QUIZ.length}</h2>
        <span className="progress-label">Score {score}</span>
      </div>
      <p className="quiz-q">{q.q}</p>
      <div className="quiz-options">
        {q.options.map((o, k) => (
          <button
            key={o}
            disabled={answered}
            className={`quiz-opt${answered && k === q.answer ? ' right' : ''}${answered && k === picked && k !== q.answer ? ' wrong' : ''}`}
            onClick={() => {
              setPicked(k);
              if (k === q.answer) setScore((s) => s + 1);
            }}
          >
            {o}
          </button>
        ))}
      </div>
      {answered && (
        <>
          <p className="quiz-why">{q.why}</p>
          <button
            className="btn"
            onClick={() => {
              const next = i + 1;
              if (next >= QUIZ.length) setBest(Math.max(best, score));
              setI(next);
              setPicked(null);
            }}
          >
            {i + 1 < QUIZ.length ? 'Next question' : 'See my score'}
          </button>
        </>
      )}
    </section>
  );
}

export default function ExplorePage() {
  const [stamps, setStamps, resetStamps] = useStoredState<Stamps>('stamps', {});
  const [best, setBest, resetBest] = useStoredState<number>('quiz-best', 0);
  const stampSet = new Set(Object.keys(stamps));

  return (
    <div className="stack">
      <FigureCard />
      <Passport stamps={stamps} setStamps={setStamps} />
      <Quiz best={best} setBest={setBest} />
      <section className="card">
        <h2 className="card-title">Badges</h2>
        <ul className="badges">
          {BADGES.map((b) => {
            const earned = b.test(stampSet, best);
            return (
              <li key={b.id} className={earned ? 'earned' : ''}>
                <span className="badge-medal" aria-hidden="true">
                  <Icon name="award" size={28} strokeWidth={1.6} />
                </span>
                <strong>{b.name}</strong>
                <span className="small muted">{earned ? 'Earned!' : b.desc}</span>
              </li>
            );
          })}
        </ul>
      </section>
      <button
        className="link-btn muted small center"
        onClick={() => {
          if (confirm('Clear your stamps and quiz score on this device?')) {
            resetStamps();
            resetBest();
          }
        }}
      >
        Reset my progress
      </button>
    </div>
  );
}
