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
import { SECTIONS } from './sections';

const ELEMENTS: Record<(typeof SECTIONS)[number]['path'], JSX.Element> = {
  '/calendar': <CalendarPage />,
  '/explore': <ExplorePage />,
  '/town-hall': <TownHallPage />,
  '/schools': <SchoolsPage />,
  '/contacts': <ContactsPage />,
  '/outdoors': <OutdoorsPage />,
};

export default function App() {
  const { pathname } = useLocation();
  const page = SECTIONS.find((p) => pathname.startsWith(p.path));
  const title = page?.title ?? (pathname.startsWith('/about') ? 'About' : undefined);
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
          {SECTIONS.map((p) => (
            <Route key={p.path} path={p.path} element={ELEMENTS[p.path]} />
          ))}
          <Route path="/about" element={<AboutPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </div>
  );
}
