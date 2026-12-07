// Notification topics residents can turn on (About → Notifications). The ids
// match the push service (push/src/index.ts) and scripts/diff-notify.mjs.

export const NOTIFICATION_TOPICS = [
  { id: 'meetings', title: 'Meeting cancelled or changed', detail: 'Town boards, commissions and the Board of Education' },
  { id: 'closures', title: 'Town office closures', detail: 'Holidays and early closings on the Town calendar' },
  { id: 'weather', title: 'Weather advisories', detail: 'Watches, warnings and advisories from the National Weather Service' },
  { id: 'news', title: 'New town news', detail: 'Posts on the Town’s news page' },
] as const;

export type TopicId = (typeof NOTIFICATION_TOPICS)[number]['id'];
