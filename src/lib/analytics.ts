/**
 * Anonymous visit counts with GoatCounter (https://www.goatcounter.com).
 *
 * The script tag in index.html has GoatCounter's automatic count turned off
 * ("no_onload"): it would count only the page the app was opened on, because
 * moving between sections doesn't reload the page. App.tsx calls countPage()
 * each time a page opens instead, the first one included.
 *
 * GoatCounter ignores localhost, so `npm run dev` doesn't add to the counts.
 */

type CountVars = { path: string; title: string; referrer?: string };

declare global {
  interface Window {
    goatcounter?: { count?: (vars: CountVars) => void };
  }
}

let firstPage = true;

export function countPage(path: string, title: string): void {
  // Only the first page keeps the site that linked here. Pages opened inside
  // the app send no referrer, so one visit from a link counts as one referral.
  const vars: CountVars = firstPage ? { path, title } : { path, title, referrer: '' };
  firstPage = false;

  const send = () => window.goatcounter?.count?.(vars);
  if (window.goatcounter?.count) send();
  // The script loads in the background, so the first page usually opens before it's ready.
  else document.querySelector('script[data-goatcounter]')?.addEventListener('load', send, { once: true });
}
