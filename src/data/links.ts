// Links into the Town of Ellington website (ellington-ct.gov), checked against
// the site's published page addresses in December 2026.
const T = 'https://www.ellington-ct.gov';

export type LinkItem = { title: string; href: string; detail?: string; icon?: string };

export const ONLINE_SERVICES: LinkItem[] = [
  { title: 'Pay taxes & sewer bills', detail: 'Real estate, motor vehicle, personal property', href: `${T}/departments-and-services/tax-revenue-collector/online-tax-payments`, icon: 'landmark' },
  { title: 'Land records', detail: 'Town Clerk', href: `${T}/departments-and-services/town-clerk/land-records`, icon: 'map' },
  { title: 'Town Clerk', detail: 'Licenses, vital records, elections', href: `${T}/departments-and-services/town-clerk`, icon: 'contacts' },
  { title: 'Building permits', detail: 'Building Department', href: `${T}/departments-and-services/building-department`, icon: 'home' },
  // Stand-in for in-app issue reporting, which would need someone at Town Hall to receive requests.
  { title: 'Report a problem or request a service', detail: 'Records, reports and service requests', href: `${T}/i-want-to/request-a-record-report-or-service`, icon: 'alert' },
  { title: 'Contact a department', href: `${T}/i-want-to/contact-a-department`, icon: 'phone' },
];

/** The Town's own social media accounts. Plain links: no embeds or third-party scripts. */
export const SOCIAL: LinkItem[] = [
  { title: 'Facebook', detail: '@townofellington', href: 'https://www.facebook.com/townofellington/', icon: 'facebook' },
  { title: 'Instagram', detail: '@townofellington', href: 'https://www.instagram.com/townofellington/', icon: 'instagram' },
  { title: 'X (Twitter)', detail: '@ellington_ct', href: 'https://twitter.com/ellington_ct', icon: 'x-social' },
];

export const JOBS: LinkItem[] = [
  { title: 'Town of Ellington jobs', detail: 'Job opportunities with the Town', href: `${T}/departments-and-services/human-resources/job-opportunities`, icon: 'landmark' },
  { title: 'Ellington Public Schools jobs', detail: 'Job openings (AppliTrack)', href: 'https://www.applitrack.com/ellington/onlineapp/', icon: 'school' },
];

/** Every post on the Town's news board (the app shows the latest few). */
export const TOWN_NEWS: LinkItem = { title: 'All town news', href: `${T}/our-community/news` };

/** Emergency alerts aren't sent by EllingtonHub; CT Alert (Everbridge) handles them. */
export const EMERGENCY_ALERTS: LinkItem = {
  title: 'Sign up for CT Alert',
  detail: 'Connecticut’s emergency notification system',
  href: 'https://portal.ct.gov/ctalert/common-elements/common-elements/sign-up-for-ct-alerts',
  icon: 'alert',
};

export const BOARDS: LinkItem[] = [
  { title: 'Board of Education', href: `${T}/government/board-of-education` },
  { title: 'Planning & Zoning Commission', href: `${T}/government/boards-commissions/planning-and-zoning-commission` },
  { title: 'Zoning Board of Appeals', href: `${T}/government/boards-commissions/zoning-board-of-appeals` },
  { title: 'Conservation Commission', href: `${T}/government/boards-commissions/assessment-appeals-ethics/conservation-commission` },
  { title: 'Board of Assessment Appeals', href: `${T}/government/boards-commissions/board-of-assessment-appeals` },
  { title: 'Economic Development Commission', href: `${T}/government/boards-commissions/economic-development-commission` },
  { title: 'Human Services Commission', href: `${T}/government/boards-commissions/human-services-commission` },
  { title: 'Library Board of Trustees', href: `${T}/government/boards-commissions/library-board-of-trustees` },
  { title: 'Parks & Recreation Commission', href: `${T}/government/boards-commissions/parks-and-recreation-commission` },
  { title: 'Trails Committee', href: `${T}/government/boards-commissions/trails-committee` },
  { title: 'Town Ordinance Committee', href: `${T}/government/boards-commissions/town-ordinance-committee` },
];

export const TOWN_INFO: LinkItem[] = [
  { title: 'Town policies & reports', href: `${T}/government/town-policies-reports` },
  { title: 'Budget: department information', href: `${T}/government/budget-process/general-government-department-information` },
  { title: 'Directions & maps', href: `${T}/our-community/directions-and-maps` },
  { title: 'Ellington history', href: `${T}/our-community/history` },
];

export const SCHOOL_LINKS: LinkItem[] = [
  { title: 'Ellington Public Schools', detail: 'District website', href: 'https://www.ellingtonpublicschools.org/', icon: 'school' },
  { title: 'All school calendars', href: 'https://www.ellingtonpublicschools.org/calendars', icon: 'calendar' },
  { title: 'Food service & menus', href: 'https://www.ellingtonpublicschools.org/food-service-program-home', icon: 'list' },
  { title: 'Board of Education', detail: 'Members, agendas and minutes', href: 'https://www.ellington-ct.gov/government/board-of-education', icon: 'landmark' },
];
