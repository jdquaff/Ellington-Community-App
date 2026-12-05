// Minimal iCalendar (RFC 5545) reader: enough for public event feeds such as
// LibCal and Google Calendar. Handles line folding, escaping, UTC / TZID /
// floating date-times and all-day dates. Recurrence rules are not expanded;
// feeds like LibCal already publish one VEVENT per occurrence.

export function parseIcs(text, defaultTz = 'America/New_York') {
  const lines = text.replace(/\r\n/g, '\n').replace(/\n[ \t]/g, '').split('\n');
  const events = [];
  let current = null;
  let calTz = defaultTz;

  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') { current = {}; continue; }
    if (line === 'END:VEVENT') { if (current) events.push(current); current = null; continue; }
    const m = line.match(/^([A-Za-z0-9-]+)((?:;[^:]*)?):(.*)$/);
    if (!m) continue;
    const [, rawName, rawParams, value] = m;
    const name = rawName.toUpperCase();
    const params = Object.fromEntries(
      rawParams.split(';').filter(Boolean).map((p) => {
        const i = p.indexOf('=');
        return [p.slice(0, i).toUpperCase(), p.slice(i + 1).replace(/^"|"$/g, '')];
      }),
    );
    if (!current) {
      if (name === 'X-WR-TIMEZONE') calTz = value.trim();
      continue;
    }
    if (name === 'DTSTART' || name === 'DTEND') {
      current[name] = parseDate(value.trim(), params, calTz);
    } else if (['SUMMARY', 'DESCRIPTION', 'LOCATION', 'URL', 'UID', 'CATEGORIES', 'STATUS'].includes(name)) {
      current[name] = unescape(value);
    }
  }
  return events;
}

function unescape(v) {
  return v.replace(/\\n/gi, '\n').replace(/\\,/g, ',').replace(/\\;/g, ';').replace(/\\\\/g, '\\').trim();
}

// Returns { allDay: true, date: 'YYYY-MM-DD' } or { allDay: false, iso: <UTC ISO string> }
function parseDate(value, params, calTz) {
  if (params.VALUE === 'DATE' || /^\d{8}$/.test(value)) {
    return { allDay: true, date: `${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6, 8)}` };
  }
  const m = value.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z?)$/);
  if (!m) return null;
  const [, y, mo, d, h, mi, s, z] = m.map((x, i) => (i > 0 && i < 7 ? Number(x) : x));
  if (z === 'Z') return { allDay: false, iso: new Date(Date.UTC(y, mo - 1, d, h, mi, s)).toISOString() };
  return { allDay: false, iso: zonedTimeToUtc(y, mo, d, h, mi, s, params.TZID || calTz).toISOString() };
}

// Convert a wall-clock time in an IANA time zone to a UTC Date.
export function zonedTimeToUtc(y, mo, d, h, mi, s, tz) {
  const guess = Date.UTC(y, mo - 1, d, h, mi, s);
  const offset = tzOffsetMs(guess, tz);
  const first = guess - offset;
  // Re-check once in case the guess crossed a DST boundary.
  const offset2 = tzOffsetMs(first, tz);
  return new Date(guess - offset2);
}

function tzOffsetMs(utcMs, tz) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: tz, hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).formatToParts(new Date(utcMs));
  const get = (t) => Number(parts.find((p) => p.type === t).value);
  const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'));
  return asUtc - utcMs;
}
