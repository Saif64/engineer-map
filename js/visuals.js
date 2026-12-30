// The visual lesson types: films, message sequences, architecture diagrams, bars, decision trees and spot-the-bug.
// Films and diagrams are picture stories: all steps on the page at once, numbered, each beside its explanation.
import { el, icon, inline } from './dom.js';
import { sims as shared } from './sims.js';
import { sims as mobile } from './sims-mobile.js';

export const sims = { ...shared, ...mobile };

// quiz: a question, wrong answers with "-", the right one with "*", each with its reason.
function quiz(box, { question, options }) {
  const why = el('p', { class: 'why', role: 'status' });
  box.append(el('h3', { html: inline(question) }), el('div', { class: 'answers' }, options.map(o => el('button', { onclick: e => {
    e.currentTarget.className = o.right ? 'yes' : 'no';
    why.className = 'why ' + (o.right ? 'yes' : 'no');
    why.innerHTML = `<b>${o.right ? 'Right.' : 'Not quite.'}</b> ${inline(o.why)}`;
    if (o.right) box.querySelectorAll('.answers button').forEach(b => { b.disabled = true; });
  }, html: inline(o.text) }))), why);
}

export function render(visual) {
  const box = el('section', { class: 'visual ' + visual.type });
  if (visual.type === 'sim') sims[visual.name](box);
  else ({ film, seq: story, arch: story, bars, decide, spot, quiz })[visual.type](box, visual);
  return box;
}

export const scene = (film, i) => picture(film.items, film.scenes[i].state);

const TONES = { hot: 'Look here', good: 'Works', bad: 'Goes wrong' };

// A film: one big moving stage, its caption, and below it a strip with every step so far. Tap a step to go back to it.
function film(box, { items, scenes }) {
  const used = Object.keys(TONES).filter(tone => scenes.some(s => items.some(n => !s.state[n.key].hidden && s.state[n.key].tone === tone)));
  const actors = items.map(() => el('div')), line = el('p', { class: 'line', 'aria-live': 'polite' });
  let seen = 0;
  const strip = scenes.map((_, i) => el('button', { 'aria-label': `Step ${i + 1}`, disabled: i > 0, onclick: () => go(i) }, picture(items, scenes[i].state), el('i', {}, String(i + 1))));
  const go = i => {
    seen = Math.max(seen, i);
    items.forEach((n, j) => {
      const s = scenes[i].state[n.key];
      actors[j].className = `actor ${n.shape} ${s.tone}${s.hidden ? ' gone' : ''}`;
      actors[j].style.cssText = place(s);
      actors[j].innerHTML = (n.icon ? icon(n.icon) : '') + `<span>${inline(s.label)}</span>`;
    });
    line.innerHTML = `<b>${i + 1}</b><span>${inline(scenes[i].caption)}</span>`;
    strip.forEach((b, j) => { b.disabled = j > seen; b.setAttribute('aria-pressed', String(j === i)); });
  };
  box.append(line, el('div', { class: 'screen big', 'aria-hidden': 'true' }, actors), el('div', { class: 'strip' }, strip),
    el('p', { class: 'legend' }, used.map(tone => el('span', { class: tone }, TONES[tone]))));
  box.more = { left: () => scenes.length - 1 - seen, next: () => seen < scenes.length - 1 && (go(seen + 1), true) };
  go(0);
}

const place = s => `left:${s.x}%;top:${s.y}%;width:${s.w}%;height:${s.h}%`;
const picture = (items, state) => el('div', { class: 'screen', 'aria-hidden': 'true' }, items.filter(n => !state[n.key].hidden)
  .map(n => el('div', { class: `actor ${n.shape} ${state[n.key].tone}`, style: place(state[n.key]), html: (n.icon ? icon(n.icon) : '') + `<span>${inline(state[n.key].label)}</span>` })));

