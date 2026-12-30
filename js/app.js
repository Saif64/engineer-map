import { progressStore } from './progress.js';
import { parse } from './parse.js';
import { ROOT, calm, el, icon, inline, prose } from './dom.js';
import { pagesOf, open } from './pages.js';
import { graph } from './graph.js';

const $ = s => document.querySelector(s);
const main = $('#main');
const LEVELS = document.body.dataset.rooms ? ['Not started', 'Started', 'Solved'] : ['Not started', 'Learning', 'I can explain it'];

$('.skip').addEventListener('click', e => {
  e.preventDefault();
  main.focus({ preventScroll: true });
  scrollTo(0, 0);
});

// ---------- data and progress ----------
let MAP, BRANCHES, STAGES, ORDER, overview, room, branchOf, byId, core;
let topics = [], LINKS = []; // LINKS: pairs of lessons where one mentions the other

const store = progressStore(toast);
const { level, set: setLevel } = store;
addEventListener('storage', event => {
  if (event.key !== store.key && event.key !== null) return;
  store.refresh();
  // Keep an open exercise intact while another tab saves progress.
  if (main.matches('.graph, .list, .academy:not(.training)')) route();
});
const nextUp = () => core.find(t => level(t.id) < 2);
const named = t => t.stage ? `${core.indexOf(t) + 1}. ${t.title}` : t.title;

function toast(text) {
  const t = $('#toast');
  t.textContent = text;
  t.className = 'show';
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { t.className = ''; }, 4500);
}

// ---------- map ----------
function mapPage() {
  const layered = !ORDER && STAGES.length < BRANCHES.length; // stages hold several branches, so they get their own ring
  const known = list => `${list.filter(t => level(t.id) === 2).length} of ${list.length} done`;
  const stageOf = b => topics.find(t => t.branch === b.id && t.stage)?.stage;
  const hubs = BRANCHES.map(b => ({ key: '/' + b.id, parent: layered ? '/' + stageOf(b) : 'root', title: b.name, note: known(topics.filter(t => t.branch === b.id)), icon: b.icon, hue: b.hue }));
  const stages = layered ? STAGES.map((s, i) => ({ key: '/' + (i + 1), parent: 'root', title: s.name, note: `Stage ${i + 1}, ${known(core.filter(t => t.stage === i + 1))}`, mark: i + 1, hue: BRANCHES.find(b => stageOf(b) === i + 1).hue })) : [];
  const lessons = BRANCHES.flatMap(b => topics.filter(t => t.branch === b.id)).map(t => ({ id: t.id, parent: '/' + t.branch, title: t.title, about: t.what.split('\n')[0].split(/(?<=[.?!]) /)[0], n: t.stage ? core.indexOf(t) + 1 : 0, hue: branchOf[t.branch].hue, level: level(t.id), status: LEVELS[level(t.id)] }));
  main.className = 'graph';
  graph(main, { name: MAP.name, hubs: [...stages, ...hubs], lessons, links: LINKS, goal: nextUp()?.id, begin: core.some(t => level(t.id)) ? 'Continue with' : 'Start here' });
}

// ---------- list ----------
// One column, read from top to bottom. A stage opens in place and shows its lessons as numbered stops on a line.
const view = { open: null, y: 0 };

