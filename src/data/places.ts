// Trails, preserves and parks in and around Ellington.
// Sources (December 2026): Northern Connecticut Land Trust property pages,
// exploreCT listings and OpenStreetMap. Trail lengths are approximate.
// Coordinates were looked up once in OpenStreetMap (Nominatim) in December
// 2026: the trailhead or parking address where there is one, otherwise the
// preserve itself. They're used for "Sort by distance" on the device; the app
// never geocodes at runtime.

export type Place = {
  id: string;
  name: string;
  group: 'town' | 'landtrust' | 'state' | 'water';
  summary: string;
  /** Short facts shown as chips, e.g. "1.1 mi loop", "Dogs on leash" */
  facts: string[];
  /** Where to send map directions: a street address or "lat,lon" */
  directions: string;
  /** Trailhead, parking or the place itself, for distance sorting */
  lat: number;
  lon: number;
  /** Parking hint shown under the summary */
  parking?: string;
  web?: string;
  map?: string;
};

export const PLACE_GROUPS: { id: Place['group']; title: string; blurb: string }[] = [
  { id: 'town', title: 'Town trails & parks', blurb: 'Town-owned open space looked after by the Ellington Trails Committee.' },
  { id: 'landtrust', title: 'Northern Connecticut Land Trust', blurb: 'Preserves and working farmland protected by the land trust.' },
  { id: 'state', title: 'State forests', blurb: 'Big woods on the east side of town and beyond.' },
  { id: 'water', title: 'On the water', blurb: 'Crystal Lake, in the northeast corner of town.' },
];

const TRAILS_COMMITTEE = 'https://www.ellington-ct.gov/government/boards-commissions/trails-committee';

