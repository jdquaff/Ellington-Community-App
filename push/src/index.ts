// EllingtonHub push service (Cloudflare Worker + KV).
//
//   POST /subscribe    { subscription, topics[] }   from the app
//   POST /unsubscribe  { endpoint }                 from the app
//   POST /send         { topic, title, body, url, id? }  with the X-Push-Secret header
//   cron, every 15 minutes: new National Weather Service alerts → "weather" topic
//
// What's stored: each browser's push subscription (its push-service endpoint
// and encryption keys) and the topics it chose, keyed by a hash of the
// endpoint. Nothing else: no IP addresses, no user agents, no logs of either.

import { buildPushPayload, type PushSubscription } from '@block65/webcrypto-web-push';

export interface Env {
  SUBS: KVNamespace;
  /** Optional binding to this same Worker, used to split large sends (see deliver). */
  SELF?: Fetcher;
  /** VAPID key pair (npm run vapid-keys). The public key also goes in the app's config. */
  VAPID_PUBLIC_KEY: string;
  VAPID_PRIVATE_KEY: string;
  /** mailto: or https: contact for push services, e.g. "https://jdquaff.github.io/EllingtonHub/" */
  VAPID_SUBJECT: string;
  /** Shared secret for POST /send (X-Push-Secret header). */
  SEND_SECRET: string;
  /** Comma-separated origins allowed to subscribe, e.g. "https://jdquaff.github.io" */
  ALLOWED_ORIGINS: string;
  /** The app's address; weather notifications open it. */
  APP_URL: string;
  /** "lat,lon" for NWS alerts */
  WEATHER_POINT: string;
  /** Pushes per Worker invocation (Free plan: 50 outgoing requests each). Default 40. */
  BATCH_SIZE?: string;
}

export const TOPICS = ['meetings', 'closures', 'weather', 'news'] as const;
export type Topic = (typeof TOPICS)[number];
const isTopic = (t: unknown): t is Topic => typeof t === 'string' && (TOPICS as readonly string[]).includes(t);

/** How long a push service should keep trying to deliver, and how urgently. */
const DELIVERY: Record<Topic, { ttl: number; urgency: 'normal' | 'high' }> = {
  meetings: { ttl: 12 * 3600, urgency: 'normal' },
  closures: { ttl: 24 * 3600, urgency: 'normal' },
  weather: { ttl: 6 * 3600, urgency: 'high' },
  news: { ttl: 24 * 3600, urgency: 'normal' },
};

export type Message = { topic: Topic; title: string; body: string; url: string };
type Stored = { subscription: PushSubscription; topics: Topic[] };

const SUB_PREFIX = 'sub:';
const SENT_TTL = 7 * 24 * 3600; // remember /send ids for a week
const WEATHER_TTL = 48 * 3600; // remember NWS alert ids for 48 hours
const MAX_BODY = 4096; // /subscribe, /unsubscribe
const MAX_INTERNAL_BODY = 256 * 1024; // /send, /deliver

// ---------------------------------------------------------------- helpers

function json(data: unknown, status = 200, headers: HeadersInit = {}): Response {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', ...headers } });
}