function listPage() {
  const goal = nextUp(), known = list => list.filter(t => level(t.id) === 2).length, done = known(core);
  view.open ??= new Set([goal?.stage]);
  const stop = t => el('li', { class: t.stage ? '' : 'extra', style: `--h:${branchOf[t.branch].hue}` },
    el('a', { class: `l${level(t.id)}`, href: '#/t/' + t.id, 'aria-label': `${named(t)}. ${LEVELS[level(t.id)]}${t.stage ? '' : ', optional'}`, 'aria-current': t === goal ? 'step' : null },
      el('i', { html: level(t.id) === 2 ? icon('check') : t.stage ? core.indexOf(t) + 1 : '' }), el('span', {}, t.title), t === goal && el('small', {}, done ? 'Next' : 'Start here')));
  const group = (b, list) => [
    b && el('h3', { style: `--h:${b.hue}`, html: `<i>${icon(b.icon)}</i>${b.name}` }),
    el('ol', { class: 'stops' }, list.filter(t => t.stage).map(stop), list.some(t => !t.stage) && el('li', { class: 'aside', style: `--h:${b.hue}` }, 'Optional, for later'), list.filter(t => !t.stage).map(stop))];
  const stage = (n, mark, name, about, body, count) => el('details', { class: 'leg', open: view.open.has(n), ontoggle: e => view.open[e.target.open ? 'add' : 'delete'](n) },
    el('summary', {}, el('b', { html: mark }), el('span', {}, el('h2', {}, name), about), el('small', {}, count), el('span', { html: icon('chevron-down') })), body);
  main.className = 'list';
  main.replaceChildren(
    el('h1', { tabindex: '-1' }, MAP.title), el('p', {}, MAP.intro),
    el('a', { class: 'begin', href: goal ? '#/t/' + goal.id : '#/t/' + core[0].id },
      el('span', {}, el('small', {}, !goal ? 'All done' : done ? 'Continue with' : 'Start here'), el('b', {}, goal ? named(goal) : 'Review from the first lesson')), el('span', { html: icon('arrow-right') })),
    el('div', { class: 'tools' }, el('small', {}, `${done} of ${core.length} lessons done`), el('button', { class: 'pill quiet', onclick: () => { const all = [...main.querySelectorAll('.leg')], open = !all.every(d => d.open); all.forEach(d => { d.open = open; }); } }, 'Open or close all stages')),
    ...STAGES.map((s, i) => {
      const list = core.filter(t => t.stage === i + 1);
      // When the path is the map, a stage holds whole branches, with their optional topics.
      const groups = ORDER ? [group(null, list)] : BRANCHES.filter(b => list.some(t => t.branch === b.id)).map(b => group(b, topics.filter(t => t.branch === b.id)));
      return stage(i + 1, String(i + 1), s.name, s.goal, el('div', {}, groups.flat(),
        el('section', { class: 'project' }, el('h3', { html: `<i>${icon('hammer')}</i>${MAP.project}, round ${i + 1}` }), el('dl', {}, [['Build', s.build], ['Break', s.break], ['Prove', s.prove]].map(([k, v]) => [el('dt', {}, k), el('dd', { html: inline(v) })]).flat()))), `${known(list)} of ${list.length}`);
    }),
    ORDER ? stage('more', icon('plus'), 'Go deeper', 'Not needed for the first round. Come back when a project makes you curious.', el('div', {}, BRANCHES.map(b => [b, topics.filter(t => t.branch === b.id && !t.stage)]).filter(([, list]) => list.length).map(([b, list]) => group(b, list)).flat()), String(topics.length - core.length)) : '',
    el('section', { class: 'others' }, el('h2', {}, 'Other maps'), MAP.others.map(m => el('p', {}, m.line + ' ', el('a', { href: m.href }, m.name), '.'))));
}

// ---------- lesson ----------
// One short page at a time. The page number is part of the address, so a reload or a link comes back to it.
let turn = null; // the keyboard's way to the open lesson

