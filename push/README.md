# EllingtonHub push service

Optional. The app works without it; with it, residents can choose to get
notifications about:

| Topic | Sent when | Sent by |
|---|---|---|
| `meetings` | A public meeting is cancelled or changed | `scripts/diff-notify.mjs` in the deploy workflow |
| `closures` | A new town office closure is posted | `scripts/diff-notify.mjs` |
| `weather` | The National Weather Service issues a new alert for Ellington | this Worker, every 15 minutes |
| `news` | The Town posts news | `scripts/diff-notify.mjs` |

It doesn't send emergency alerts. The app points people to CT Alert, the
state's Everbridge-based system, for those.

It's a [Cloudflare Worker](https://developers.cloudflare.com/workers/) with a
KV namespace, which fits in Cloudflare's free plan.

## What it stores

For each browser that turns on a topic: the push subscription (the push
service's endpoint address and the browser's encryption keys) and the chosen
topics, keyed by a SHA-256 hash of the endpoint. Turning every topic off
deletes the record. Nothing else is stored or logged: no IP addresses, no user
agents. It also keeps the ids of messages already sent (7 days) and of weather
alerts already sent (48 hours), so nothing goes out twice.

`/subscribe` is rate-limited per IP address in memory only.

## API

| Request | Body | Notes |
|---|---|---|
| `POST /subscribe` | `{ subscription, topics: ["meetings", …] }` | From the app (CORS: `ALLOWED_ORIGINS`). An empty `topics` deletes the record. |
| `POST /unsubscribe` | `{ endpoint }` | From the app. |
| `POST /send` | `{ topic, title, body, url, id? }` | Needs the `X-Push-Secret` header. A repeated `id` is skipped. Returns `{ subscribers, sent, removed, failed }`. |

Subscriptions the push service reports as gone (HTTP 404 or 410) are deleted
during a send. Sends go out in batches of `BATCH_SIZE` (40), each in its own
Worker invocation through the `SELF` binding, to stay under the Free plan's
limit of 50 outgoing requests per invocation.

Messages are encrypted with `aes128gcm` (RFC 8291) and signed with VAPID
(RFC 8292) by
[`@block65/webcrypto-web-push`](https://github.com/block65/webcrypto-web-push),
which runs on the Workers runtime and is accepted by Apple's, Google's and
Mozilla's push services.

## Set it up

Requires a Cloudflare account and Node 20 or newer.

```bash
cd push
npm install
npx wrangler login
npx wrangler kv namespace create SUBS      # paste the id into wrangler.toml
npm run vapid-keys                          # prints a public and a private key
```

1. Put the **public** key in `wrangler.toml` (`VAPID_PUBLIC_KEY`).
2. Store the secrets:
   ```bash
   npx wrangler secret put VAPID_PRIVATE_KEY   # the private key
   npx wrangler secret put SEND_SECRET         # a long random string
   ```
3. Check `ALLOWED_ORIGINS`, `APP_URL` and `VAPID_SUBJECT` in `wrangler.toml`
   match where the app is served, then deploy:
   ```bash
   npm run deploy
   ```
4. In the app's `src/config.ts`, set `pushApi` to the Worker's address (for
   example `https://ellingtonhub-push.<account>.workers.dev`) and
   `vapidPublicKey` to the public key.
5. In the GitHub repository, add two Actions secrets: `PUSH_API` (the
   Worker's address) and `PUSH_SECRET` (the `SEND_SECRET` value).

Keep the VAPID keys once people have subscribed: a new key pair means every
browser has to subscribe again.

## Test a send

```bash
curl -X POST "$PUSH_API/send" \
  -H "X-Push-Secret: $PUSH_SECRET" -H "Content-Type: application/json" \
  -d '{"topic":"news","title":"Test","body":"Hello from EllingtonHub","url":"https://jdquaff.github.io/EllingtonHub/town-hall"}'
```

Local development: `npm run dev` runs the Worker with a local KV store. Put
`SEND_SECRET` and `VAPID_PRIVATE_KEY` in a `.dev.vars` file (it's ignored by
git).
