// Opt-in push notifications. Talks to the push service at TOWN.pushApi.
// The browser's push subscription and the chosen topics are sent there; the
// topics are also kept on this device so the switches show the right state.

import { TOWN } from '../config';
import type { TopicId } from '../data/notifications';
import { readJson, writeJson } from './storage';

export const pushConfigured = Boolean(TOWN.pushApi && TOWN.vapidPublicKey);

/**
 * ok: switches can work. ios-home-screen: iPhone/iPad Safari, where web push
 * works only in an app added to the Home Screen. blocked: the person said no.
 */
export type PushSupport = 'ok' | 'ios-home-screen' | 'unsupported' | 'blocked';

export function pushSupport(): PushSupport {
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone = (navigator as Navigator & { standalone?: boolean }).standalone === true || matchMedia('(display-mode: standalone)').matches;
  if (ios && !standalone) return 'ios-home-screen';
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window) || import.meta.env.DEV) return 'unsupported';
  if (Notification.permission === 'denied') return 'blocked';
  return 'ok';
}

const TOPICS_KEY = 'push-topics';
// Read by the service worker when the browser replaces a subscription
// (pushsubscriptionchange), since it can't read localStorage.
const SETTINGS_CACHE = 'ellingtonhub-settings';

export const savedTopics = () => readJson<TopicId[]>(TOPICS_KEY, []);

async function remember(topics: TopicId[]) {
  writeJson(TOPICS_KEY, topics);
  try {
    const cache = await caches.open(SETTINGS_CACHE);
    if (topics.length) await cache.put('push', new Response(JSON.stringify({ api: TOWN.pushApi, vapidPublicKey: TOWN.vapidPublicKey, topics })));
    else await cache.delete('push');
  } catch {
    /* no Cache API: only matters if the browser rotates the subscription */
  }
}

async function post(path: string, body: unknown) {
  const res = await fetch(`${TOWN.pushApi}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error(`The notification service answered ${res.status}.`);
}

function keyBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const b64 = base64url.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

/**
 * Subscribes this browser to `topics`, asking permission the first time.
 * Pass the current subscription (or null) so that, when there is none,
 * subscribe() runs right away inside the tap: Safari requires that.
 */
export async function subscribeTo(reg: ServiceWorkerRegistration, current: PushSubscription | null, topics: TopicId[]): Promise<PushSubscription> {
  const sub = current ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(TOWN.vapidPublicKey) }));
  await post('/subscribe', { subscription: sub.toJSON(), topics });
  await remember(topics);
  return sub;
}

/** Deletes this browser's record on the push service and drops the subscription. */
export async function unsubscribeAll(sub: PushSubscription | null): Promise<void> {
  if (sub) {
    await post('/unsubscribe', { endpoint: sub.endpoint });
    await sub.unsubscribe();
  }
  await remember([]);
}
