import type { LinkItem } from '../data/links';
import { Icon } from './Icon';

export function LinkList({ items }: { items: LinkItem[] }) {
  return (
    <ul className="link-list">
      {items.map((l) => (
        <li key={l.href}>
          <a href={l.href} target="_blank" rel="noreferrer">
            {l.icon && (
              <span className="link-icon">
                <Icon name={l.icon} size={18} />
              </span>
            )}
            <span className="link-text">
              <span>{l.title}</span>
              {l.detail && <span className="muted small">{l.detail}</span>}
            </span>
            <Icon name="external" size={16} className="link-ext" />
          </a>
        </li>
      ))}
    </ul>
  );
}
