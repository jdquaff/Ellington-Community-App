/**
 * Smellington mode's renaming. While it's on, every "Ellington" the app shows
 * reads "Smellington": page text (including fetched events and news), the tab
 * title, and the labels screen readers announce (aria-label, alt, title,
 * placeholder).
 *
 * It rewrites the text on the rendered page rather than the data, so links,
 * search and saved items keep using the real name. Only "Ellington" and
 * "ELLINGTON" at the start of a word change, and never inside a web address,
 * email or @username, so those still read correctly and can be copied. Text
 * inside an element marked data-smellington="keep" is left alone.
 *
 * Only a text node's value is ever changed, never which nodes are on the page,
 * so React's own updates keep working: when React writes new text, the observer
 * sees the change and renames it again before the page is painted.
 */

const ATTRS = ['aria-label', 'alt', 'title', 'placeholder'];
const SKIP = '[data-smellington="keep"], script, style, noscript, textarea, [contenteditable]';

// A word that's a web address, email or @username keeps the real name, even
// capitalized (Info@EllingtonCT.gov, www.EllingtonCT.gov, @EllingtonCT).
const ADDRESS = /@|:\/\/|^www\.|\.(com|org|gov|net|edu|us|info|io)\b/i;

export function smellify(text: string): string {
  return text.replace(/\S*(Ellington|ELLINGTON)\S*/g, (word) =>
    ADDRESS.test(word) ? word : word.replace(/\bEllington/g, 'Smellington').replace(/\bELLINGTON/g, 'SMELLINGTON'),
  );
}

type Swap = { original: string; shown: string };
const texts = new WeakMap<Text, Swap>();
const attrs = new WeakMap<Element, Map<string, Swap>>();
let observer: MutationObserver | null = null;

function renameText(node: Text) {
  const original = node.nodeValue ?? '';
  const shown = smellify(original);
  if (shown === original || node.parentElement?.closest(SKIP)) return;
  texts.set(node, { original, shown });
  node.nodeValue = shown;
}

function renameAttr(el: Element, name: string) {
  const original = el.getAttribute(name);
  if (original === null) return;
  const shown = smellify(original);
  if (shown === original || el.closest(SKIP)) return;
  let saved = attrs.get(el);
  if (!saved) attrs.set(el, (saved = new Map()));
  saved.set(name, { original, shown });
  el.setAttribute(name, shown);
}

function renameWithin(root: Node) {
  if (root.nodeType === Node.TEXT_NODE) return renameText(root as Text);
  if (!(root instanceof Element)) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) renameText(n as Text);
  const selector = ATTRS.map((a) => `[${a}]`).join(',');
  for (const el of [root, ...root.querySelectorAll(selector)]) for (const a of ATTRS) renameAttr(el, a);
}

function handle(records: MutationRecord[]) {
  for (const r of records) {
    if (r.type === 'characterData') renameText(r.target as Text);
    else if (r.type === 'attributes') renameAttr(r.target as Element, r.attributeName!);
    else r.addedNodes.forEach(renameWithin);
  }
}

/** Starts or stops renaming. Stopping puts back the text it changed. */
export function setSmellify(on: boolean) {
  if (typeof document === 'undefined' || on === !!observer) return;
  const root = document.documentElement;
  if (on) {
    renameWithin(root);
    observer = new MutationObserver(handle);
    observer.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    return;
  }
  observer!.disconnect();
  observer = null;
  // Put back only what still shows the renamed text: anything React has
  // rewritten since already holds the real text.
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const swap = texts.get(n as Text);
    if (swap && n.nodeValue === swap.shown) n.nodeValue = swap.original;
    texts.delete(n as Text);
  }
  for (const el of root.querySelectorAll(ATTRS.map((a) => `[${a}]`).join(','))) {
    attrs.get(el)?.forEach((swap, name) => {
      if (el.getAttribute(name) === swap.shown) el.setAttribute(name, swap.original);
    });
    attrs.delete(el);
  }
}
