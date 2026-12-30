// The map as a living graph. A tree grows clockwise from the middle, and thin lines join lessons that mention each other.
import { ROOT, el, icon, inline, calm } from './dom.js';

const make = (tag, attrs = {}, ...kids) => {
  const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) n.setAttribute(k, v);
  n.append(...kids.filter(Boolean));
  return n;
};
const lines = (text, most) => text.split(' ').reduce((all, word) => {
  if (all.length && (all.at(-1) + ' ' + word).length <= most) all[all.length - 1] += ' ' + word; else all.push(word);
  return all;
}, []);
const symbol = (name, size) => make('use', { href: `${ROOT}icons.svg#${name}`, x: -size / 2, y: -size / 2, width: size, height: size });

let camera; // Where you were looking, kept while you read a lesson.

// hubs: [{ key, parent, title, note, icon, mark, hue }], lessons: [{ id, parent, title, about, n, hue, level, status }]
export function graph(main, { name, hubs, lessons, links, goal, begin }) {
  const nodes = [{ key: 'root', title: name, r: 44, w: 100, h: 90, kids: [] }], byKey = { root: nodes[0] };
  const add = n => { n.kids = []; n.up = byKey[n.parent]; n.up.kids.push(n); nodes.push(byKey[n.key] = n); };
  const layers = hubs.some(h => h.mark); // stages between the middle and the branches
  hubs.forEach(h => add({ ...h, r: h.mark ? 34 : 28, w: 125, h: 74 }));
  lessons.forEach(t => add({ ...t, key: t.id, lesson: true, r: t.n ? 17 : 11, w: 76, h: 50 }));

  // ---------- places ----------
  const wide = main.clientWidth > main.clientHeight, sx = wide ? 1.4 : .7, sy = wide ? .78 : 1.4;
  const weight = n => n.kids.length ? n.kids.reduce((sum, k) => sum + weight(k), 0) : 1;
  const spread = (n, from, to, depth) => {
    const mid = (from + to) / 2, far = (layers ? [0, 400, 880, 1140] : [0, 560, 840])[depth] + (n.lesson ? n.up.kids.indexOf(n) % 2 * 90 : 0);
    n.x = n.homeX = Math.sin(mid) * far * sx;
    n.y = n.homeY = -Math.cos(mid) * far * sy;
    n.vx = n.vy = 0;
    let at = from;
    for (const k of n.kids) { const next = at + (to - from) * weight(k) / weight(n); spread(k, at, next, depth + 1); at = next; }
  };
  spread(nodes[0], 0, 2 * Math.PI, 0);
  const tick = heat => {
    for (const n of nodes) {
      if (!n.up) continue;
      const dx = n.x - n.up.x, dy = n.y - n.up.y, long = Math.hypot(dx, dy) || 1, pull = (long - (n.lesson ? 160 : n.mark ? 400 : layers ? 480 : 560)) / long * .12 * heat;
      n.vx -= dx * pull + (n.x - n.homeX) * (n.lesson ? .01 : .06) * heat; n.vy -= dy * pull + (n.y - n.homeY) * (n.lesson ? .01 : .06) * heat;
      n.up.vx += dx * pull * .15; n.up.vy += dy * pull * .15;
    }
    for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i], b = nodes[j], dx = b.x - a.x || .1, dy = b.y - a.y || .1, near = dx * dx + dy * dy;
      if (near < 90000) { const push = 900 * heat / near; a.vx -= dx * push; a.vy -= dy * push; b.vx += dx * push; b.vy += dy * push; }
      // Labels are wide, so nodes keep a box free and not a circle.
      const over = a.w + b.w - Math.abs(dx), under = a.h + b.h - Math.abs(dy);
      if (over > 0 && under > 0) {
        if (over * .6 < under) { const s = Math.sign(dx) * over * .2; a.vx -= s; b.vx += s; } else { const s = Math.sign(dy) * under * .2; a.vy -= s; b.vy += s; }
      }
    }
    for (const n of nodes) {
      n.vx *= .6; n.vy *= .6;
      if (n === held || !n.up) n.vx = n.vy = 0;
      n.x += n.vx; n.y += n.vy;
    }
  };
  let held = null;
  for (let i = 0; i < 260; i++) tick(1 - i / 280);
  nodes.forEach(n => { n.homeX = n.x; n.homeY = n.y; });

  // ---------- drawing ----------
  const label = (n, most) => make('text', { class: 'label', style: `--y:${n.r + 5}px` }, ...lines(n.title, most).map(s => { const t = make('tspan', { x: 0, dy: '1.12em' }); t.textContent = s; return t; }));
  const words = (cls, text) => { const t = make('text', { class: cls, dy: '.36em' }); t.textContent = text; return t; };
  const branchLine = n => make('path', { class: n.lesson ? 'twig' : 'limb', style: `--h:${n.hue}` });
  const tree = nodes.slice(1).map(n => ({ a: n.up, b: n, line: branchLine(n) }));
  const cross = links.map(([a, b]) => ({ a: byKey[a], b: byKey[b], line: make('path', { class: 'cross' }) }));
  const edges = [...cross, ...tree];
  for (const n of nodes) {
    n.shape = n.lesson
      ? make('a', { href: '#/t/' + n.id, class: `dot l${n.level}${n.n ? '' : ' extra'}${n.id === goal ? ' goal' : ''}`, style: `--h:${n.hue}`, 'aria-label': `${n.n ? n.n + '. ' : ''}${n.title}. ${n.status}${n.n ? '' : ', optional'}` },
        make('circle', { r: n.r }), n.level === 2 ? symbol('check', n.r * 1.15) : n.n && words('n', n.n), label(n, 18))
      : make('g', { class: 'hub' + (n.up ? n.mark ? ' stage' : ' branch' : ' root'), style: n.hue == null ? null : `--h:${n.hue}`, role: 'button', tabindex: 0, 'aria-label': n.up ? `${n.title}. ${n.note}. Zoom in` : 'Show the whole map' },
        make('circle', { r: n.r }), n.icon ? symbol(n.icon, 24) : n.mark ? words('n', n.mark) : symbol('map', 32), label(n, 16));
  }
  const world = make('g', {}, ...edges.map(e => e.line), ...nodes.map(n => n.shape));
  const stage = make('svg', { class: 'web', role: 'group', 'aria-label': `${name}: the map as a graph` }, world);
  const big = main.clientWidth < 700 ? 12.5 : main.clientWidth < 1200 ? 13.5 : 16;
  stage.style.setProperty('--name', big + 'px');
  let birth = calm() || camera ? 1 : 0;
  // The way from the middle to the next lesson lights up.
  const way = new Set();
  for (let n = byKey[goal]; n; n = n.up) way.add(n);
  tree.forEach(e => { if (way.has(e.b)) e.line.classList.add('lead'); });
  nodes.forEach((n, i) => { n.phase = i * 2.4; n.sway = n.up ? n.lesson ? 9 : 5 : 0; });
  const draw = (now = 0) => {
    const grow = 1 - (1 - birth) ** 3;
    // Everything floats a little around its place, each node in its own rhythm.
    for (const n of nodes) { n.px = (n.x + Math.sin(now / 1900 + n.phase) * n.sway) * grow; n.py = (n.y + Math.cos(now / 2300 + n.phase) * n.sway) * grow; }
    for (const n of nodes) n.shape.setAttribute('transform', `translate(${n.px.toFixed(1)} ${n.py.toFixed(1)})`);
    for (const { a, b, line } of edges) {
      const mx = (a.px + b.px) / 2, my = (a.py + b.py) / 2, bend = line.classList[0] === 'limb' ? 0 : .1;
      line.setAttribute('d', `M${a.px.toFixed(1)} ${a.py.toFixed(1)}Q${(mx - (b.py - a.py) * bend).toFixed(1)} ${(my + (b.px - a.px) * bend).toFixed(1)} ${b.px.toFixed(1)} ${b.py.toFixed(1)}`);
    }
  };

  // ---------- camera ----------
  const see = c => {
    camera = c;
    world.setAttribute('transform', `translate(${main.clientWidth / 2 - c.x * c.k} ${main.clientHeight / 2 - c.y * c.k}) scale(${c.k})`);
    stage.style.setProperty('--k', c.k);
    stage.classList.toggle('far', c.k < .72);
    stage.classList.toggle('tiny', c.k < .4 && main.clientWidth < 700);
  };
  const frame = (list, room = 200) => {
    const box = [Math.min(...list.map(n => n.x - n.w)), Math.max(...list.map(n => n.x + n.w)), Math.min(...list.map(n => n.y - n.h)), Math.max(...list.map(n => n.y + n.h + 24))];
    // Room for the card: below the graph on a phone, on its left otherwise.
    const phone = main.clientWidth < 700, low = phone ? card.offsetHeight + 24 : 40, side = phone ? 0 : list === nodes ? room : 380;
    const k = Math.min(1.25, (main.clientWidth - side) / (box[1] - box[0] + 40), (main.clientHeight - low - 20) / (box[3] - box[2]));
    const c = { x: (box[0] + box[1]) / 2 - side / 2 / k, y: (box[2] + box[3]) / 2 + (low - 20) / 2 / k, k };
    // The whole map moves aside until the card hides nothing.
    const hidden = !phone && list === nodes && room < 400 && nodes.some(n => (n.x - n.r - c.x) * k + main.clientWidth / 2 < 400 && (n.y + n.r - c.y) * k + main.clientHeight / 2 > main.clientHeight - 210);
    return hidden ? frame(list, room + 40) : c;
  };
  // Names keep their size while you zoom out, so they need more room than their node. Dots move off them.
  const tidy = () => {
    const k = Math.max(.15, Math.min(1, frame(nodes).k * .97)), phone = main.clientWidth < 700, named = nodes.filter(n => n.up && (!n.lesson || n.key === goal));
    for (const n of named) {
      const rows = lines(n.title, n.lesson ? 18 : 16), size = n.mark && phone ? 0 : n.lesson ? 13 / (phone ? .7 : k) : (n.mark ? big + 2 : big) / k; // a phone hides the names of the stages
      n.half = Math.max(n.r, Math.max(...rows.map(r => r.length)) * size * .3); n.deep = n.r + 8 + rows.length * size * 1.12;
    }
    for (let round = 0; round < 120; round++) {
      for (const a of named) for (const b of nodes) {
        if (a === b || !b.up || a.lesson && !b.lesson) continue;
        const name = !b.lesson, dx = b.x - a.x, dy = b.y - a.y, half = a.half + (b.half || b.r) + 14, above = a.r + (b.deep || b.r) + 14, below = a.deep + b.r + 14;
        if (Math.abs(dx) >= half || dy <= -above || dy >= below) continue;
        const side = half - Math.abs(dx), up = dy + above, down = below - dy, part = name ? .5 : 1;
        if (side < up && side < down) { const s = side * (Math.sign(dx) || 1) * part; b.x += s; if (name) a.x -= s; }
        else { const s = (up < down ? -up : down) * part; b.y += s; if (name) a.y -= s; }
      }
      for (let i = 1; i < nodes.length; i++) for (let j = 0; j < i; j++) {
        const a = nodes[i], b = nodes[j], dx = a.x - b.x || .1, dy = a.y - b.y, gap = Math.hypot(dx, dy), need = a.r + b.r + 22;
        if (gap < need) { const s = (need - gap) / gap; if (a.lesson) { a.x += dx * s; a.y += dy * s; } }
      }
    }
    nodes.forEach(n => { n.homeX = n.x; n.homeY = n.y; });
  };
  let flight;
  const fly = to => {
    cancelAnimationFrame(flight);
    if (calm()) return see(to);
    const from = camera, start = performance.now();
    const step = now => {
      const p = Math.min(1, (now - start) / 520), e = 1 - (1 - p) ** 3, mix = key => from[key] + (to[key] - from[key]) * e;
      see({ x: mix('x'), y: mix('y'), k: mix('k') });
      if (p < 1 && stage.isConnected) flight = requestAnimationFrame(step);
    };
    flight = requestAnimationFrame(step);
  };
  const family = n => [n, ...n.kids.flatMap(family)];
  const whole = () => fly(frame(nodes));
  const zoom = (by, px = main.clientWidth / 2, py = main.clientHeight / 2) => {
    const k = Math.max(.15, Math.min(2.2, camera.k * by)), ox = px - main.clientWidth / 2, oy = py - main.clientHeight / 2;
    return { x: camera.x + ox / camera.k - ox / k, y: camera.y + oy / camera.k - oy / k, k };
  };

  // ---------- movement ----------
  let heat = 0, last = 0;
  const born = performance.now();
  stage.classList.toggle('young', !birth);
  const loop = now => {
    if (!stage.isConnected) return;
    requestAnimationFrame(loop);
    if (birth === 1 && heat < .02 && (calm() || now - last < 30)) return; // floating needs no more than 30 pictures a second
    last = now;
    if (birth < 1) { birth = Math.min(1, (now - born) / 900); stage.classList.toggle('young', birth < .85); }
    if (heat > .02) { tick(heat); if (!held) heat *= .95; }
    draw(calm() ? 0 : now);
  };

  // ---------- the card at the bottom ----------
  const card = el('aside', { class: 'peek', 'aria-live': 'polite' });
  const show = n => {
    const t = n?.lesson ? n : byKey[goal];
    card.replaceChildren(...(t ? [
      el('small', {}, t === byKey[goal] ? begin : [t.n ? `Lesson ${t.n}` : 'Optional', t.status].join(', ')),
      el('b', {}, t.title), el('p', { html: inline(t.about) }),
      el('a', { class: 'pill main', href: '#/t/' + t.id, html: 'Open lesson' + icon('arrow-right') })] : [el('b', {}, 'You finished every lesson.')]));
  };
  let lit;
  const light = n => {
    if (n === lit) return;
    lit = n;
    const near = new Set(n ? [n] : []);
    edges.forEach(e => { const on = n && (e.a === n || e.b === n); e.line.classList.toggle('on', !!on); if (on) near.add(e.a).add(e.b); });
    nodes.forEach(x => x.shape.classList.toggle('near', near.has(x)));
    stage.classList.toggle('focus', !!n);
    show(n);
  };

  // ---------- hands ----------
  const fingers = new Map();
  let moved = 0, touch = false, apart = 0;
  const local = e => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const nodeAt = e => { const shape = e.target.closest?.('.dot, .hub'); return shape && nodes.find(n => n.shape === shape); };
  stage.addEventListener('pointerdown', e => {
    if (e.button) return;
    cancelAnimationFrame(flight);
    fingers.set(e.pointerId, local(e));
    touch = e.pointerType !== 'mouse';
    if (fingers.size === 1) { moved = 0; held = nodeAt(e) || null; if (held && !held.up) held = null; }
    else { held = null; const [a, b] = [...fingers.values()]; apart = Math.hypot(a[0] - b[0], a[1] - b[1]); }
  });
  addEventListener('pointermove', function hand(e) {
    if (!stage.isConnected) return removeEventListener('pointermove', hand);
    const old = fingers.get(e.pointerId);
    if (!old) { if (e.pointerType === 'mouse' && stage.contains(e.target)) light(nodeAt(e) || null); return; }
    const now = local(e), dx = now[0] - old[0], dy = now[1] - old[1];
    fingers.set(e.pointerId, now);
    moved += Math.abs(dx) + Math.abs(dy);
    if (fingers.size === 2) {
      const [a, b] = [...fingers.values()], wideNow = Math.hypot(a[0] - b[0], a[1] - b[1]);
      see(zoom(wideNow / apart, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2));
      apart = wideNow;
    } else if (held) { if (moved > 5) { held.x += dx / camera.k; held.y += dy / camera.k; heat = .5; } }
    else see({ ...camera, x: camera.x - dx / camera.k, y: camera.y - dy / camera.k });
  });
  const lift = e => { fingers.delete(e.pointerId); held = null; };
  for (const type of ['pointerup', 'pointercancel']) addEventListener(type, function up(e) { if (stage.isConnected) lift(e); else removeEventListener(type, up); });
  stage.addEventListener('dragstart', e => e.preventDefault());
  stage.addEventListener('wheel', e => { e.preventDefault(); see(zoom(Math.exp(-e.deltaY / (e.ctrlKey ? 90 : 420)), ...local(e))); }, { passive: false });
  stage.addEventListener('click', e => {
    const n = nodeAt(e);
    if (moved > 5) return e.preventDefault();
    if (!n) return light(null);
    if (!n.lesson) return n.up ? fly(frame(family(n))) : whole();
    // A finger can't hover: the first tap shows the card, the second one opens the lesson.
    if (touch && e.detail && lit !== n) { e.preventDefault(); light(n); }
  });
  stage.addEventListener('keydown', e => { const n = nodeAt(e); if (n && !n.lesson && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); n.up ? fly(frame(family(n))) : whole(); } });
  stage.addEventListener('focusin', e => {
    const n = nodeAt(e);
    if (!n || !e.target.matches(':focus-visible')) return;
    light(n);
    fly({ x: n.x, y: n.y, k: Math.max(.9, camera.k) });
  });

  const tool = (name, text, fn) => el('button', { class: 'round', 'aria-label': text, title: text, html: icon(name), onclick: fn });
  main.replaceChildren(stage, card, el('div', { class: 'lens' }, tool('plus', 'Zoom in', () => fly(zoom(1.4))), tool('minus', 'Zoom out', () => fly(zoom(1 / 1.4))), tool('maximize', 'Show the whole map', whole)));
  // A phone can't show every label at once, so it starts at the branch of the next lesson.
  const home = () => frame(main.clientWidth < 700 && goal ? family(byKey[goal].up) : nodes);
  show(null);
  for (let i = 0; i < 4; i++) tidy(); // Moving things makes the map larger, which changes the zoom and with it the names.
  see(camera || home());
  draw();
  requestAnimationFrame(loop);
  new ResizeObserver(([{ contentRect: r }]) => { if (stage.isConnected && r.width !== seen) { seen = r.width; see(home()); } }).observe(main);
  let seen = main.clientWidth;
}
