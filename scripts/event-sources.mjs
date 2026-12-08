// Public calendars that feed the EllingtonHub calendar.
//
// type "ics"     — any iCalendar feed (LibCal, Google Calendar, CivicPlus, …)
// type "schools-api" — the JSON calendar API behind ellingtonpublicschools.org
// type "activenet" — a recreation department's public ActiveNet catalog; also
//   writes public/data/programs.json for the Programs view
//
// group: which filter chip the events appear under in the app
//   library | schools | meetings | town | community
// classify: optional [pattern, group] pairs checked against each event title;
//   the first match wins, otherwise the source's group is used.
// linkLabel: text for the event's "more information" button.
// agendaPanels: optional; links each meeting to its board's section of an
//   agendas page (see the "town" source).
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
    // The Town & Community Calendar on ellington-ct.gov: board and commission
    // meetings, town office closures and some community events.
    id: 'town',
    name: 'Town of Ellington',
    group: 'town',
    type: 'ics',
    url: 'https://www.ellington-ct.gov/cf_calendar/feed.cfm?type=ical&feedID=3615C3EF6062462AB51481DB189782F7',
    link: 'https://www.ellington-ct.gov/government/agendas-and-minutes',
    linkLabel: 'Agendas & minutes',
    classify: [[/\b(meeting|hearing|commission|committee|board|council|agency|authority|referendum|trustees|wpca)\b/i, 'meetings']],
    // The feed keeps the words of the agenda link but not the link itself.
    dropFromDescription: [/^\s*view (the )?agenda( here)?\.?\s*$/gim],
    // Instead, each meeting links to its board's panel on the Agendas & Minutes
    // page. The fetcher reads the panel tabs (<a href="#fs-panel-NNNN">Board</a>)
    // at build time and matches meeting titles to board names. If the page
    // can't be read (it sits behind a bot check that may block build servers),
    // the boards saved in events.json by the last run are used, then `known`:
    // anchors seen on 2026-12-07.
    agendaPanels: {
      page: 'https://www.ellington-ct.gov/government/agendas-and-minutes',
      known: {
        'Board of Assessment Appeals': 'fs-panel-3019',
        'Board of Finance': 'fs-panel-3021',
        'Board of Selectmen': 'fs-panel-3023',
        'Conservation Commission': 'fs-panel-3029',
        'Design Review Board': 'fs-panel-3031',
        'Economic Development Commission': 'fs-panel-3033',
        'Ellington Trails Committee': 'fs-panel-3037',
        'Hall Memorial Library Board of Trustees': 'fs-panel-3043',
        'Human Services Commission': 'fs-panel-3047',
        'Inland Wetlands Agency': 'fs-panel-3049',
        'Ad Hoc Committee - Comprehensive Lighting Project': 'fs-panel-12775',
      },
    },
  },
  {
    // Ellington Recreation Department programs (registration catalog).
    id: 'rec',
    name: 'Parks & Recreation',
    group: 'recreation',
    type: 'activenet',
    org: 'ellingtonrec',
    link: 'https://apm.activecommunities.com/ellingtonrec/Activity_Search',
    linkLabel: 'Details & registration',
    // Monthly preschool tuition bills are listed like programs but aren't events.
    excludeNames: [/tuition/i],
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