async function sha256(s: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function readJson(req: Request, max = MAX_BODY): Promise<unknown> {
  const text = await req.text();
  if (text.length > max) throw new Error('request too large');
  return JSON.parse(text);
}

function timingSafeEqual(a: string, b: string): boolean {
  const x = new TextEncoder().encode(a);
  const y = new TextEncoder().encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

function corsHeaders(req: Request, env: Env): Record<string, string> {
  const origin = req.headers.get('Origin') ?? '';
  const allowed = env.ALLOWED_ORIGINS.split(',').map((o) => o.trim());
  if (!allowed.includes(origin)) return {};
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

// In-memory rate limit for /subscribe and /unsubscribe, per IP, per Worker
// instance. The address is only a key in this map; it is never stored or logged.
const RATE = { max: 20, windowMs: 10 * 60e3 };
const hits = new Map<string, { n: number; reset: number }>();
export function rateLimited(ip: string, now = Date.now()): boolean {
  if (hits.size > 10_000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
  const h = hits.get(ip);
  if (!h || h.reset < now) {
    hits.set(ip, { n: 1, reset: now + RATE.windowMs });
    return false;
  }
  h.n++;
  return h.n > RATE.max;
}

function validSubscription(s: unknown): PushSubscription | null {
  if (!s || typeof s !== 'object') return null;
  const { endpoint, keys } = s as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } };
  if (typeof endpoint !== 'string' || endpoint.length > 800) return null;
  try {
    if (new URL(endpoint).protocol !== 'https:') return null;
  } catch {
    return null;
  }
  const b64 = /^[A-Za-z0-9_-]+=*$/;
  if (typeof keys?.p256dh !== 'string' || keys.p256dh.length > 120 || !b64.test(keys.p256dh)) return null;
  if (typeof keys?.auth !== 'string' || keys.auth.length > 40 || !b64.test(keys.auth)) return null;
  return { endpoint, expirationTime: null, keys: { p256dh: keys.p256dh, auth: keys.auth } };
}

// ---------------------------------------------------------------- subscribers

async function subscribe(body: unknown, env: Env): Promise<Response> {
  const { subscription, topics } = (body ?? {}) as { subscription?: unknown; topics?: unknown };
  const sub = validSubscription(subscription);
  if (!sub || !Array.isArray(topics) || !topics.every(isTopic)) return json({ error: 'invalid subscription or topics' }, 400);
  const key = SUB_PREFIX + (await sha256(sub.endpoint));
  const chosen = [...new Set(topics)];
  if (!chosen.length) {
    await env.SUBS.delete(key);
    return new Response(null, { status: 204 });
  }
  const stored: Stored = { subscription: sub, topics: chosen };
  const value = JSON.stringify(stored);
  // The record also goes in the key's metadata (when it fits in KV's 1 KB) so
  // a send can read every subscriber with list() alone.
  await env.SUBS.put(key, value, value.length <= 1000 ? { metadata: stored } : {});
  return new Response(null, { status: 204 });
}

async function unsubscribe(body: unknown, env: Env): Promise<Response> {
  const endpoint = (body as { endpoint?: unknown } | null)?.endpoint;
  if (typeof endpoint !== 'string' || !endpoint) return json({ error: 'endpoint required' }, 400);
  await env.SUBS.delete(SUB_PREFIX + (await sha256(endpoint)));
  return new Response(null, { status: 204 });
}

async function subscribersOf(topic: Topic, env: Env): Promise<Stored[]> {
  const out: Stored[] = [];
  let cursor: string | undefined;
  do {
    const page = await env.SUBS.list<Stored>({ prefix: SUB_PREFIX, cursor });
    for (const k of page.keys) {
      const rec = k.metadata ?? (await env.SUBS.get<Stored>(k.name, 'json'));
      if (rec?.topics.includes(topic)) out.push(rec);
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  return out;
}

// ---------------------------------------------------------------- sending

export type Result = { sent: number; removed: number; failed: number };

/** Sends one message to each subscription; deletes ones the push service says are gone. */
async function pushAll(subs: PushSubscription[], msg: Message, env: Env): Promise<Result> {
  const vapid = { subject: env.VAPID_SUBJECT, publicKey: env.VAPID_PUBLIC_KEY, privateKey: env.VAPID_PRIVATE_KEY };
  const result: Result = { sent: 0, removed: 0, failed: 0 };
  await Promise.all(
    subs.map(async (sub) => {
      try {
        const payload = await buildPushPayload({ data: msg, options: DELIVERY[msg.topic] }, sub, vapid);
        const res = await fetch(sub.endpoint, payload);
        if (res.ok) result.sent++;
        else if (res.status === 404 || res.status === 410) {
          await env.SUBS.delete(SUB_PREFIX + (await sha256(sub.endpoint)));
          result.removed++;
        } else result.failed++;
      } catch {
        result.failed++;
      }
    }),
  );
  return result;
}

/**
 * Sends a message to every subscriber of its topic. Workers on the Free plan
 * may make only 50 outgoing requests per invocation, so subscribers are split
 * into batches (BATCH_SIZE, default 40). With more than one batch and the SELF
 * binding, each batch goes to /deliver on this Worker: a new invocation with
 * its own allowance. Without SELF, batches run here one after another, which
 * suits the Paid plan's higher limit.
 */
async function deliver(msg: Message, env: Env, ctx: ExecutionContext): Promise<Result & { subscribers: number; pending?: boolean }> {
  const subs = (await subscribersOf(msg.topic, env)).map((r) => r.subscription);
  const size = Math.max(1, Number(env.BATCH_SIZE) || 40);
  const batches: PushSubscription[][] = [];
  for (let i = 0; i < subs.length; i += size) batches.push(subs.slice(i, i + size));
  const total: Result = { sent: 0, removed: 0, failed: 0 };
  const add = (r: Result) => {
    total.sent += r.sent;
    total.removed += r.removed;
    total.failed += r.failed;
  };

  const self = env.SELF;
  if (batches.length <= 1 || !self) {
    for (const b of batches) add(await pushAll(b, msg, env));
    return { subscribers: subs.length, ...total };
  }
  const calls = batches.map((b) =>
    self
      .fetch('https://push.internal/deliver', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Push-Secret': env.SEND_SECRET },
        body: JSON.stringify({ msg, subs: b }),
      })
      .then(async (r) => (r.ok ? ((await r.json()) as Result) : { sent: 0, removed: 0, failed: b.length }))
      .catch(() => ({ sent: 0, removed: 0, failed: b.length })),
  );
  // Report the totals if the batches finish quickly; otherwise let them run on.
  const done = await Promise.race([Promise.all(calls), new Promise<null>((r) => setTimeout(() => r(null), 20e3))]);
  if (!done) {
    ctx.waitUntil(Promise.allSettled(calls));
    return { subscribers: subs.length, ...total, pending: true };
  }
  done.forEach(add);
  return { subscribers: subs.length, ...total };
}

function validMessage(body: unknown): Message | null {
  const { topic, title, body: text, url } = (body ?? {}) as Record<string, unknown>;
  if (!isTopic(topic) || typeof title !== 'string' || !title.trim() || typeof text !== 'string' || typeof url !== 'string') return null;
  try {
    if (new URL(url).protocol !== 'https:') return null;
  } catch {
    return null;
  }
  return { topic, title: title.slice(0, 120), body: text.slice(0, 300), url };
}

async function send(body: unknown, env: Env, ctx: ExecutionContext): Promise<Response> {
  const msg = validMessage(body);
  if (!msg) return json({ error: 'expected { topic, title, body, url } with a known topic and an https url' }, 400);
  // An optional id makes repeats harmless: a message id already sent this week is skipped.
  const id = (body as { id?: unknown }).id;
  if (typeof id === 'string' && id) {
    const key = `sent:${await sha256(id)}`;
    if (await env.SUBS.get(key)) return json({ skipped: 'already sent', id });
    await env.SUBS.put(key, '1', { expirationTtl: SENT_TTL });
  }
  return json(await deliver(msg, env, ctx));
}

// ---------------------------------------------------------------- weather

type NwsAlert = { properties: { id: string; event: string; headline?: string; status: string; messageType: string; ends?: string; expires?: string } };

/** Sends each new NWS alert for the town to the weather topic, once. */
export async function pollWeather(env: Env, ctx: ExecutionContext): Promise<number> {
  const res = await fetch(`https://api.weather.gov/alerts/active?point=${env.WEATHER_POINT}`, {
    headers: { Accept: 'application/geo+json', 'User-Agent': `EllingtonHub push notifications (${env.APP_URL})` },
  });
  if (!res.ok) throw new Error(`NWS alerts: HTTP ${res.status}`);
  const { features = [] } = (await res.json()) as { features?: NwsAlert[] };
  let sent = 0;
  for (const { properties: a } of features) {
    // New, real alerts only: updates and cancellations of an alert get new ids
    // but aren't new advisories.
    if (a.status !== 'Actual' || a.messageType !== 'Alert') continue;
    const key = `wx:${a.id}`.slice(0, 500);
    if (await env.SUBS.get(key)) continue;
    await env.SUBS.put(key, '1', { expirationTtl: WEATHER_TTL });
    await deliver({ topic: 'weather', title: a.event, body: a.headline ?? '', url: env.APP_URL }, env, ctx);
    sent++;
  }
  return sent;
}

// ---------------------------------------------------------------- entry points

export default {
  async fetch(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const { pathname } = new URL(req.url);
    const cors = corsHeaders(req, env);

    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (req.method === 'GET' && pathname === '/') return new Response('EllingtonHub push service\n');
    if (req.method !== 'POST') return json({ error: 'not found' }, 404);

    try {
      if (pathname === '/subscribe' || pathname === '/unsubscribe') {
        if (rateLimited(req.headers.get('CF-Connecting-IP') ?? 'unknown')) return json({ error: 'too many requests' }, 429, cors);
        const body = await readJson(req);
        const res = pathname === '/subscribe' ? await subscribe(body, env) : await unsubscribe(body, env);
        for (const [k, v] of Object.entries(cors)) res.headers.set(k, v);
        return res;
      }
      if (pathname === '/send' || pathname === '/deliver') {
        if (!env.SEND_SECRET || !timingSafeEqual(req.headers.get('X-Push-Secret') ?? '', env.SEND_SECRET)) return json({ error: 'forbidden' }, 403);
        const body = await readJson(req, MAX_INTERNAL_BODY);
        if (pathname === '/send') return await send(body, env, ctx);
        // One batch of a larger send, from deliver() through the SELF binding.
        const { msg, subs } = body as { msg: unknown; subs: unknown[] };
        const m = validMessage(msg);
        const list = Array.isArray(subs) ? subs.map(validSubscription).filter((s): s is PushSubscription => !!s) : [];
        if (!m) return json({ error: 'invalid message' }, 400);
        return json(await pushAll(list, m, env));
      }
    } catch (err) {
      return json({ error: err instanceof SyntaxError ? 'invalid JSON' : (err as Error).message }, 400, cors);
    }
    return json({ error: 'not found' }, 404, cors);
  },

  async scheduled(_event: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    try {
      const n = await pollWeather(env, ctx);
      if (n) console.log(`weather: sent ${n} new alert(s)`);
    } catch (err) {
      console.error(`weather: ${(err as Error).message}`);
    }
  },
} satisfies ExportedHandler<Env>;
