// Town-level settings. Most of the app reads from here, so adapting it for
// another town starts with this file and the files in src/data/.
export const TOWN = {
  name: 'Ellington',
  state: 'Connecticut',
  appName: 'EllingtonHub',
  // Town Hall, 55 Main Street (used for weather and distances)
  lat: 41.90389,
  lon: -72.46756,
  timeZone: 'America/New_York',
  // National Weather Service grid for the coordinates above (office BOX = Boston/Norton).
  nwsGrid: 'BOX/28,72',
  townSite: 'https://www.ellington-ct.gov/',
  // Where residents can send corrections (a form, an email "mailto:" link or a
  // public issue tracker). Leave empty to hide the link on the About page.
  feedbackUrl: '',
  // Optional push notifications (see push/README.md). With either left empty,
  // the app shows no notification settings at all.
  pushApi: '' as string, // e.g. 'https://ellingtonhub-push.<account>.workers.dev'
  vapidPublicKey: '' as string,
} as const;
