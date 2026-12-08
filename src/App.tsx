import { useEffect, type JSX } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { Header } from './components/Header';
import { TOWN } from './config';
import { countPage } from './lib/analytics';
import { useBrand } from './lib/brand';
import Home from './pages/Home';
import CalendarPage from './pages/Calendar';
import ExplorePage from './pages/Explore';
import TownHallPage from './pages/TownHall';
import ContactsPage from './pages/Contacts';
import OutdoorsPage from './pages/Outdoors';
import SchoolsPage from './pages/Schools';
import AboutPage from './pages/About';
import NotFound from './pages/NotFound';
import { ROUTE_LIST, type RoutePath } from './sections';

// One element per route in routes.json; adding a route there without a page here fails the type check.
const ELEMENTS: Record<RoutePath, JSX.Element> = {
  '/calendar': <CalendarPage />,
  '/explore': <ExplorePage />,
  '/town-hall': <TownHallPage />,
  '/schools': <SchoolsPage />,
  '/contacts': <ContactsPage />,
  '/outdoors': <OutdoorsPage />,
  '/about': <AboutPage />,
};

function pageTitle(title: string | undefined, appName: string): string {
  return title ? `${title} · ${appName}` : `${appName} — Ellington, Connecticut`;
}

export default function App() {
  const { pathname } = useLocation();
  const title = ROUTE_LIST.find((r) => pathname.startsWith(r.path))?.title;
  const { name } = useBrand();

  useEffect(() => {
    document.title = pageTitle(title, name);
  }, [title, name]);

  // Count each page as it opens. Calendar filters change only the query
  // string, so they don't count as new pages. The title uses the real app
  // name, so Smellington mode doesn't split a page in two on GoatCounter.
  useEffect(() => {
    countPage(pathname, pageTitle(title, TOWN.appName));
  }, [pathname, title]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [title]);

  return (
    <div className="app">
      <Header title={title} />
      <main className="main">
        <Routes>
          <Route path="/" element={<Home />} />
          {ROUTE_LIST.map((r) => (
            <Route key={r.path} path={r.path} element={ELEMENTS[r.path]} />
          ))}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </div>
  );
}