export const PLACES: Place[] = [
  {
    id: 'batz',
    name: 'Batz Property',
    group: 'town',
    summary: 'A loop that climbs a ridge at the back of the property through town open space.',
    facts: ['1.1 mi loop', '45 acres', 'Easy–moderate', 'Dogs on leash'],
    directions: '97 Shenipsit St, Ellington, CT',
    lat: 41.88145,
    lon: -72.44033,
    parking: 'Small lot near 97 Shenipsit St',
    web: TRAILS_COMMITTEE,
  },
  {
    id: 'crystal-ridge',
    name: 'Crystal Ridge Trail',
    group: 'town',
    summary: 'A lollipop loop through 48 wooded acres near Crystal Lake.',
    facts: ['1.5 mi', '48 acres', 'Easy–moderate', 'Dogs on leash'],
    directions: '1 Crystal Ridge Dr, Ellington, CT',
    lat: 41.93037,
    lon: -72.36900,
    parking: 'Shoulder parking near 1 Crystal Ridge Dr',
    web: TRAILS_COMMITTEE,
  },
  {
    id: 'kimball',
    name: 'Kimball Forest',
    group: 'town',
    summary: 'A short, quiet loop through a 52-acre town forest off Hopkins Road.',
    facts: ['0.7 mi loop', '52 acres', 'Easy', 'Dogs on leash'],
    directions: '41.91378,-72.43560',
    lat: 41.91378,
    lon: -72.43560,
    parking: 'Shoulder parking near 39 Hopkins Rd',
    web: TRAILS_COMMITTEE,
  },
  {
    id: 'metcalf',
    name: 'Metcalf Nature Preserve',
    group: 'town',
    summary: 'A small neighborhood preserve with an easy loop — good for a quick walk.',
    facts: ['0.85 mi loop', '15.5 acres', 'Easy', 'Dogs on leash'],
    directions: '10 Cedarwood Dr, Ellington, CT',
    lat: 41.93661,
    lon: -72.46725,
    parking: 'Shoulder parking near 10 Cedarwood Dr',
    web: TRAILS_COMMITTEE,
  },
  {
    id: 'highland',
    name: 'Highland Trail',
    group: 'town',
    summary: 'About a mile of loop trail on 29 acres of town land.',
    facts: ['1 mi loop', '29 acres'],
    directions: 'Highland Trail, Ellington, CT',
    // "Highland Avenue Open Space" in OpenStreetMap
    lat: 41.89132,
    lon: -72.46004,
    web: TRAILS_COMMITTEE,
  },
  {
    id: 'arbor-park',
    name: 'Arbor Park',
    group: 'town',
    summary: 'The town park by the Parks & Recreation office on Arbor Way, close to the town center.',
    facts: ['Town center'],
    directions: '41.90326,-72.46464',
    lat: 41.90326,
    lon: -72.46464,
    web: 'https://parkrec.ellington-ct.gov/programs',
  },
  {
    id: 'boothroyd',
    name: 'Boothroyd & Bellante Preserves',
    group: 'landtrust',
    summary:
      'Two neighboring preserves in the far east of town. The orange-blazed Balanced Boulder Trail and blue-blazed Sitting Rock Trail wind through mountain laurel and highbush blueberry; listen for wood frogs at the vernal pool in early spring.',
    facts: ['~40 min hike', '94 acres together', 'Mountain laurel', 'Vernal pool'],
    directions: '41.93850,-72.33195',
    lat: 41.93850,
    lon: -72.33195,
    parking: 'Small lot on Sandy Beach Rd (Rt 140); on school days tuck in by the woods at the bus turnaround across the street',
    web: 'https://northernctlandtrust.org/properties/ellington/',
    map: 'https://northernctlandtrust.org/wp-content/uploads/2022/02/Balanced-Boulder-and-Sitting-Rock-Bellante-Trails.pdf',
  },
  {
    id: 'sunset-hill',
    name: 'Sunset Hill',
    group: 'landtrust',
    summary: 'A steep half-mile loop from Porter Road up to a picnic spot with limited views of the Connecticut River Valley.',
    facts: ['0.5 mi loop', 'Steep start', 'Picnic area'],
    directions: 'Porter Rd, Ellington, CT',
    lat: 41.93092,
    lon: -72.43918,
    web: 'https://northernctlandtrust.org/properties/ellington/',
    map: 'https://northernctlandtrust.org/wp-content/uploads/2017/11/Sunset-Hill-Trail-Map.pdf',
  },
  {
    id: 'swann-farm',
    name: 'Swann Farm',
    group: 'landtrust',
    summary:
      'The land trust’s first major purchase: 56 acres of working farmland with a woodland trail, a vernal pool and an American chestnut breeding orchard.',
    facts: ['Woodland trail', '56 acres', 'Chestnut orchard'],
    directions: 'Reeves Rd, Ellington, CT',
    lat: 41.94297,
    lon: -72.49701,
    parking: 'Small parking area by the sign on Reeves Rd',
    web: 'https://northernctlandtrust.org/properties/ellington/',
    map: 'https://northernctlandtrust.org/wp-content/uploads/2018/08/Swann-Farm-Map.pdf',
  },
  {
    id: 'bird-field',
    name: 'Bird Field Conservation Area',
    group: 'landtrust',
    summary:
      'Forest, brooks and hayfields at Webster and East Porter roads, bordering Shenipsit State Forest and protecting water that feeds Shenipsit Lake Reservoir.',
    facts: ['118 acres', 'Hayfields'],
    directions: 'Webster Rd & East Porter Rd, Ellington, CT',
    lat: 41.93874,
    lon: -72.42078,
    web: 'https://northernctlandtrust.org/properties/ellington/',
    map: 'https://northernctlandtrust.org/wp-content/uploads/2022/02/Bird-Field-Map0001.pdf',
  },
  {
    id: 'shenipsit',
    name: 'Shenipsit State Forest',
    group: 'state',
    summary:
      'A large state forest stretching across Ellington, Somers and Stafford, with hiking, mountain biking and horseback riding. Soapstone Mountain is reached by the blue-blazed Shenipsit Trail.',
    facts: ['Big woods', 'Soapstone Mountain', 'Biking'],
    directions: 'Soapstone Mountain, Somers, CT',
    lat: 41.95895,
    lon: -72.41287,
    web: 'https://ctparks.com/parks/shenipsit-state-forest',
  },
  {
    id: 'nye-holman',
    name: 'Nye-Holman State Forest',
    group: 'state',
    summary: 'State forest along the Ellington–Stafford line, next to the Boothroyd and Bellante preserves.',
    facts: ['State forest'],
    directions: '41.93404,-72.32382',
    lat: 41.93404,
    lon: -72.32382,
    web: 'https://ctparks.com/parks/nye-holman-state-forest',
  },
  {
    id: 'sandy-beach',
    name: 'Sandy Beach at Crystal Lake',
    group: 'water',
    summary: 'The town beach on Crystal Lake. Check with Parks & Recreation for the summer season, hours and passes.',
    facts: ['Swimming', 'Seasonal'],
    directions: '41.93203,-72.37027',
    lat: 41.93203,
    lon: -72.37027,
    web: 'https://parkrec.ellington-ct.gov/programs',
  },
];

export function directionsUrl(place: Pick<Place, 'directions'>): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(place.directions)}`;
}

/** The same "spot of the day" for everyone, changing at local midnight. */
export function placeOfTheDay(date = new Date()): Place {
  const outdoor = PLACES.filter((p) => p.group !== 'water' || (date.getMonth() >= 5 && date.getMonth() <= 7));
  const dayNumber = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 864e5);
  return outdoor[dayNumber % outdoor.length];
}
