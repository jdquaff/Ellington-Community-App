import { useEffect, useState } from 'react';

/** A Parks & Recreation program from the department's registration catalog. */
export type Program = {
  id: number;
  name: string;
  category: string | null;
  season: string | null;
  /** e.g. "Ages 6–13", "Grades Kindergarten - 5th", "Adults 18+" */
  ages: string;
  youth: boolean;
  location: string;
  /** The schedule as the department wrote it; may span several lines. */
  schedule: string;
  fee: string | null;
  firstDate: string | null;
  lastDate: string | null;
  status: string;
  statusKind: 'open' | 'limited' | 'full' | 'closed' | 'info';
  description: string;
  url: string;
};

export type ProgramFeed = { generatedAt: string; link: string; programs: Program[] };

let cache: Promise<ProgramFeed> | null = null;

export function loadPrograms(): Promise<ProgramFeed> {
  cache ??= fetch(`${import.meta.env.BASE_URL}data/programs.json`, { cache: 'no-cache' }).then((r) => {
    if (!r.ok) throw new Error(`Programs unavailable (${r.status})`);
    return r.json() as Promise<ProgramFeed>;
  });
  cache.catch(() => (cache = null));
  return cache;
}

export function usePrograms() {
  const [state, setState] = useState<{ feed?: ProgramFeed; error?: string }>({});
  useEffect(() => {
    let live = true;
    loadPrograms().then(
      (feed) => live && setState({ feed }),
      (e: Error) => live && setState({ error: e.message }),
    );
    return () => {
      live = false;
    };
  }, []);
  return state;
}

export const canRegister = (p: Program) => p.statusKind === 'open' || p.statusKind === 'limited';
