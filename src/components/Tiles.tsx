import { Link } from 'react-router-dom';
import { SECTIONS } from '../sections';
import { Icon } from './Icon';

export function Tiles() {
  return (
    <nav className="tiles" aria-label="Sections">
      {SECTIONS.map((p) => (
        <Link key={p.path} to={p.path} className="tile">
          <span className="tile-icon" style={{ background: p.color }}>
            <Icon name={p.icon} size={34} strokeWidth={1.8} />
          </span>
          <span className="tile-label">{p.title}</span>
        </Link>
      ))}
    </nav>
  );
}