function lessonPage(t, start) {
  if (room) return room(main, t, core, level, setLevel);
  const b = branchOf[t.branch], line = t.stage ? core : topics.filter(x => x.branch === t.branch && !x.stage), after = line[line.indexOf(t) + 1] || (!t.stage && nextUp()) || null;
  const part = (kind, title, body) => ({ kind, title, body, chapter: 'Do' });
  const pages = [...pagesOf(t),
    part('check', 'Check yourself', () => {
      const answer = el('div', { class: 'answer', hidden: true, html: prose(t.a) });
      const show = el('button', { class: 'pill main', disabled: true, onclick: () => { answer.hidden = false; show.hidden = said.hidden = true; answer.scrollIntoView({ block: 'end' }); } }, 'Compare with the answer');
      const said = el('button', { class: 'pill quiet', onclick: () => { show.disabled = false; show.click(); } }, 'I said it out loud');
      const guess = el('textarea', { rows: 3, placeholder: 'Your answer, in your own words', 'aria-label': 'Your answer', oninput: () => { show.disabled = guess.value.trim().length < 12; } });
      return el('div', {}, el('div', { class: 'ask', html: prose(t.q) }), guess, el('div', { class: 'tools' }, show, said), answer);
    }),
    part('finish', 'You’ve got it when', () => {
      const status = el('div', { class: 'status', role: 'group', 'aria-label': 'Your progress' });
      const paint = () => status.replaceChildren(...LEVELS.map((name, i) => el('button', { 'aria-pressed': String(level(t.id) === i), onclick: () => { if (setLevel(t.id, i) && i === 2) { status.classList.remove('party'); void status.offsetWidth; status.classList.add('party'); toast(nextUp() ? 'Nice. This one now glows on your map.' : 'That was the last core lesson. The whole map glows.'); } paint(); } }, name)));
      paint();
      const near = LINKS.filter(l => l.includes(t.id)).map(l => byId[l.find(id => id !== t.id)]);
      return el('div', {}, el('div', { html: prose(t.got) }), el('h3', {}, 'How well do you know it?'), status,
        near.length > 0 && el('details', { class: 'refs', name: 'more' }, el('summary', {}, `${near.length} connected lesson${near.length > 1 ? 's' : ''}`, el('span', { html: icon('chevron-down') })), el('p', { class: 'near' }, near.map(x => el('a', { class: 'pill', href: '#/t/' + x.id, style: `--h:${branchOf[x.branch].hue}` }, el('i'), x.title)))),
        el('details', { class: 'refs', name: 'more' }, el('summary', {}, 'Sources, if you want more', el('span', { html: icon('chevron-down') })), t.refs.map(r => el('p', {}, el('a', { href: r.url, target: '_blank', rel: 'noopener' }, r.label), ' ', el('small', {}, new URL(r.url).hostname.replace('www.', ''))))));
    })];
  let at = Math.max(0, Math.min(pages.length - 1, (start || 1) - 1)), page;
  const dots = pages.map((p, i) => el('button', { title: p.title, 'aria-label': `Page ${i + 1}: ${p.title}`, onclick: () => go(i) }));
  const bar = el('div', { class: 'bar', role: 'group', 'aria-label': 'Pages' }, [...new Set(pages.map(p => p.chapter))].map(name => {
    const mine = dots.filter((_, i) => pages[i].chapter === name);
    return el('div', { style: `flex:${mine.length + 1}` }, el('button', { class: 'tab', onclick: () => mine[0].click() }, name), el('div', {}, mine));
  }));
  const crumb = el('p', { class: 'crumb' }, el('i', { html: icon(b.icon) }), el('b', {}, named(t)));
  const place = el('span'), card = el('div', { class: 'leaf' });
  // Swiping turns the page too. A strip of panels takes the swipe until its last panel.
  let from = null;
  card.addEventListener('touchstart', e => { from = e.target.closest('input, textarea') ? null : { x: e.touches[0].clientX, y: e.touches[0].clientY, row: card.querySelector('.frames')?.scrollLeft }; }, { passive: true });
  card.addEventListener('touchend', e => {
    const x = e.changedTouches[0].clientX - from?.x, y = e.changedTouches[0].clientY - from?.y, row = card.querySelector('.frames');
    if (!(Math.abs(x) > 60 && Math.abs(x) > 2 * Math.abs(y))) return;
    if (row && row.scrollWidth > row.clientWidth + 8 && (x < 0 ? from.row + row.clientWidth < row.scrollWidth - 8 : from.row > 8)) return;
    step(x < 0 ? 1 : -1);
  }, { passive: true });
  card.addEventListener('click', e => {
    name(); // a tap on a later step may have used up the steps
    const word = e.target.closest('mark'), it = word?.closest('.panel').querySelectorAll('.art > div')[word.className[1] - 1];
    if (it && !calm()) it.animate([{ scale: 1 }, { scale: 1.35 }, { scale: 1 }], 500);
  });
  const back = el('button', { class: 'round', 'aria-label': 'Previous page', html: icon('arrow-left'), onclick: () => go(at - 1) });
  const on = el('button', { class: 'pill main', onclick: () => step(1) });
  const name = () => { on.innerHTML = page.left() && !page.quiet ? 'Next step' + icon('plus') : at < pages.length - 1 ? 'Continue' + icon('arrow-right') : after ? `<span>Next: ${named(after)}</span>` + icon('arrow-right') : 'Back to the map'; };
  const go = (i, focus = true) => {
    if (i < 0 || i >= pages.length) return;
    card.dataset.way = i < at ? 'back' : 'on';
    at = i;
    page = open(pages[at]);
    card.replaceChildren(page.box);
    history.replaceState(null, '', `#/t/${t.id}${at ? '/' + (at + 1) : ''}`);
    bar.querySelectorAll('.tab').forEach(x => x.setAttribute('aria-pressed', String(x.textContent === pages[at].chapter)));
    dots.forEach((x, j) => { x.className = j < at ? 'past' : ''; if (j === at) x.setAttribute('aria-current', 'step'); else x.removeAttribute('aria-current'); });
    place.textContent = `${at + 1} of ${pages.length}`;
    crumb.style.visibility = at ? '' : 'hidden'; // the first page has the title itself
    back.disabled = !at;
    name();
    if (at > 1 && !level(t.id)) setLevel(t.id, 1);
    scrollTo(0, 0);
    if (focus) page.box.querySelector('h2').focus({ preventScroll: true });
  };
  const step = way => {
    if (way < 0) return go(at - 1);
    if (page.next()) return name();
    if (at < pages.length - 1) go(at + 1); else location.hash = after ? '#/t/' + after.id : overview ? '#/map' : '#/';
  };
  turn = step;
  main.className = 'lesson';
  main.style.setProperty('--h', b.hue);
  main.replaceChildren(
    el('header', {}, el('a', { class: 'round', href: overview ? '#/map' : '#/', 'aria-label': 'Close and go back to the map', html: icon('x') }), bar, place),
    crumb, el('h1', { class: 'sr' }, t.title), card, el('footer', {}, back, on));
  go(at, false);
}
// A link to another lesson shows a small preview first, so you don't lose your page.
const peek = el('aside', { class: 'peek float', popover: 'auto' });
document.body.append(peek);
main.addEventListener('click', e => {
  const link = e.target.closest('.page:not(.finish) a[href^="#/t/"]'), x = link && byId[link.hash.split('/')[2]];
  if (!x || e.metaKey || e.ctrlKey) return;
  e.preventDefault();
  peek.replaceChildren(el('small', {}, `${branchOf[x.branch].name}, ${LEVELS[level(x.id)].toLowerCase()}`), el('b', {}, named(x)), el('p', { html: inline(x.what.split('\n')[0]) }), el('a', { class: 'pill main', href: '#/t/' + x.id, html: 'Open lesson' + icon('arrow-right') }));
  peek.showPopover();
  const at = link.getBoundingClientRect(), size = peek.getBoundingClientRect();
  peek.style.left = Math.max(12, Math.min(innerWidth - size.width - 12, at.left)) + 'px';
  peek.style.top = (at.bottom + size.height + 12 < innerHeight ? at.bottom + 8 : Math.max(12, at.top - size.height - 8)) + 'px';
});
document.addEventListener('keydown', e => {
  if (!main.matches('.lesson') || e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input, textarea, select')) return;
  if (e.key === 'ArrowRight') turn(1); else if (e.key === 'ArrowLeft') turn(-1);
});

// ---------- search ----------
const box = $('#search'), results = $('#results');
function search() {
  const q = box.value.trim().toLowerCase();
  results.hidden = !q;
  if (!q) return;
  const score = t => t.title.toLowerCase().includes(q) ? 2 : [t.what, ...t.parts.map(p => p.title + p.text), t.ai, t.do, t.lab?.title].join(' ').toLowerCase().includes(q) ? 1 : 0;
  const hits = topics.map(t => [score(t), t]).filter(x => x[0]).sort((a, b) => b[0] - a[0]).slice(0, 8);
  results.replaceChildren(...(hits.length
    ? hits.map(([, t]) => el('a', { href: '#/t/' + t.id }, t.title, el('small', {}, branchOf[t.branch].name)))
    : [el('p', {}, 'Nothing found. Try a shorter word, such as “lock” or “token”.')]));
}
box.addEventListener('input', search);
box.addEventListener('focus', search);
box.addEventListener('keydown', e => { if (e.key === 'Enter') results.querySelector('a')?.click(); if (e.key === 'Escape') { box.value = ''; search(); box.blur(); } });
document.addEventListener('click', e => { if (!e.target.closest('.search') || e.target.closest('#results a')) results.hidden = true; });
document.addEventListener('keydown', e => { if (e.key === '/' && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); box.focus(); } });

