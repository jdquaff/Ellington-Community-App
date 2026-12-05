// "Ellington Passport": landmarks you can check in at, people from local
// history, and a short quiz. Facts come from the Ellington Historical Society,
// the Northern Connecticut Land Trust, connecticuthistory.org and the
// Historical Marker Database (December 2026).

export type Landmark = {
  id: string;
  name: string;
  kind: 'history' | 'outdoors';
  lat: number;
  lon: number;
  /** Check-in radius in meters */
  radius: number;
  blurb: string;
  address?: string;
};

export const LANDMARKS: Landmark[] = [
  {
    id: 'town-hall',
    name: 'Ellington Town Hall',
    kind: 'history',
    lat: 41.90389,
    lon: -72.46756,
    radius: 200,
    address: '55 Main St',
    blurb: 'Ellington’s Town Hall on Main Street dates from 1915. Most town offices are here.',
  },
  {
    id: 'mcknight',
    name: 'Nellie McKnight Museum',
    kind: 'history',
    lat: 41.90353,
    lon: -72.46899,
    radius: 200,
    address: '70 Main St',
    blurb:
      'A Federal-style house built in 1812 by the Sexton family, in the Ellington Center Historic District (National Register of Historic Places). Nellie McKnight left it to the Ellington Historical Society, which runs it as a museum.',
  },
  {
    id: 'library',
    name: 'Hall Memorial Library',
    kind: 'history',
    lat: 41.90404,
    lon: -72.47256,
    radius: 200,
    address: '93 Main St',
    blurb: 'Ellington’s public library. Nellie McKnight was its librarian for nearly four decades.',
  },
  {
    id: 'arbor-park',
    name: 'Arbor Park',
    kind: 'outdoors',
    lat: 41.90326,
    lon: -72.46464,
    radius: 300,
    blurb: 'The town park by the Parks & Recreation office on Arbor Way.',
  },
  {
    id: 'kimball',
    name: 'Kimball Forest',
    kind: 'outdoors',
    lat: 41.91378,
    lon: -72.4356,
    radius: 500,
    blurb: 'A 52-acre town forest with a quiet loop trail off Hopkins Road.',
  },
  {
    id: 'sandy-beach',
    name: 'Sandy Beach, Crystal Lake',
    kind: 'outdoors',
    lat: 41.93203,
    lon: -72.37027,
    radius: 400,
    blurb: 'The town beach on Crystal Lake, Ellington’s summer gathering spot.',
  },
  {
    id: 'boothroyd',
    name: 'Ernie Boothroyd Nature Preserve',
    kind: 'outdoors',
    lat: 41.9385,
    lon: -72.33195,
    radius: 600,
    blurb: 'A land trust preserve in the Ellington panhandle, next to Nye-Holman State Forest.',
  },
];

export type Figure = { name: string; years?: string; story: string; link?: string };

export const FIGURES: Figure[] = [
  {
    name: 'Nellie McKnight',
    years: '1894–1981',
    story:
      'Born on her father’s farm at Sadds Mill and Muddy Brook roads, Nellie graduated from Mount Holyoke in 1917 and taught school until 1929, when she came home to run Hall Memorial Library until 1967. Generations of Center School children walked to the library to hear her stories. She left her Main Street home to the Historical Society as a museum.',
    link: 'https://ellingtonhistsoc.org/nellie-mcknight-museum',
  },
  {
    name: 'Daniel Halladay',
    years: '1826–1916',
    story:
      'An Ellington machinist who patented Halladay’s Self-Governing Windmill on August 29, 1854 — the first commercially successful windmill of its kind, which turned itself to face the wind and went on to pump water across the American West.',
  },
  {
    name: 'Ernie Boothroyd',
    years: '1944–2005',
    story:
      'A lifelong Ellington resident and Ellington High graduate who served in the Army in Vietnam, sat on town commissions, volunteered with the Ellington Fire Department and Ambulance, and led the Northern Connecticut Land Trust. The nature preserve in the Ellington panhandle carries his name.',
    link: 'https://northernctlandtrust.org/properties/ellington/',
  },
  {
    name: 'Ebenezer Nash',
    story:
      'Represented Ellington at Connecticut’s 1788 convention that voted on ratifying the United States Constitution — just two years after Ellington became a town.',
  },
];

export type Question = { q: string; options: string[]; answer: number; why: string };

export const QUIZ: Question[] = [
  {
    q: 'In what year was Ellington incorporated as a town?',
    options: ['1671', '1768', '1786', '1915'],
    answer: 2,
    why: 'Ellington was set off from East Windsor and incorporated in 1786.',
  },
  {
    q: 'Ellington was originally part of which town?',
    options: ['Somers', 'East Windsor', 'Vernon', 'Tolland'],
    answer: 1,
    why: 'Before 1786 Ellington was part of East Windsor, itself set off from Windsor in 1768.',
  },
  {
    q: 'The Nellie McKnight Museum on Main Street was built in…',
    options: ['1750', '1812', '1850', '1922'],
    answer: 1,
    why: 'The Sexton family built the Federal-style house in 1812. The McKnights bought it in 1922.',
  },
  {
    q: 'Nellie McKnight ran Hall Memorial Library from 1929 until…',
    options: ['1945', '1958', '1967', '1981'],
    answer: 2,
    why: 'She retired as librarian in 1967 after nearly four decades.',
  },
  {
    q: 'Daniel Halladay’s 1854 patent was for a self-governing…',
    options: ['Plow', 'Windmill', 'Milking machine', 'Water wheel'],
    answer: 1,
    why: 'Halladay’s Self-Governing Windmill turned itself into the wind.',
  },
  {
    q: 'What is being bred in the one-acre orchard at the land trust’s Swann Farm?',
    options: ['Blight-resistant American chestnuts', 'Heirloom apples', 'Sugar maples', 'Highbush blueberries'],
    answer: 0,
    why: 'It is part of a national program to bring the American chestnut back to eastern forests.',
  },
  {
    q: 'About how many people lived in Ellington at the 2020 census?',
    options: ['6,400', '11,200', '16,400', '24,800'],
    answer: 2,
    why: 'The 2020 census counted 16,426 residents.',
  },
];

export const BADGES: { id: string; name: string; desc: string; test: (stamps: Set<string>, quizBest: number) => boolean }[] = [
  { id: 'first', name: 'First Stamp', desc: 'Check in anywhere', test: (s) => s.size >= 1 },
  {
    id: 'main-street',
    name: 'Main Street Stroller',
    desc: 'Town Hall, the museum and the library',
    test: (s) => ['town-hall', 'mcknight', 'library'].every((id) => s.has(id)),
  },
  {
    id: 'outdoors',
    name: 'Trail Tamer',
    desc: 'Check in at three outdoor spots',
    test: (s) => LANDMARKS.filter((l) => l.kind === 'outdoors' && s.has(l.id)).length >= 3,
  },
  { id: 'scholar', name: 'Town Historian', desc: 'Score 6+ on the history quiz', test: (_s, best) => best >= 6 },
  { id: 'all', name: 'Ellington Explorer', desc: 'Collect every stamp', test: (s) => LANDMARKS.every((l) => s.has(l.id)) },
];
