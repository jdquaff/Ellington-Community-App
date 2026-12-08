// Prints a new VAPID key pair for Web Push (RFC 8292), base64url-encoded:
// the public key as an uncompressed P-256 point, the private key as its
// 32-byte scalar. Run once; keep the private key secret.
const { publicKey, privateKey } = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const raw = Buffer.from(await crypto.subtle.exportKey('raw', publicKey)).toString('base64url');
const { d } = await crypto.subtle.exportKey('jwk', privateKey);
console.log(`VAPID_PUBLIC_KEY=${raw}`);
console.log(`VAPID_PRIVATE_KEY=${d}`);
console.log('\nPublic key: wrangler.toml [vars] and vapidPublicKey in the app\'s src/config.ts.');
console.log('Private key: npx wrangler secret put VAPID_PRIVATE_KEY');
