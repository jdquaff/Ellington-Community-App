// Phone numbers and addresses gathered December 2026 from ellington-ct.gov,
// ellingtonpublicschools.org, the Connecticut State Police and the library.
// Numbers that came only from third-party directories were confirmed locally
// in December 2026.

export type Contact = {
  name: string;
  detail?: string;
  phone?: string;
  email?: string;
  web?: string;
  address?: string;
  /** For buildings people visit (OpenStreetMap, December 2026) */
  lat?: number;
  lon?: number;
};

export type ContactGroup = {
  id: string;
  title: string;
  note?: string;
  contacts: Contact[];
};

// Town offices at Town Hall, 55 Main Street.
const TOWN_HALL = { address: '55 Main St', lat: 41.90389, lon: -72.46756 };

export const CONTACT_GROUPS: ContactGroup[] = [
  {
    id: 'emergency',
    title: 'Emergency',
    note: 'Police, fire or medical emergency: dial 911.',
    contacts: [
      { name: 'Emergency — police, fire, ambulance', phone: '911' },
      { name: 'Poison Control Center', phone: '800-222-1222' },
      {
        name: 'Resident State Trooper’s Office',
        detail: 'Routine police business',
        phone: '860-875-1522',
        address: '33 Arbor Way',
        lat: 41.90431,
        lon: -72.46361,
      },
      {
        name: 'State Police Troop C (Tolland)',
        detail: 'Non-emergency dispatch',
        phone: '860-896-3200',
        web: 'https://www.ellington-ct.gov/departments-and-services/police',
      },
      { name: 'Eversource — report an outage', phone: '800-286-2000', web: 'https://www.eversource.com/' },
      { name: 'Call Before You Dig', phone: '811' },
    ],
  },
  {
    id: 'town',
    title: 'Town Hall',
    note: 'Town Hall is at 55 Main Street.',
    contacts: [
      { name: 'First Selectman’s Office', phone: '860-870-3100', ...TOWN_HALL, web: 'https://www.ellington-ct.gov/' },
      { name: 'Assessor', phone: '860-870-3109', ...TOWN_HALL },
      { name: 'Building Department', phone: '860-870-3124', email: 'buildingofficial@ellington-ct.gov', ...TOWN_HALL, web: 'https://www.ellington-ct.gov/departments-and-services/building-department' },
      { name: 'Human Services', phone: '860-870-3128', web: 'https://www.ellington-ct.gov/government/boards-commissions/human-services-commission' },
      { name: 'Planning Department', phone: '860-870-3120', ...TOWN_HALL, web: 'https://www.ellington-ct.gov/government/boards-commissions/planning-and-zoning-commission' },
      { name: 'Public Works', phone: '860-870-3140', web: 'https://www.ellington-ct.gov/departments-and-services/public-works/dpw' },
      { name: 'Tax & Revenue Collector', phone: '860-870-3113', ...TOWN_HALL, web: 'https://www.ellington-ct.gov/departments-and-services/tax-revenue-collector/online-tax-payments' },
      { name: 'Town Clerk', phone: '860-870-3105', ...TOWN_HALL, web: 'https://www.ellington-ct.gov/departments-and-services/town-clerk' },
      { name: 'Parks & Recreation', phone: '860-870-3118', address: '31 Arbor Way', lat: 41.90286, lon: -72.46388, web: 'https://parkrec.ellington-ct.gov/programs' },
      { name: 'Senior Center', phone: '860-870-3133', address: '40 Maple St', lat: 41.90774, lon: -72.46125, web: 'https://seniorcenter.ellington-ct.gov/fs/pages/360' },
      { name: 'Recycling Center', web: 'https://www.ellington-ct.gov/departments-and-services/public-works/disposal-page/recycling-center' },
      { name: 'Sewer (WPCA)', web: 'https://www.ellington-ct.gov/departments-and-services/public-works/wpca' },
    ],
  },
  {
    id: 'schools',
    title: 'Schools',
    contacts: [
      { name: 'Ellington Public Schools — Central Office', phone: '860-896-2300', address: '47 Main St', lat: 41.90261, lon: -72.4648, web: 'https://www.ellingtonpublicschools.org/' },
      { name: 'Center School', detail: 'Grades K–6', phone: '860-896-2315', address: '49 Main St', lat: 41.90403, lon: -72.4665, web: 'https://www.ellingtonpublicschools.org/center-school' },
      { name: 'Crystal Lake School', detail: 'Grades PreK–6', phone: '860-896-2322', address: '59 South Rd', lat: 41.93009, lon: -72.37852, web: 'https://www.ellingtonpublicschools.org/crystal-lake-school' },
      { name: 'Windermere School', detail: 'Grades PreK–6', phone: '860-896-2329', address: '2 Abbott Rd', lat: 41.8717, lon: -72.50041, web: 'https://www.ellingtonpublicschools.org/windermere-school' },
      { name: 'Ellington Middle School', detail: 'Grades 7–8', phone: '860-896-2339', address: '46 Middle Butcher Rd', lat: 41.87957, lon: -72.45985, web: 'https://www.ellingtonpublicschools.org/ellington-middle-school' },
      { name: 'Ellington High School', detail: 'Grades 9–12', phone: '860-896-2352', address: '37 Maple St', lat: 41.90952, lon: -72.4613, web: 'https://www.ellingtonpublicschools.org/ellington-high-school' },
    ],
  },
  {
    id: 'community',
    title: 'Community',
    contacts: [
      { name: 'Hall Memorial Library', phone: '860-870-3160', address: '93 Main St', lat: 41.90404, lon: -72.47256, web: 'https://library.ellington-ct.gov/' },
      { name: 'Ellington Historical Society', detail: 'Nellie McKnight Museum', address: '70 Main St', lat: 41.90353, lon: -72.46899, web: 'https://ellingtonhistsoc.org/' },
      { name: 'Northern Connecticut Land Trust', web: 'https://northernctlandtrust.org/' },
      { name: 'Tolland County Chamber of Commerce', web: 'https://tollandcountychamber.org/index.php/towns/ellington' },
    ],
  },
];
