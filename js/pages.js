// A lesson as a comic: each text page is a strip of drawn panels, with moving pictures and small games in between.
import { calm, el, icon, inline, prose } from './dom.js';
import { render, scene, talk } from './visuals.js';
import { art, tie } from './pictures.js';

const count = s => s.split(/\s+/).length + 5 * (s.split('\n').length - 1); // a new line takes the room of a few words

// ---------- text as beats ----------
// Cuts text into beats of about 40 words, one for each panel. Code stays whole, and a list item keeps its bold lead as a title.
export function beats(text, max = 40) {
  const blocks = [], out = [];
  let code = null;
  for (const line of text.split('\n')) {
    if (line.startsWith('```')) {
      if (code) { blocks.push(code); code = null; } else code = { code: line.slice(3).trim(), text: '' };
    } else if (code) code.text += (code.text && '\n') + line;
    else if (line.trim()) {
      const n = line.match(/^(\d+)\. (.*)$/), item = line.startsWith('- ') && line.slice(2), lead = item && item.match(/^\*\*(.+?)\*\*[:,]? ?(.*)$/);
      blocks.push(n ? { n: n[1], text: n[2] } : lead?.[2] ? { lead: lead[1].replace(/[:.]$/, ''), text: lead[2] } : { item: !!item, text: line });
    }
  }
  for (const b of blocks) {
    if (b.code != null) { out.push(b); continue; }
    // Whole sentences only, and never a cut inside bold words, code or a link.
    const parts = [];
    for (const x of b.text.match(/.+?[.?!:]["”)*]*(?=\s+["“*(A-Z`[]|$)|.+$/g)) {
      const last = parts.at(-1);
      if (last && ((last.match(/\*\*/g)?.length || 0) % 2 || (last.match(/`/g)?.length || 0) % 2 || last.split('[[').length !== last.split(']]').length)) parts[parts.length - 1] += x; else parts.push(x);
    }
    let first = true;
    for (const x of parts.map(p => p.trim())) {
      const last = out.at(-1), open = last && last.code == null && !(first && (b.n || b.lead || b.item)) && !(first && (last.n || last.lead));
      if (open && count(last.text) + count(x) <= (b.n || b.lead ? max * 1.4 : max)) last.text += (first ? '\n' : ' ') + x;
      else out.push(first ? { ...b, text: x } : { text: x });
      first = false;
    }
  }
  // A tiny beat joins the one before it.
  return out.reduce((kept, b) => {
    const a = kept.at(-1);
    if (!a || count(b.text) > 12 || [a, b].some(x => x.code != null) || b.n || b.lead || count(a.text) > max * 1.4) kept.push(b); else a.text += '\n' + b.text;
    return kept;
  }, []);
}

// ---------- panels ----------
const block = b => prose('```' + b.code + '\n' + b.text + '\n```');
const panel = (b, asks) => {
  const words = el('div', { html: (b.lead ? `<h3>${inline(b.lead)}</h3>` : '') + (b.code == null ? prose(b.text) : block(b)) });
  if (b.code != null) return el('article', { class: 'panel twice' }, words);
  const text = (b.lead ? b.lead + ' ' : '') + b.text, card = el('article', { class: 'panel' + (asks && b.lead ? ' shut' : '') }, b.n && el('b', { class: 'nr' }, b.n), art(text), tie(text, words));
  if (asks && b.lead) card.append(el('button', { class: 'reveal', onclick: () => card.classList.remove('shut') }, el('span', {}, 'Guess, then tap')));
  return card;
};

// Up to three panels side by side. On a phone, you swipe through them.
function strip(list, asks) {
  const cells = list.map(b => panel(b, asks)), box = el('div', { class: `frames n${cells.length}` }, cells);
  const step = () => cells[0].offsetWidth + 12, slides = () => box.scrollLeft + box.clientWidth < box.scrollWidth - 8;
  box.more = { quiet: true, left: () => 1, next() {
    const shut = cells.find(c => c.matches('.shut')), to = shut || (slides() && cells[Math.round(box.scrollLeft / step()) + 1]);
    if (!to) return false;
    shut?.classList.remove('shut');
    box.scrollTo({ left: cells.indexOf(to) * step(), behavior: calm() ? 'auto' : 'smooth' });
    return true;
  } };
  return box;
}

