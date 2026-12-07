// Links town meetings to their board's panel on the Agendas & Minutes page.
//
// The page lists one accordion panel per board, opened by tab links such as
// <a href="#fs-panel-3023">Board of Selectmen</a>. Meeting titles in the
// calendar feed ("Board of Selectmen Regular Meeting", "AD HOC Lighting
// Committee Regular Meeting - CANCELED") are matched to board names by their
// words, ignoring words like "regular", "special" and "meeting".

import { cleanText, get } from './fetch-util.mjs';

const IGNORE = new Set([
  'a', 'and', 'for', 'of', 'the', 'to',
  'regular', 'special', 'meeting', 'meetings', 'cancelled', 'canceled', 'changed', 'updated', 'rescheduled',
  'public', 'hearing', 'workshop', 'joint', 'annual',
]);

export function words(name) {
  return name
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .split(' ')
    .filter((w) => w && !IGNORE.has(w));
}

/** Board name → anchor, read from the page's tab links. */
export function parsePanels(html) {
  const panels = {};
  for (const [, , id, label] of html.matchAll(/<a\b[^>]*\bhref=(["'])#(fs-panel-\d+)\1[^>]*>([\s\S]*?)<\/a>/g)) {
    const name = cleanText(label).replace(/\s+/g, ' ');
    if (name && words(name).length) panels[name] = id;
  }
  return panels;
}

/**
 * The board a meeting title belongs to, or null. A title matches a board when
 * all of the title's words are in the board's name ("Library Board of
 * Trustees" → "Hall Memorial Library Board of Trustees") or all of the board's
 * words are in the title. A one-word title must equal the board's name or its
 * initials ("WPCA"). The closest match wins; a tie matches nothing.
 */
export function matchBoard(title, boards) {
  const t = new Set(words(title));
  if (!t.size) return null;
  let best = null;
  let bestScore = Infinity;
  let tie = false;
  for (const b of boards) {
    const bw = new Set(words(b.name));
    const initials = bw.size > 1 ? [...bw].map((w) => w[0]).join('') : null;
    const ok =
      t.size === 1
        ? (bw.size === 1 && bw.has([...t][0])) || initials === [...t][0]
        : [...t].every((w) => bw.has(w)) || [...bw].every((w) => t.has(w));
    if (!ok) continue;
    const score = [...t].filter((w) => !bw.has(w)).length + [...bw].filter((w) => !t.has(w)).length;
    if (score < bestScore) [best, bestScore, tie] = [b, score, false];
    else if (score === bestScore) tie = true;
  }
  return tie ? null : best;
}

/**
 * Points each meeting's url at its board's panel; unmatched meetings keep
 * theirs. Board panels come from the page when it can be read, otherwise from
 * the last run (`previous`) and the source's `known` list. Returns the events
 * and the panels used, which the fetcher saves for the next run.
 */
export async function linkAgendas(events, { page, known = {} }, previous = {}) {
  let panels = { ...known, ...previous };
  try {
    const read = parsePanels(await (await get(page, 'text/html')).text());
    if (!Object.keys(read).length) throw new Error('no board panels found on the page');
    panels = { ...known, ...read };
    console.log(`  agendas page: ${Object.keys(read).length} boards`);
  } catch (err) {
    console.warn(`  agendas page unavailable (${err.message}); using ${Object.keys(panels).length} boards from the last run and known list`);
  }
  const boards = Object.entries(panels).map(([name, id]) => ({ name, id }));
  const meetings = events.filter((e) => e.group === 'meetings');
  let linked = 0;
  const out = events.map((ev) => {
    if (ev.group !== 'meetings') return ev;
    const board = matchBoard(ev.title, boards);
    if (!board) return ev;
    linked++;
    return { ...ev, url: `${page}#${board.id}` };
  });
  console.log(`  linked ${linked} of ${meetings.length} meetings to their board's agendas`);
  return { events: out, panels };
}