// ---------- progress on another device ----------
const dialog = $('#carry-box');
$('#carry').addEventListener('click', () => {
  $('#carry-link').value = `${location.origin}${location.pathname}#/import/${store.link()}`;
  dialog.showModal();
});
$('#carry-copy').addEventListener('click', async () => {
  $('#carry-link').select();
  try { await navigator.clipboard.writeText($('#carry-link').value); toast('Link copied.'); } catch { toast('Copy the selected link by hand.'); }
});
$('#carry-reset').addEventListener('click', () => {
  if (!confirm('Clear progress on all maps in this browser? This can’t be undone.')) return;
  dialog.close();
  if (!store.clear()) return;
  route();
  toast('Progress cleared.');
});
$('#carry-close').addEventListener('click', () => dialog.close());

function importProgress(text) {
  const n = store.import(text);
  if (n === null) return;
  toast(n ? `Added progress for ${n} topic${n > 1 ? 's' : ''}.` : 'This device already has all of that progress.');
}

// ---------- routing ----------
function route() {
  if (!core) return;
  const [, page, arg, at] = location.hash.split('/');
  if (page === 'import') { importProgress(arg || ''); return location.replace('#/'); }
  const topic = page === 't' && Object.hasOwn(byId, arg) ? byId[arg] : null;
  if (page === 't' && !topic) { toast('That topic doesn’t exist.'); return location.replace('#/'); }
  if (topic) lessonPage(topic, +at);
  else if (page === 'list' || page === 'path') listPage();
  else if (overview && page !== 'map') overview(main, core, level, nextUp(), arg);
  else mapPage();
  document.title = topic ? `${topic.title} · ${MAP.name}` : MAP.name;
  document.querySelectorAll('.top nav a').forEach(a => { if (a.getAttribute('href') === (topic ? '' : main.matches('.list') ? '#/list' : overview && main.matches('.graph') ? '#/map' : '#/')) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
}
addEventListener('hashchange', () => {
  peek.hidePopover();
  if (main.matches('.list')) view.y = scrollY;
  route();
  box.value = '';
  scrollTo(0, main.matches('.list') ? view.y : 0);
  main.querySelector('h1')?.focus({ preventScroll: true });
});

try {
  const curriculum = await import(document.body.dataset.map);
  ({ MAP, BRANCHES, STAGES, ORDER } = curriculum);
  if (document.body.dataset.rooms) ({ overview, room } = await import('./security.js'));
  branchOf = Object.fromEntries(BRANCHES.map(b => [b.id, b]));
  const files = await Promise.all(BRANCHES.map(async b => {
    const r = await fetch(`${ROOT}${MAP.dir}${b.id}.md`);
    if (!r.ok) throw new Error(`${b.id}: ${r.status}`);
    return parse(await r.text(), b.id);
  }));
  topics = files.flat();
  byId = Object.fromEntries(topics.map(t => [t.id, t]));
  LINKS = [...new Set(topics.flatMap(t => [...JSON.stringify(t).matchAll(/\[\[(\w+)/g)].map(m => m[1]).filter(id => id !== t.id && byId[id]).map(id => [t.id, id].sort().join())))].map(s => s.split(','));
  core = ORDER ? ORDER.map(id => byId[id]) : topics.filter(t => t.stage);
  // Safari can get here before the styles have arrived, and the map measures the page.
  if (document.readyState !== 'complete') await new Promise(r => addEventListener('load', r, { once: true }));
  route();
} catch (e) {
  console.error(e);
  main.replaceChildren(el('p', { class: 'loading' }, 'The lessons didn’t load. Check your connection. ', el('button', { class: 'pill main', onclick: () => location.reload() }, 'Try again')));
}
