import { progressStore } from './progress.js';
import { parse } from './parse.js';
import { ROOT, el, icon, inline, prose } from './dom.js';
import { render } from './visuals.js';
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
function lessonPage(t) {
  if (room) return room(main, t, core, level, setLevel);
  const b = branchOf[t.branch], line = t.stage ? core : topics.filter(x => x.branch === t.branch && !x.stage), at = line.indexOf(t);
  const status = el('div', { class: 'status', role: 'group', 'aria-label': 'Your progress' });
  const paint = () => status.replaceChildren(...LEVELS.map((name, i) => el('button', { 'aria-pressed': String(level(t.id) === i), onclick: () => { const saved = setLevel(t.id, i); paint(); if (saved && i === 2) toast(nextUp() ? 'Nice. Next on the core path: ' + named(nextUp()) : 'That was the last core topic. The whole path is done.'); } }, name)));
  paint();
  const part = (name, ic, body, cls = '') => el('section', { class: cls }, el('h2', { html: icon(ic) + name }), el('div', { html: prose(body) }));
  const answer = el('div', { class: 'answer', hidden: true, html: prose(t.a) });
  const show = el('button', { class: 'pill main', disabled: true, onclick: () => { answer.hidden = false; show.hidden = said.hidden = true; } }, 'Compare with the answer');
  const said = el('button', { class: 'pill quiet', onclick: () => { show.disabled = false; show.click(); } }, 'I said it out loud');
  const guess = el('textarea', { id: 'guess', rows: 3, placeholder: 'Your answer, in your own words', 'aria-label': 'Your answer', oninput: () => { show.disabled = guess.value.trim().length < 12; } });
  const step = (x, dir) => x && el('a', { href: '#/t/' + x.id, class: dir, html: `<span><small>${dir === 'begin' ? 'Next lesson' : 'Before this'}</small><b>${named(x)}</b></span>${dir === 'begin' ? icon('arrow-right') : ''}` });
  const article = el('article', {},
    part('In short', 'book-open', t.what),
    t.visuals.map(render),
    part('You already know this', 'smartphone', t.know),
    t.parts.map(p => el('section', {}, el('h2', {}, p.title), el('div', { html: prose(p.text) }), p.visuals.map(render))),
    part('What AI gets wrong', 'bot', t.ai, 'warn'),
    part('Build it or break it', 'hammer', t.do),
    el('section', { class: 'check' }, el('h2', { html: icon('circle-help') + 'Check yourself' }), el('div', { html: prose(t.q) }), guess, el('div', { class: 'tools' }, show, said), answer),
    part('You’ve got it when', 'target', t.got),
    el('section', {}, el('h2', { html: icon('external-link') + 'Sources, if you want more' }), el('ul', { class: 'refs' }, t.refs.map(r => el('li', {}, el('a', { href: r.url, target: '_blank', rel: 'noopener' }, r.label), el('small', {}, new URL(r.url).hostname.replace('www.', '')))))));
  const contents = [...article.querySelectorAll(':scope > section:not(.visual) > h2')];
  main.className = 'lesson';
  main.replaceChildren(
    el('header', { style: `--h:${b.hue}` },
      el('p', { class: 'crumb', html: `<a href="#/${overview ? 'map' : ''}"><i>${icon(b.icon)}</i>${b.name}</a> <span>${t.stage ? `Stage ${t.stage}, lesson ${core.indexOf(t) + 1} of ${core.length}` : 'Optional'}</span>` }),
      el('h1', { tabindex: '-1' }, t.title),
      t.parts.length > 0 && el('details', { class: 'contents', open: matchMedia('(min-width: 1240px)').matches }, el('summary', {}, 'In this lesson', el('span', { html: icon('chevron-down') })),
        el('ol', {}, contents.map(h => el('li', {}, el('button', { onclick: () => h.scrollIntoView({ behavior: 'smooth' }) }, h.textContent)))))),
    article,
    el('footer', {}, el('h2', {}, 'How well do you know it?'), status,
      el('nav', { class: 'onward', 'aria-label': 'Next and previous topic' }, step(line[at + 1] || (!t.stage && nextUp()), 'begin'), step(line[at - 1], 'before'))));
}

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
  const [, page, arg] = location.hash.split('/');
  if (page === 'import') { importProgress(arg || ''); return location.replace('#/'); }
  const topic = page === 't' && Object.hasOwn(byId, arg) ? byId[arg] : null;
  if (page === 't' && !topic) { toast('That topic doesn’t exist.'); return location.replace('#/'); }
  if (topic) lessonPage(topic);
  else if (page === 'list' || page === 'path') listPage();
  else if (overview && page !== 'map') overview(main, core, level, nextUp(), arg);
  else mapPage();
  document.title = topic ? `${topic.title} · ${MAP.name}` : MAP.name;
  document.querySelectorAll('.top nav a').forEach(a => { if (a.getAttribute('href') === (topic ? '' : main.matches('.list') ? '#/list' : overview && main.matches('.graph') ? '#/map' : '#/')) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
}
addEventListener('hashchange', () => {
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
