import { newsDate, type NewsItem } from '../lib/news';
import { Icon } from './Icon';

/** Town news posts; each opens the post on the Town's website in a new tab. */
export function NewsList({ items }: { items: NewsItem[] }) {
  return (
    <ul className="news-list">
      {items.map((n) => (
        <li key={n.id}>
          <a href={n.url} target="_blank" rel="noreferrer">
            {n.image ? (
              <img className="news-thumb" src={n.image} alt="" width={56} height={56} loading="lazy" referrerPolicy="no-referrer" />
            ) : (
              <span className="news-thumb news-thumb-blank" aria-hidden="true">
                <Icon name="news" size={22} />
              </span>
            )}
            <span className="news-text">
              <span className="news-title">{n.title}</span>
              <span className="muted small">{newsDate(n)}</span>
            </span>
            <Icon name="external" size={16} className="link-ext" />
          </a>
        </li>
      ))}
    </ul>
  );
}
