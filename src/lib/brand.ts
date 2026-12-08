import { useSyncExternalStore } from 'react';
import { setSmellify } from './smellify';
import { readJson, writeJson } from './storage';

/**
 * The app's name and icon. "Smellington mode" is an opt-in setting (on the
 * About page) that swaps the barn for a cow, the name for SmellingtonHub, and
 * every "Ellington" in the app for "Smellington" (see smellify.ts).
 */
export type Brand = { smellington: boolean; name: string; icon: string };

const BASE = import.meta.env.BASE_URL;
const KEY = 'smellington';
// Read by the service worker, which can't read localStorage, to rename push
// notifications too. Same cache as the push settings in push.ts.
const SETTINGS_CACHE = 'ellingtonhub-settings';
const listeners = new Set<() => void>();
let smellington = readJson<boolean>(KEY, false);

export function brandFor(on: boolean): Brand {
  return { smellington: on, name: on ? 'SmellingtonHub' : 'EllingtonHub', icon: `${BASE}icons/${on ? 'cow' : 'icon'}.svg` };
}

export function useBrand(): Brand {
  const on = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => smellington,
  );
  return brandFor(on);
}

export function setSmellington(on: boolean) {
  smellington = on;
  writeJson(KEY, on);
  applyBrandToDocument();
  listeners.forEach((cb) => cb());
}

function setAttr(selector: string, attr: string, value: string) {
  document.head.querySelector(selector)?.setAttribute(attr, value);
}

/**
 * Points the tab icon, home-screen icon, install manifest and app title at the
 * chosen brand (phones read these when the app is added to the home screen),
 * and starts or stops renaming Ellington on the page.
 */
export function applyBrandToDocument() {
  const on = smellington;
  const { name, icon } = brandFor(on);
  setAttr('link[rel="icon"]', 'href', icon);
  setAttr('link[rel="apple-touch-icon"]', 'href', `${BASE}icons/${on ? 'cow-' : ''}apple-touch-icon.png`);
  setAttr('link[rel="manifest"]', 'href', `${BASE}${on ? 'manifest-smellington' : 'manifest'}.webmanifest`);
  setAttr('meta[name="apple-mobile-web-app-title"]', 'content', name);
  setAttr('meta[name="application-name"]', 'content', name);
  setSmellify(on);
  shareWithServiceWorker(on);
}

async function shareWithServiceWorker(on: boolean) {
  try {
    const cache = await caches.open(SETTINGS_CACHE);
    if (on) await cache.put('smellington', new Response('true'));
    else await cache.delete('smellington');
  } catch {
    /* no Cache API: notifications just keep the real name */
  }
}
