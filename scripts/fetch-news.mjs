// Town news: the "Alerts, News and Events" board on ellington-ct.gov, read
// from its Atom feed into public/data/news.json. Called by fetch-events.mjs.
//
// If the feed can't be read, the previous news.json is left as it was.

import { writeFile } from 'node:fs/promises';
import { cleanText, get } from './fetch-util.mjs';

export const NEWS_FEED = 'https://www.ellington-ct.gov/fs/post-manager/boards/3/posts/feed';
const MAX_ITEMS = 20;

// Undo XML escaping (the feed's HTML content arrives escaped once).
function xmlText(s = '') {
  const cdata = s.match(/^\s*<!\[CDATA\[([\s\S]*)\]\]>\s*$/);
  if (cdata) return cdata[1];
  return s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&amp;/g, '&');
}

const tag = (xml, name) => xml.match(new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)</${name}>`))?.[1];

export function parseAtom(xml) {
  if (!/<feed\b/.test(xml)) throw new Error('not an Atom feed');
  return [...xml.matchAll(/<entry\b[^>]*>([\s\S]*?)<\/entry>/g)].map(([, e]) => {
    const rawId = xmlText(tag(e, 'id') ?? '');
    const html = xmlText(tag(e, 'content') ?? tag(e, 'summary') ?? '');
    // Use the entry's own link as published. On this board a post's link can
    // name a different post than its title, so never build URLs from titles.
    const link = e.match(/<link\b[^>]*rel="alternate"[^>]*>/)?.[0] ?? e.match(/<link\b[^>]*>/)?.[0] ?? '';
    const image = html.match(/<img\b[^>]*\bsrc=["']([^"']+)["']/i)?.[1];
    return {
      id: rawId.match(/Post\/(\d+)/)?.[1] ?? rawId,
      title: cleanText(xmlText(tag(e, 'title') ?? ''), 200).replace(/\s+/g, ' '),
      published: new Date(tag(e, 'published') ?? tag(e, 'updated')).toISOString(),
      url: xmlText(link.match(/\bhref="([^"]*)"/)?.[1] ?? ''),
      ...(image && /^https:\/\//.test(image) ? { image } : {}),
      summary: cleanText(html, 200).replace(/\s+/g, ' '),
    };
  });
}

/** Fetches the feed and writes `outFile`. Returns false (and keeps the old file) on failure. */
export async function updateNews(outFile) {
  try {
    const xml = await (await get(NEWS_FEED, 'application/atom+xml')).text();
    const items = parseAtom(xml)
      .filter((n) => n.title && n.url && !Number.isNaN(Date.parse(n.published)))
      .sort((a, b) => b.published.localeCompare(a.published))
      .slice(0, MAX_ITEMS);
    if (!items.length) throw new Error('feed has no entries');
    await writeFile(outFile, JSON.stringify({ generatedAt: new Date().toISOString(), items }) + '\n');
    console.log(`✓ Town news: ${items.length} items`);
    return true;
  } catch (err) {
    console.warn(`✗ Town news: ${err.message} (kept the previous news.json)`);
    return false;
  }
}
