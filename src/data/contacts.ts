// Phone numbers and addresses gathered December 2026 from ellington-ct.gov,
// ellingtonpublicschools.org, the Connecticut State Police and the library.
// Entries marked `verify` came from third-party directories: confirm them with
// the Town before a public launch.

export type Contact = {
  name: string;
  detail?: string;
  phone?: string;
  email?: string;
  web?: string;
  address?: string;
  verify?: boolean;
};

export type ContactGroup = {
  id: string;
  title: string;
  note?: string;
  contacts: Contact[];
};

const TOWN_HALL = '55 Main St';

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
        verify: true,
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
      { name: 'First Selectman’s Office', phone: '860-870-3100', address: TOWN_HALL, web: 'https://www.ellington-ct.gov/' },
      { name: 'Assessor', phone: '860-870-3109', address: TOWN_HALL },
      { name: 'Building Department', phone: '860-870-3124', email: 'buildingofficial@ellington-ct.gov', address: TOWN_HALL, web: 'https://www.ellington-ct.gov/departments-and-services/building-department' },
      { name: 'Human Services', phone: '860-870-3128', web: 'https://www.ellington-ct.gov/government/boards-commissions/human-services-commission' },
      { name: 'Planning Department', phone: '860-870-3120', address: TOWN_HALL, web: 'https://www.ellington-ct.gov/government/boards-commissions/planning-and-zoning-commission' },
      { name: 'Public Works', phone: '860-870-3140', web: 'https://www.ellington-ct.gov/departments-and-services/public-works/dpw' },
      { name: 'Tax & Revenue Collector', phone: '860-870-3113', address: TOWN_HALL, web: 'https://www.ellington-ct.gov/departments-and-services/tax-revenue-collector/online-tax-payments', verify: true },
      { name: 'Town Clerk', phone: '860-870-3105', address: TOWN_HALL, web: 'https://www.ellington-ct.gov/departments-and-services/town-clerk', verify: true },
      { name: 'Parks & Recreation', phone: '860-870-3118', address: '31 Arbor Way', web: 'https://parkrec.ellington-ct.gov/programs' },
      { name: 'Senior Center', phone: '860-870-3133', address: '40 Maple St', web: 'https://seniorcenter.ellington-ct.gov/fs/pages/360' },
      { name: 'Recycling Center', web: 'https://www.ellington-ct.gov/departments-and-services/public-works/disposal-page/recycling-center' },
      { name: 'Sewer (WPCA)', web: 'https://www.ellington-ct.gov/departments-and-services/public-works/wpca' },
    ],
  },
  {
    id: 'schools',
    title: 'Schools',
    contacts: [
      { name: 'Ellington Public Schools — Central Office', phone: '860-896-2300', address: '47 Main St', web: 'https://www.ellingtonpublicschools.org/' },
      { name: 'Center School', detail: 'Grades K–6', phone: '860-896-2315', address: '49 Main St', web: 'https://www.ellingtonpublicschools.org/center-school' },
      { name: 'Crystal Lake School', detail: 'Grades PreK–6', phone: '860-896-2322', address: '59 South Rd', web: 'https://www.ellingtonpublicschools.org/crystal-lake-school' },
      { name: 'Windermere School', detail: 'Grades PreK–6', phone: '860-896-2329', address: '2 Abbott Rd', web: 'https://www.ellingtonpublicschools.org/windermere-school' },
      { name: 'Ellington Middle School', detail: 'Grades 7–8', phone: '860-896-2339', address: '46 Middle Butcher Rd', web: 'https://www.ellingtonpublicschools.org/ellington-middle-school' },
      { name: 'Ellington High School', detail: 'Grades 9–12', phone: '860-896-2352', address: '37 Maple St', web: 'https://www.ellingtonpublicschools.org/ellington-high-school' },
    ],
  },
  {
    id: 'community',
    title: 'Community',
    contacts: [
      { name: 'Hall Memorial Library', phone: '860-870-3160', address: '93 Main St', web: 'https://library.ellington-ct.gov/' },
      { name: 'Ellington Historical Society', detail: 'Nellie McKnight Museum', address: '70 Main St', web: 'https://ellingtonhistsoc.org/' },
      { name: 'Northern Connecticut Land Trust', web: 'https://northernctlandtrust.org/' },
      { name: 'Tolland County Chamber of Commerce', web: 'https://tollandcountychamber.org/index.php/towns/ellington' },
    ],
  },
];
