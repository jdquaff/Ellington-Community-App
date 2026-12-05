import { Link } from 'react-router-dom';
import { Icon } from './Icon';

export function Header({ title }: { title?: string }) {
  return (
    <header className="header">
      <Link to="/" className="header-logo" aria-label="myEllington home">
        <img src={`${import.meta.env.BASE_URL}icons/icon.svg`} alt="" width={38} height={38} />
      </Link>
      {title ? (
        <h1 className="header-title">
          <Icon name="chevron-right" size={16} className="header-sep" />
          {title}
        </h1>
      ) : (
        <h1 className="header-brand">
          <span className="brand-my">my</span>Ellington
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
