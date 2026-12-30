// A lesson as short pages: one idea each, with pictures that unfold step by step and small games from the lesson's own material.
import { el, icon, inline, prose } from './dom.js';
import { render, scene } from './visuals.js';

const count = s => s.split(/\s+/).length;

// Cuts long text between paragraphs, near the middle. Lists, numbers and code stay with the line above them.
function cut(text) {
  if (count(text) <= 150) return [text];
  const blocks = [];
  let code = false;
  for (const line of text.split('\n')) {
    const fence = line.startsWith('```');
    if (blocks.length && (code || fence || /^(- |\d+\. )/.test(line))) blocks[blocks.length - 1] += '\n' + line; else blocks.push(line);
    if (fence) code = !code;
  }
  let best = 0, gap = Infinity;
  for (let i = 1; i < blocks.length; i++) {
    const off = Math.abs(count(blocks.slice(0, i).join(' ')) - count(text) / 2);
    if (off < gap) { gap = off; best = i; }
  }
  const a = blocks.slice(0, best).join('\n'), b = blocks.slice(best).join('\n');
  return !best || Math.min(count(a), count(b)) < 25 ? [text] : [...cut(a), ...cut(b)];
}

// "- **Bold lead** the rest" lines become pairs.
const pairs = text => [...text.matchAll(/^- \*\*(.+?)\*\*[:,]? ?(.*)$/gm)].map(m => [m[1].replace(/[:.]$/, ''), m[2]]);
const mix = list => list.map((x, i) => [(i * 7 + 5) % 11 + i / 100, x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);

// Mistakes as cards: read the claim, think, then turn it over.
const flips = list => el('div', { class: 'flips' }, list.map(([claim, why]) =>
  el('details', {}, el('summary', { html: icon('circle-x') + `<b>${inline(claim)}</b><small>Why?</small>` }), el('p', { html: inline(why) }))));

// A worked example asks before it tells: each answer opens on a tap.
const same = x => x;
function guess(div) {
  const items = [...div.querySelectorAll('li')].filter(li => li.firstChild?.nodeName === 'STRONG' && li.textContent.length > li.firstChild.textContent.length + 12);
  if (items.length < 2) return div;
  for (const li of items) {
    const lead = li.firstChild, rest = el('p', { html: li.innerHTML.slice(lead.outerHTML.length) });
    li.className = 'guess';
    li.replaceChildren(el('details', {}, el('summary', {}, lead, el('small', {}, 'Guess, then tap')), rest));
  }
  return div;
}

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
  const add = (kind, title, sign, body, chapter = 'Understand') => pages.push({ kind, title, sign, body, chapter });
  const see = (v, title) => add(v.type === 'film' ? 'show wide' : 'show', v.type === 'quiz' ? 'Quick question' : v.title || title, v.type === 'quiz' ? 'circle-help' : v.type === 'film' ? 'play' : 'eye', () => render(v));
  const text = (title, words, sign) => cut(words).forEach((x, i) => add('read', title, i ? null : sign, () => (/worked example/i.test(title) ? guess : same)(el('div', { html: prose(x) }))));
  text('In short', t.what, 'book-open');
  add('read know', 'You already know this', 'smartphone', () => el('div', { html: prose(t.know) }));
  t.visuals.forEach(v => see(v, 'See it happen'));
  for (const p of t.parts) {
    const list = pairs(p.text);
    if (p.title === 'Common mistakes' && list.length > 1) { add('flip', 'Common mistakes', 'triangle-alert', () => flips(list), 'Play'); continue; }
    text(p.title, p.text);
    p.visuals.forEach(v => see(v, p.title));
    if (!/worked example/i.test(p.title) && list.length > 2 && list.length < 6 && new Set(list.map(x => x[0])).size === list.length) games.push(['Match them', () => match(list.map(([a, b]) => [a, b.replaceAll(a, '…')]))]);
  }
  const film = t.parts.flatMap(p => p.visuals).find(v => v.type === 'film' && v.scenes.length > 3), steps = t.visuals.find(v => v.steps?.length > 3);
  if (film) {
    const n = film.scenes.length, four = [0, Math.round((n - 1) / 3), Math.round((n - 1) * 2 / 3), n - 1];
    games.unshift(['Put the story in order', () => order(four.map(i => el('span', {}, scene(film, i), el('span', { html: inline(film.scenes[i].caption) }))))]);
  } else if (steps) {
    const name = Object.fromEntries(steps.nodes.map(n => [n.key, n.name]));
    games.unshift(['Put the steps in order', () => order(steps.steps.slice(0, 5).map(s => el('span', { html: s.kind === 'msg' ? `<b>${name[s.from]} → ${name[s.to]}</b> ${inline(s.label)}` : inline(s.label) })))]);
  }
  const mistakes = pages.at(-1)?.kind === 'flip' ? pages.pop() : null;
  games.slice(0, 2).forEach(([title, body]) => add('game', title, 'star', body, 'Play'));
  if (mistakes) pages.push(mistakes);
  return pages;
}

// Shows a page. Pictures and steps unfold: next() reveals one more and says whether there was one.
export function open(page) {
  const body = page.body(), box = el('section', { class: 'page ' + page.kind }, el('h2', { tabindex: '-1', html: (page.sign ? icon(page.sign) : '') + `<span>${inline(page.title)}</span>` }), body);
  if (body.more) return { box, ...body.more };
  const rest = [...body.querySelectorAll('.panels > li')].slice(1);
  rest.forEach(x => { x.hidden = true; });
  return { box, left: () => rest.length, next() {
    const li = rest.shift();
    if (!li) return false;
    li.hidden = false;
    li.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
    return true;
  } };
}
