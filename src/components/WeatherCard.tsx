import { useRef, useState } from 'react';
import { useWeather } from '../lib/weather';
import { Icon } from './Icon';
import { SkyIcon } from './SkyIcon';

export function WeatherCard() {
  const { weather, error } = useWeather();
  const [page, setPage] = useState(0);
  const track = useRef<HTMLDivElement>(null);

  const goTo = (i: number) => {
    const el = track.current;
    if (el) el.scrollTo({ left: i * el.clientWidth, behavior: 'smooth' });
  };

  if (!weather) {
    return (
      <section className="card weather" aria-label="Weather">
        <p className="muted center pad">{error ? 'Weather is unavailable right now.' : 'Loading the forecast…'}</p>
      </section>
    );
  }

  return (
    <>
      {weather.alerts.map((a) => (
        <details key={a.id} className={`alert alert-${a.severity.toLowerCase()}`}>
          <summary>
            <Icon name="alert" size={18} />
            <span>
              <strong>{a.event}</strong>
              {a.ends && (
                <span className="alert-until">
                  {' '}
                  until {new Date(a.ends).toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit' })}
                </span>
              )}
            </span>
          </summary>
          <p>{a.description}</p>
          <p className="muted small">National Weather Service</p>
        </details>
      ))}
      <section className="card weather" aria-label="Weather in Ellington">
        <div
          className="weather-track"
          ref={track}
          onScroll={(e) => {
            const el = e.currentTarget;
            setPage(Math.round(el.scrollLeft / el.clientWidth));
          }}
        >
          <div className="weather-page weather-slots">
            {weather.slots.map((s) => (
              <div key={s.label} className="slot" title={s.text}>
                <div className="slot-label">{s.label}</div>
                <div className="slot-temp">{s.temp}°</div>
                <SkyIcon sky={s.sky} title={s.text} />
                <div className="slot-pop">{s.pop}% rain</div>
              </div>
            ))}
          </div>
          <div className="weather-page weather-days">
            {weather.days.slice(0, 5).map((d) => (
              <div key={d.name} className="day" title={d.text}>
                <div className="slot-label">{d.name.replace(/ Night$/, '').replace(/^This Afternoon$/, 'Today')}</div>
                <SkyIcon sky={d.sky} size={36} title={d.text} />
                <div className="day-temps">
                  {d.high !== undefined && <strong>{d.high}°</strong>}
                  {d.low !== undefined && <span className="muted"> {d.low}°</span>}
                </div>
                <div className="slot-pop">{d.pop}%</div>
              </div>
            ))}
          </div>
        </div>
        <div className="dots" role="tablist" aria-label="Forecast pages">
          {['Next 24 hours', 'Next 5 days'].map((label, i) => (
            <button key={label} role="tab" aria-selected={page === i} aria-label={label} className={page === i ? 'dot on' : 'dot'} onClick={() => goTo(i)} />
          ))}
        </div>
      </section>
    </>
  );
}
