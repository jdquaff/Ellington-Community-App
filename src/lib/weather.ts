import { useEffect, useState } from 'react';
import { TOWN } from '../config';
import { readJson, writeJson } from './storage';

// Forecasts and alerts from the National Weather Service (api.weather.gov):
// free, no key, and allows browser requests.
const API = 'https://api.weather.gov';
const CACHE_MINUTES = 15;

export type Sky = 'sun' | 'moon' | 'partly-day' | 'partly-night' | 'cloud' | 'rain' | 'snow' | 'storm' | 'fog' | 'wind';

export type Slot = { label: string; temp: number; pop: number; sky: Sky; text: string };
export type DaySummary = { name: string; high?: number; low?: number; pop: number; sky: Sky; text: string };
export type Alert = { id: string; event: string; headline: string; severity: string; description: string; ends?: string };
export type Weather = { slots: Slot[]; days: DaySummary[]; alerts: Alert[]; fetchedAt: number };

type NwsPeriod = {
  name: string;
  startTime: string;
  endTime: string;
  isDaytime: boolean;
  temperature: number;
  probabilityOfPrecipitation: { value: number | null };
  shortForecast: string;
};

export function skyFor(text: string, isDay: boolean): Sky {
  const t = text.toLowerCase();
  if (/thunder|t-storm/.test(t)) return 'storm';
  if (/snow|sleet|flurr|ice|wintry/.test(t)) return 'snow';
  if (/rain|shower|drizzle/.test(t)) return 'rain';
  if (/fog|haze|smoke|mist/.test(t)) return 'fog';
  if (/wind|breez|blustery/.test(t) && !/cloud|sunny|clear/.test(t)) return 'wind';
  if (/mostly cloudy|cloudy|overcast/.test(t) && !/partly/.test(t)) return 'cloud';
  if (/partly|mostly sunny|mostly clear|few clouds/.test(t)) return isDay ? 'partly-day' : 'partly-night';
  return isDay ? 'sun' : 'moon';
}

async function getJson<T>(path: string): Promise<T> {
  const r = await fetch(`${API}${path}`, { headers: { Accept: 'application/geo+json' } });
  if (!r.ok) throw new Error(`Weather service error ${r.status}`);
  return r.json() as Promise<T>;
}

function pickAt(periods: NwsPeriod[], at: number): NwsPeriod | undefined {
  return periods.find((p) => Date.parse(p.startTime) <= at && at < Date.parse(p.endTime)) ?? periods.find((p) => Date.parse(p.endTime) > at);
}

async function fetchWeather(): Promise<Weather> {
  const [hourly, daily, alerts] = await Promise.all([
    getJson<{ properties: { periods: NwsPeriod[] } }>(`/gridpoints/${TOWN.nwsGrid}/forecast/hourly`),
    getJson<{ properties: { periods: NwsPeriod[] } }>(`/gridpoints/${TOWN.nwsGrid}/forecast`),
    getJson<{ features: { properties: Record<string, string> }[] }>(`/alerts/active?point=${TOWN.lat},${TOWN.lon}`).catch(() => ({ features: [] })),
  ]);

  const now = Date.now();
  const slots: Slot[] = [];
  for (const [label, hours] of [['Now', 0], ['In 4 hours', 4], ['In 12 hours', 12], ['Tomorrow', 24]] as const) {
    const p = pickAt(hourly.properties.periods, now + hours * 3600e3);
    if (p) slots.push({ label, temp: p.temperature, pop: p.probabilityOfPrecipitation.value ?? 0, sky: skyFor(p.shortForecast, p.isDaytime), text: p.shortForecast });
  }

  // Pair daytime + overnight periods into days.
  const days: DaySummary[] = [];
  for (const p of daily.properties.periods) {
    const pop = p.probabilityOfPrecipitation.value ?? 0;
    if (p.isDaytime) {
      days.push({ name: p.name, high: p.temperature, pop, sky: skyFor(p.shortForecast, true), text: p.shortForecast });
    } else if (days.length && days[days.length - 1].low === undefined) {
      const d = days[days.length - 1];
      d.low = p.temperature;
      d.pop = Math.max(d.pop, pop);
    } else {
      days.push({ name: p.name, low: p.temperature, pop, sky: skyFor(p.shortForecast, false), text: p.shortForecast });
    }
  }

  return {
    slots,
    days: days.slice(0, 7),
    alerts: alerts.features.map((f) => ({
      id: f.properties.id,
      event: f.properties.event,
      headline: f.properties.headline,
      severity: f.properties.severity,
      description: f.properties.description,
      ends: f.properties.ends || f.properties.expires,
    })),
    fetchedAt: now,
  };
}

export function useWeather() {
  const [state, setState] = useState<{ weather?: Weather; error?: string }>(() => {
    const cached = readJson<Weather | null>('weather', null);
    return cached ? { weather: cached } : {};
  });

  useEffect(() => {
    const cached = readJson<Weather | null>('weather', null);
    if (cached && Date.now() - cached.fetchedAt < CACHE_MINUTES * 60e3) return;
    let live = true;
    fetchWeather().then(
      (w) => {
        writeJson('weather', w);
        if (live) setState({ weather: w });
      },
      (e: Error) => live && setState((s) => ({ ...s, error: e.message })),
    );
    return () => {
      live = false;
    };
  }, []);

  return state;
}