// A diagram as a numbered list: who, does what, to whom, and why it matters.
function story(box, { type, nodes, steps }) {
  if (type === 'arch') overview(box, { nodes, steps });
  const byKey = names(nodes), who = k => el('b', { html: icon(byKey[k].icon) + `<span>${byKey[k].name}</span>` });
  box.append(el('ol', { class: 'panels' }, steps.map(s => {
    const alone = s.kind !== 'msg' || s.from === s.to;
    return el('li', { class: (s.bad ? 'bad' : '') + (s.lost ? ' lost' : '') },
      el('div', { class: alone ? 'act alone' : 'act' }, alone ? (s.keys || [s.from]).map(who) : who(s.from), el('em', { html: inline(s.label) }), alone ? null : who(s.to)),
      el('p', { html: inline(s.caption) }));
  })));
}

const names = nodes => Object.fromEntries(nodes.map(n => [n.key, n]));

const SVG = 'http://www.w3.org/2000/svg';

// The nodes in their places. path(s) is the line for step s, once the board is on the page.
function board(nodes) {
  const cols = Math.max(...nodes.map(n => n.x)) + 1, byKey = names(nodes);
  const cards = Object.fromEntries(nodes.map(n => [n.key,
    el('div', { class: 'node', style: `grid-column:${n.x + 1};grid-row:${n.y + 1}`, html: icon(n.icon) + `<span>${n.name}</span>` })]));
  const svg = document.createElementNS(SVG, 'svg');
  const stage = el('div', { class: 'stage', style: `--cols:${cols}` }, svg, Object.values(cards));

  const path = (s) => {
    const r = stage.getBoundingClientRect(), p = byKey[s.from], q = byKey[s.to];
    const rect = k => { const b = cards[k].getBoundingClientRect(); return { x: b.x - r.x + b.width / 2, y: b.y - r.y + b.height / 2, w: b.width / 2 + 5, h: b.height / 2 + 5 }; };
    const a = rect(s.from), b = rect(s.to);
    // Go around a node that sits between two others in the same column or row.
    if (p.x === q.x && Math.abs(p.y - q.y) > 1) {
      const side = p.x === 0 ? 1 : -1, out = a.w + 26;
      return `M${a.x + side * a.w} ${a.y} C${a.x + side * out} ${a.y} ${b.x + side * out} ${b.y} ${b.x + side * b.w} ${b.y}`;
    }
    if (p.y === q.y && Math.abs(p.x - q.x) > 1) return `M${a.x} ${a.y + a.h} C${a.x} ${a.y + a.h + 34} ${b.x} ${b.y + b.h + 34} ${b.x} ${b.y + b.h}`;
    const dx = b.x - a.x, dy = b.y - a.y;
    const cut = o => Math.min(dx ? o.w / Math.abs(dx) : 1, dy ? o.h / Math.abs(dy) : 1);
    const s1 = cut(a), s2 = cut(b);
    return `M${a.x + dx * s1} ${a.y + dy * s1} L${b.x - dx * s2} ${b.y - dy * s2}`;
  };
  return { stage, svg, cards, path };
}

const head = (id, cls) => `<marker id="${id}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path class="${cls}" d="M0 0L10 5L0 10z"/></marker>`;

