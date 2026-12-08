import { useEffect, useState } from 'react';
import { EMERGENCY_ALERTS } from '../data/links';
import { NOTIFICATION_TOPICS, type TopicId } from '../data/notifications';
import { useBrand } from '../lib/brand';
import { pushConfigured, pushSupport, savedTopics, subscribeTo, unsubscribeAll } from '../lib/push';

const BLOCKED = 'Notifications are blocked for this site. You can allow them in your browser’s settings, then come back here.';

/** One switch per notification topic. Hidden unless a push service is configured. */
export function NotificationSettings() {
  const brand = useBrand();
  const [support] = useState(() => (pushConfigured ? pushSupport() : 'unsupported'));
  const [reg, setReg] = useState<ServiceWorkerRegistration | null>(null);
  const [sub, setSub] = useState<PushSubscription | null>(null);
  const [topics, setTopics] = useState<TopicId[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (support !== 'ok') return;
    let live = true;
    navigator.serviceWorker.ready
      .then(async (r) => {
        const s = await r.pushManager.getSubscription();
        if (!live) return;
        setReg(r);
        setSub(s);
        setTopics(s ? savedTopics() : []);
      })
      .catch(() => live && setMessage('Notifications aren’t available right now.'));
    return () => {
      live = false;
    };
  }, [support]);

  if (!pushConfigured) return null;

  const toggle = (id: TopicId) => {
    if (!reg || busy) return;
    const next = topics.includes(id) ? topics.filter((t) => t !== id) : [...topics, id];
    setBusy(true);
    setMessage(null);
    // subscribeTo calls pushManager.subscribe() straight away when needed, so it stays inside this tap.
    const work = next.length ? subscribeTo(reg, sub, next).then(setSub) : unsubscribeAll(sub).then(() => setSub(null));
    work
      .then(
        () => setTopics(next),
        (err: Error) => setMessage(Notification.permission === 'denied' ? BLOCKED : `Couldn’t change notifications. ${err.message}`),
      )
      .finally(() => setBusy(false));
  };

  return (
    <section className="card pad prose" id="notifications">
      <h2>Notifications</h2>
      {support === 'ios-home-screen' ? (
        <p>
          On iPhone and iPad, notifications work once {brand.name} is on your Home Screen. In Safari, tap Share, then “Add to Home Screen”, and open
          the app from there to turn them on.
        </p>
      ) : support === 'blocked' ? (
        <p>{BLOCKED}</p>
      ) : support === 'unsupported' ? (
        <p>This browser can’t receive notifications from websites.</p>
      ) : (
        <>
          <p className="muted small">Choose what you’d like to hear about. Turn them all off to stop notifications and delete your sign-up.</p>
          {NOTIFICATION_TOPICS.map((t) => {
            const on = topics.includes(t.id);
            return (
              <div className="setting setting-plain" key={t.id}>
                <div className="setting-text">
                  <h3 id={`topic-${t.id}`}>{t.title}</h3>
                  <p className="muted small">{t.detail}</p>
                </div>
                <button
                  role="switch"
                  aria-checked={on}
                  aria-labelledby={`topic-${t.id}`}
                  className={`switch${on ? ' on' : ''}`}
                  disabled={!reg || busy}
                  onClick={() => toggle(t.id)}
                >
                  <span />
                </button>
              </div>
            );
          })}
          {message && (
            <p className="small notify-message" role="status">
              {message}
            </p>
          )}
        </>
      )}
      <p className="small">
        {brand.name} doesn’t send emergency alerts. For those,{' '}
        <a href={EMERGENCY_ALERTS.href} target="_blank" rel="noreferrer">
          sign up for CT Alert
        </a>
        , Connecticut’s emergency notification system.
      </p>
    </section>
  );
}
