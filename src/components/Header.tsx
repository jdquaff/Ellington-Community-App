import { Link } from 'react-router-dom';
import { useBrand } from '../lib/brand';
import { Icon } from './Icon';

export function Header({ title }: { title?: string }) {
  const brand = useBrand();
  return (
    <header className="header">
      <Link to="/" className="header-logo" aria-label={`${brand.name} home`}>
        <img src={brand.icon} alt="" width={38} height={38} />
      </Link>
      {title ? (
        <h1 className="header-title">
          <Icon name="chevron-right" size={16} className="header-sep" />
          {title}
        </h1>
      ) : (
        <h1 className="header-brand">
          {brand.name.replace(/Hub$/, '')}
          <span className="brand-hub">Hub</span>
        </h1>
      )}
      {!title && (
        <Link to="/about" className="pill pill-quiet">
          About
        </Link>
      )}
    </header>
  );
}
