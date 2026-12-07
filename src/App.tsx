import { useEffect, type JSX } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { Header } from './components/Header';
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

export default function App() {
  const { pathname } = useLocation();
  const title = ROUTE_LIST.find((r) => pathname.startsWith(r.path))?.title;
  const { name } = useBrand();

  useEffect(() => {
    document.title = title ? `${title} · ${name}` : `${name} — Ellington, Connecticut`;
  }, [title, name]);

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
