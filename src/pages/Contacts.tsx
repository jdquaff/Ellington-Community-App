import { useState } from 'react';
import { Icon } from '../components/Icon';
import { CONTACT_GROUPS, type Contact } from '../data/contacts';

const tel = (n: string) => `tel:${n.replace(/[^\d+]/g, '')}`;
const mapLink = (address: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${address}, Ellington, CT`)}`;

function ContactRow({ c }: { c: Contact }) {
  return (
    <li className="contact">
      <div className="contact-text">
        <span className="contact-name">{c.name}</span>
        {(c.detail || c.address || c.phone) && (
          <span className="contact-meta">{[c.detail, c.address, c.phone].filter(Boolean).join(' · ')}</span>
        )}
      </div>
      <div className="contact-actions">
        {c.phone && (
          <a className="round-btn call" href={tel(c.phone)} aria-label={`Call ${c.name}`}>
            <Icon name="phone" size={18} />
          </a>
        )}
        {c.email && (
          <a className="round-btn mail" href={`mailto:${c.email}`} aria-label={`Email ${c.name}`}>
            <Icon name="mail" size={18} />
          </a>
        )}
        {c.address && (
          <a className="round-btn map" href={mapLink(c.address)} target="_blank" rel="noreferrer" aria-label={`Map of ${c.name}`}>
            <Icon name="pin" size={18} />
          </a>
        )}
        {c.web && (
          <a className="round-btn web" href={c.web} target="_blank" rel="noreferrer" aria-label={`${c.name} website`}>
            <Icon name="globe" size={18} />
          </a>
        )}
      </div>
    </li>
  );
}

export default function ContactsPage() {
  const [q, setQ] = useState('');
  const needle = q.trim().toLowerCase();
  const groups = CONTACT_GROUPS.map((g) => ({
    ...g,
    contacts: needle ? g.contacts.filter((c) => [c.name, c.detail, c.address, c.phone].join(' ').toLowerCase().includes(needle)) : g.contacts,
  })).filter((g) => g.contacts.length);

  return (
    <div className="stack">
      <div className="sticky-bar">
        <label className="search">
          <Icon name="search" size={18} />
          <input type="search" placeholder="Search contacts" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search contacts" />
        </label>
        {!needle && (
          <div className="chips scroll-x">
            {CONTACT_GROUPS.map((g) => (
              <a key={g.id} className="chip chip-btn" href={`#${g.id}`}>
                {g.title}
              </a>
            ))}
          </div>
        )}
      </div>

      {groups.map((g) => (
        <section key={g.id} id={g.id} className={`card contact-group${g.id === 'emergency' ? ' emergency' : ''}`}>
          <h2 className="group-title">{g.title}</h2>
          {g.note && !needle && <p className="group-note">{g.note}</p>}
          <ul>
            {g.contacts.map((c) => (
              <ContactRow key={c.name} c={c} />
            ))}
          </ul>
        </section>
      ))}
      {!groups.length && <p className="card pad muted">No contacts match “{q}”.</p>}

      <p className="muted small center pad">
        Something out of date? Town departments are listed on{' '}
        <a href="https://www.ellington-ct.gov/i-want-to/contact-a-department" target="_blank" rel="noreferrer">
          ellington-ct.gov
        </a>
        .
      </p>
    </div>
  );
}