// Shares n panels out over pages of at most three. Code takes the room of two.
function share(list) {
  const size = b => b.code == null ? 1 : 2, pages = [];
  let left = list.reduce((n, b) => n + size(b), 0), rows = Math.ceil(left / 3), room = 0;
  for (const b of list) {
    if (room < size(b)) { pages.push([]); room = Math.max(size(b), Math.ceil(left / Math.max(1, rows--))); }
    pages.at(-1).push(b); room -= size(b); left -= size(b);
  }
  return pages;
}

// Long steps in parts that fit a phone: a cut comes after code, before the next words or code.
const pieces = step => step.split(/(?<=^```)\n(?=[^])/m).reduce((out, x) => {
  const long = s => s.split('\n').reduce((n, l) => n + 1 + l.length / 45, 0), last = out.at(-1);
  if (last && long(last) + long(x) < 14) out[out.length - 1] += '\n' + x; else out.push(x);
  return out;
}, []);

// Numbered steps with something to type, one at a time.
function steps(list) {
  const items = list.flatMap((x, i) => pieces(x).map((text, j) => ({ text, nr: j ? '…' : i + 1 })));
  const body = el('div', { class: 'now', 'aria-live': 'polite' });
  let seen = 0;
  const pips = items.map((x, i) => el('button', { 'aria-label': typeof x.nr === 'number' ? `Step ${x.nr}` : 'More of this step', onclick: () => go(i) }, String(x.nr)));
  const go = i => {
    seen = Math.max(seen, i);
    body.innerHTML = prose(items[i].text);
    if (!calm()) body.animate([{ opacity: 0, translate: '24px 0' }, {}], 260);
    pips.forEach((p, j) => { p.className = j <= seen ? 'past' : ''; p.setAttribute('aria-pressed', String(i === j)); });
  };
  go(0);
  const box = el('div', { class: 'tries' }, el('div', { class: 'pips' }, pips), body);
  box.more = { left: () => items.length - 1 - seen, next: () => seen < items.length - 1 && (go(seen + 1), true) };
  return box;
}

// "- **Bold lead** the rest" lines become pairs.
const pairs = text => [...text.matchAll(/^- \*\*(.+?)\*\*[:,]? ?(.*)$/gm)].map(m => [m[1].replace(/[:.]$/, ''), m[2]]);
const mix = list => list.map((x, i) => [(i * 7 + 5) % 11 + i / 100, x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);

// Mistakes as cards: read the claim, think, then turn it over.
const flips = list => el('div', { class: 'flips' }, list.map(([claim, why]) =>
  el('details', { name: 'mistake' }, el('summary', { html: icon('circle-x') + `<b>${inline(claim)}</b><small>Why?</small>` }), el('p', { html: inline(why) }))));

// Put things in order: tap them first to last.
function order(items) {
  let at = 0;
  const say = el('p', { class: 'why', role: 'status' }, 'Tap what happens first.');
  const cards = items.map((body, i) => el('button', { onclick: e => {
    const card = e.currentTarget;
    if (i !== at) { card.classList.remove('no'); void card.offsetWidth; card.classList.add('no'); say.textContent = 'Not yet. Something else comes before it.'; return; }
    card.className = 'yes'; card.disabled = true; card.dataset.at = ++at;
    say.textContent = at === items.length ? 'That’s the whole story, in order.' : 'Yes. And then?';
    if (at === items.length) say.className = 'why yes';
  } }, body));
  return el('div', { class: 'order' }, el('div', { class: 'deck' }, mix(cards)), say);
}

// Match each name with its meaning.
function match(list) {
  let chosen = null, done = 0;
  const say = el('p', { class: 'why', role: 'status' }, 'Tap a name, then what belongs to it.');
  const names = list.map(([name], i) => el('button', { 'aria-pressed': 'false', html: inline(name), onclick: () => { chosen = i; names.forEach((b, j) => b.setAttribute('aria-pressed', String(j === i))); } }));
  const ends = list.map(([, text], i) => el('button', { html: inline(text.split(/(?<=[.?!]) /)[0]), onclick: e => {
    const card = e.currentTarget;
    if (chosen == null) { say.textContent = 'Pick a name first.'; return; }
    if (chosen !== i) { card.classList.remove('no'); void card.offsetWidth; card.classList.add('no'); say.textContent = 'Those two don’t belong together.'; return; }
    for (const b of [names[i], card]) { b.className = 'yes'; b.disabled = true; b.dataset.at = i + 1; }
    chosen = null; done++;
    say.textContent = done === list.length ? 'All matched.' : 'Yes. Next pair.';
    if (done === list.length) say.className = 'why yes';
  } }));
  return el('div', { class: 'match' }, el('div', {}, names), el('div', {}, mix(ends)), say);
}

export function pagesOf(t) {
  const pages = [], games = [];
  const add = (kind, title, body, chapter = 'Understand') => pages.push({ kind, title, body, chapter });
  const see = (v, title) => add(v.type === 'film' || v.steps ? 'show broad' : 'show', v.type === 'quiz' ? 'Quick question' : v.title || title, () => v.steps ? talk(v) : render(v));
  const tell = (title, list, chapter) => share(list).forEach(x => add('tale broad', title, () => strip(x, /worked example/i.test(title)), chapter));
  tell(t.title, [...beats(t.what), { lead: 'You already know this', text: t.know }]);
  t.visuals.forEach(v => see(v, 'See it happen'));
  for (const p of t.parts) {
    const list = pairs(p.text);
    if (p.title === 'Common mistakes' && list.length > 1) { games.mistakes = list; continue; }
    tell(p.title, beats(p.text));
    p.visuals.forEach(v => see(v, p.title));
    if (!/worked example/i.test(p.title) && list.length > 2 && list.length < 6 && new Set(list.map(x => x[0])).size === list.length) games.push(['Match them', () => match(list.map(([a, b]) => [a, b.replaceAll(a, '…')]))]);
  }
  const film = t.parts.flatMap(p => p.visuals).find(v => v.type === 'film' && v.scenes.length > 3), told = t.visuals.find(v => v.steps?.length > 3);
  if (film) {
    const n = film.scenes.length, four = [0, Math.round((n - 1) / 3), Math.round((n - 1) * 2 / 3), n - 1];
    games.unshift(['Put the story in order', () => order(four.map(i => el('span', {}, scene(film, i), el('span', { html: inline(film.scenes[i].caption) }))))]);
  } else if (told) {
    const name = Object.fromEntries(told.nodes.map(n => [n.key, n.name]));
    games.unshift(['Put the steps in order', () => order(told.steps.slice(0, 5).map(s => el('span', { html: s.kind === 'msg' ? `<b>${name[s.from]} → ${name[s.to]}</b> ${inline(s.label)}` : inline(s.label) })))]);
  }
  games.slice(0, 2).forEach(([title, body]) => add('game broad', title, body, 'Play'));
  if (games.mistakes) add('game', 'Common mistakes', () => flips(games.mistakes), 'Play');
  add('bot', 'What AI gets wrong', () => el('div', { class: 'says' }, el('i', { html: icon('bot') }), el('div', { html: prose(t.ai) })), 'Play');
  // What to try: the steps one by one, with the lines around them as panels.
  const at = t.do.search(/^1\. /m), tries = at < 0 ? [] : t.do.slice(at).split(/\n(?=\d+\. )/).map(x => x.replace(/^\d+\. /, ''));
  tell('Build it or break it', beats(at < 0 ? t.do : t.do.slice(0, at)), 'Do');
  if (tries.length) add('try', 'Build it or break it', () => steps(tries), 'Do');
  return pages;
}

// Shows a page. Steps and phone panels unfold: next() goes one further and says whether there was one.
export function open(page) {
  const body = page.body(), own = page.kind === 'show' && !body.matches('.quiz') ? body.querySelector(':scope > h3') : null; // a simulator brings its own title
  own?.remove();
  return { box: el('section', { class: 'page ' + page.kind }, el('h2', { tabindex: '-1' }, el('span', { html: own ? own.innerHTML : inline(page.title) })), body), left: () => 0, next: () => false, ...body.more };
}