// All connections at once. Each carries the numbers of its steps in the list below.
function overview(box, { nodes, steps }) {
  const { stage, svg, cards, path } = board(nodes), roads = {};
  steps.forEach((s, i) => {
    if (s.kind !== 'msg' || s.from === s.to) return (s.keys || [s.from]).forEach(k => { const num = cards[k].querySelector('.num'); num ? num.append(` · ${i + 1}`) : cards[k].append(el('i', { class: 'num' }, String(i + 1))); });
    const road = roads[[s.from, s.to].sort()] ??= { first: s, steps: [], num: el('i', { class: 'num' }) };
    road.steps.push(s);
    road.num.append((road.steps.length > 1 ? ' · ' : '') + (i + 1));
  });
  const all = Object.values(roads);
  stage.classList.add('overview');
  stage.ariaHidden = 'true'; // the list below says the same in words
  stage.append(...all.map(r => r.num));
  box.append(stage);
  new ResizeObserver(() => {
    const { width, height } = stage.getBoundingClientRect();
    if (!width) return;
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    svg.innerHTML = `<defs>${head('head', 'tip')}${head('head-bad', 'tip bad')}</defs>` + all.map(r => {
      const bad = r.steps.every(s => s.bad), tip = `url(#head${bad ? '-bad' : ''})`, back = r.steps.some(s => s.from !== r.first.from);
      return `<path class="now${bad ? ' bad' : ''}" d="${path(r.first)}" marker-end="${tip}" ${back ? `marker-start="${tip}"` : ''}/>`;
    }).join('');
    // A number sits above the middle of a level line and on the middle of an upright one. Slanting lines may cross, so theirs sits nearer to the start.
    const at = stage.getBoundingClientRect(), taken = [...stage.querySelectorAll('.node .num')].map(n => n.getBoundingClientRect()).map(r => ({ x: r.x + r.width / 2 - at.x, y: r.y + r.height / 2 - at.y }));
    svg.querySelectorAll(':scope > path').forEach((line, i) => {
      const long = line.getTotalLength(), a = line.getPointAtLength(0), b = line.getPointAtLength(long);
      const level = Math.abs(a.y - b.y) < 8, upright = Math.abs(a.x - b.x) < 8;
      const spots = (level || upright ? [.5, .3, .7] : [.3, .7, .5]).map(t => line.getPointAtLength(long * t)).map(p => ({ x: p.x, y: p.y - (level ? 18 : 0) }));
      const spot = spots.find(p => taken.every(q => Math.abs(p.x - q.x) > 34 || Math.abs(p.y - q.y) > 24)) || spots[0];
      taken.push(spot);
      all[i].num.style.cssText = `left:${spot.x}px;top:${spot.y}px`;
    });
  }).observe(stage);
}

function bars(box, { caption, unit, scale, rows }) {
  const max = Math.max(...rows.map(r => r.value));
  const width = v => scale === 'log' ? Math.max(2, Math.log10(v + 1) / Math.log10(max + 1) * 100) : Math.max(1.5, v / max * 100);
  box.append(el('h3', {}, caption), el('ul', { class: 'barlist' }, rows.map(r =>
    el('li', {}, el('span', {}, r.label), el('b', { style: `width:${width(r.value)}%` }),
      el('small', {}, scale === 'log' ? r.note : `${r.value} ${unit}: ${r.note}`)))));
}

function decide(box, { caption, questions }) {
  const trail = el('ol', { class: 'trail' }), body = el('div', { 'aria-live': 'polite' });
  const again = el('button', { class: 'pill', html: icon('rotate-ccw') + 'Start over', onclick: () => { trail.replaceChildren(); ask('1'); } });
  const ask = id => {
    const q = questions[id];
    again.hidden = id === '1';
    body.replaceChildren(el('p', { class: 'ask' }, q.text), el('div', { class: 'options' }, q.options.map(o =>
      el('button', { onclick: () => {
        trail.append(el('li', {}, `${q.text} `, el('b', {}, o.label)));
        if (o.to) return ask(o.to);
        body.replaceChildren(el('p', { class: 'result', html: inline(o.result) }));
        again.hidden = false;
      } }, o.label))));
  };
  box.append(el('h3', {}, caption), trail, body, again);
  ask('1');
}

function spot(box, { caption, code, explain }) {
  let misses = 0;
  const say = el('p', { class: 'say', 'aria-live': 'polite' });
  const found = () => {
    lines.forEach((l, i) => { l.disabled = true; l.classList.toggle('hit', code[i].bad); });
    say.innerHTML = inline(explain);
    say.className = 'say result';
    show.hidden = true;
  };
  const show = el('button', { class: 'pill', hidden: true, onclick: found }, 'Show me');
  const lines = code.map(c => el('button', { onclick: e => {
    if (c.bad) return found();
    e.currentTarget.classList.add('miss');
    say.textContent = ++misses === 1 ? 'Not that one. Imagine it running twice, or with hostile input.' : 'Not that one either. Keep looking.';
    show.hidden = misses < 2;
  } }, c.text));
  box.append(el('h3', {}, caption), el('div', { class: 'code' }, lines), say, show);
}
