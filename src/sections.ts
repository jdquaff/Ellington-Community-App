import ROUTES from './routes.json';

/**
 * Every page except Home. Titles and descriptions live in routes.json so the
 * build (scripts/postbuild.mjs) can write a copy of the app shell for each
 * route with its own title and link preview.
 */
export type RoutePath = keyof typeof ROUTES;
export const ROUTE_LIST = (Object.keys(ROUTES) as RoutePath[]).map((path) => ({ path, ...ROUTES[path] }));

// The six tiles on the home screen, in display order.
const TILES = [
  { path: '/calendar', icon: 'calendar', color: 'var(--tile-calendar)' },
  { path: '/explore', icon: 'compass', color: 'var(--tile-explore)' },
  { path: '/town-hall', icon: 'landmark', color: 'var(--tile-town)' },
  { path: '/schools', icon: 'school', color: 'var(--tile-schools)' },
  { path: '/contacts', icon: 'contacts', color: 'var(--tile-contacts)' },
  { path: '/outdoors', icon: 'trees', color: 'var(--tile-outdoors)' },
] as const satisfies readonly { path: RoutePath; icon: string; color: string }[];

export const SECTIONS = TILES.map((t) => ({ ...t, title: ROUTES[t.path].title }));
