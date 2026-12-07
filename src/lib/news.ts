import { useEffect, useState } from 'react';
import { dayKey, formatDay } from './dates';

/** A post from the Town's "Alerts, News and Events" board (scripts/fetch-news.mjs). */
export type NewsItem = {
  id: string;
  title: string;
  /** ISO instant */
  published: string;
  /** The post on ellington-ct.gov */
  url: string;
  image?: string;
  /** Plain text, about 200 characters */
  summary: string;
};

export type NewsFeed = { generatedAt: string; items: NewsItem[] };

let cache: Promise<NewsFeed> | null = null;

export function loadNews(): Promise<NewsFeed> {
  cache ??= fetch(`${import.meta.env.BASE_URL}data/news.json`, { cache: 'no-cache' }).then((r) => {
    if (!r.ok) throw new Error(`News unavailable (${r.status})`);
    return r.json() as Promise<NewsFeed>;
  });
  cache.catch(() => (cache = null));
  return cache;
}

export function useNews() {
  const [state, setState] = useState<{ feed?: NewsFeed; error?: string }>({});
  useEffect(() => {
    let live = true;
    loadNews().then(
      (feed) => live && setState({ feed }),
      (e: Error) => live && setState({ error: e.message }),
    );
    return () => {
      live = false;
    };
  }, []);
  return state;
}

/**
 * Posts about job openings. "Hiring of …" posts announce someone the Town has
 * hired, so they don't count.
 */
export const isJobPost = (n: NewsItem) => /\b(hiring|jobs?|positions?|vacanc(y|ies)|employment)\b/i.test(n.title) && !/\bhiring of\b/i.test(n.title);

/** Whether an item was published within the last `days` days. */
export const isFresh = (n: NewsItem, days = 7) => Date.now() - Date.parse(n.published) < days * 864e5;

export const newsDate = (n: NewsItem) => formatDay(dayKey(new Date(n.published)), { month: 'short', day: 'numeric', year: 'numeric' });
