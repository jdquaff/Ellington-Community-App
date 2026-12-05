// The six tiles on the home screen, in display order.
export const SECTIONS = [
  { path: '/calendar', title: 'Calendar', icon: 'calendar', color: 'var(--tile-calendar)' },
  { path: '/explore', title: 'Explore', icon: 'compass', color: 'var(--tile-explore)' },
  { path: '/town-hall', title: 'Town Hall', icon: 'landmark', color: 'var(--tile-town)' },
  { path: '/schools', title: 'Schools', icon: 'school', color: 'var(--tile-schools)' },
  { path: '/contacts', title: 'Contacts', icon: 'contacts', color: 'var(--tile-contacts)' },
  { path: '/outdoors', title: 'Outdoors', icon: 'trees', color: 'var(--tile-outdoors)' },
] as const;
