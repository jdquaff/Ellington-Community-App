// Public calendars that feed the myEllington calendar.
//
// type "ics"     — any iCalendar feed (LibCal, Google Calendar, CivicPlus, …)
// type "schools-api" — the JSON calendar API behind ellingtonpublicschools.org
//
// group: which filter chip the events appear under in the app
//   library | schools | meetings | town | community
//
// To add a calendar, append an entry here and run `npm run fetch:events`.

export const SOURCES = [
  {
    id: 'hml',
    name: 'Hall Memorial Library',
    group: 'library',
    type: 'ics',
    url: 'https://hallmemoriallibrary.libcal.com/ical_subscribe.php?src=p&cid=18467',
    link: 'https://hallmemoriallibrary.libcal.com/',
    defaultLocation: 'Hall Memorial Library, 93 Main St',
    // Room bookings by outside groups and staff-only holds are not public programs.
    excludeCategories: ['Outside Groups/Meetings/Study Sessions', 'Inhouse'],
  },
  {
    id: 'boe',
    name: 'Board of Education',
    group: 'meetings',
    type: 'schools-api',
    calendarId: 144520,
    link: 'https://www.ellingtonpublicschools.org/calendars',
  },
  {
    id: 'ehs',
    name: 'Ellington High School',
    group: 'schools',
    type: 'schools-api',
    calendarId: 144517,
    link: 'https://www.ellingtonpublicschools.org/high-school-calendar',
  },
  {
    id: 'ems',
    name: 'Ellington Middle School',
    group: 'schools',
    type: 'schools-api',
    calendarId: 144518,
    link: 'https://www.ellingtonpublicschools.org/middle-school-calendar',
  },
  {
    id: 'center',
    name: 'Center School',
    group: 'schools',
    type: 'schools-api',
    calendarId: 144515,
    // This feed also repeats the Board of Education calendar.
    onlyCalendarNames: ['Center School Calendar'],
    link: 'https://www.ellingtonpublicschools.org/center-school-calendar',
  },
  {
    id: 'crystal-lake',
    name: 'Crystal Lake School',
    group: 'schools',
    type: 'schools-api',
    calendarId: 144514,
    link: 'https://www.ellingtonpublicschools.org/crystal-lake-calendar',
  },
  {
    id: 'windermere',
    name: 'Windermere School',
    group: 'schools',
    type: 'schools-api',
    calendarId: 144516,
    link: 'https://www.ellingtonpublicschools.org/windermere-school-calendar',
  },
];
