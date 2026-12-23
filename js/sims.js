// Hands-on simulators. Each one gets an empty box and fills it. Numbers are simplified models, not benchmarks.
import { el, icon, calm } from './dom.js';

const title = (box, t, hint) => box.append(el('h3', {}, t), el('p', { class: 'hint' }, hint));
const btn = (label, onclick, cls = '') => el('button', { class: 'pill ' + cls, onclick }, label);
const row = (...kids) => el('div', { class: 'tools' }, ...kids);
const fmt = n => n >= 1e12 ? (n / 1e12).toFixed(1) + ' trillion' : n >= 1e9 ? (n / 1e9).toFixed(1) + ' billion' : n >= 1e6 ? (n / 1e6).toFixed(n < 1e7 ? 1 : 0) + ' million' : Math.round(n).toLocaleString('en');

function slider(label, min, max, value, step, show, on) {
  const out = el('output');
  const input = el('input', { type: 'range', min: String(min), max: String(max), step: String(step), value: String(value), 'aria-label': label });
  const read = () => { out.textContent = show(+input.value); on?.(); };
  input.addEventListener('input', read);
  out.textContent = show(value);
  const wrap = el('label', { class: 'slider' }, el('span', {}, label), out, input);
  Object.defineProperty(wrap, 'value', { get: () => +input.value });
  return wrap;
}
function toggle(label, checked, on) {
  const input = el('input', { type: 'checkbox', checked, onchange: () => on?.(input.checked) });
  const wrap = el('label', { class: 'switch' }, input, el('span', {}, label));
  Object.defineProperty(wrap, 'on', { get: () => input.checked });
  return wrap;
}
function stats(...labels) {
  const cells = labels.map(l => el('dd'));
  const node = el('dl', { class: 'stats', 'aria-live': 'polite' }, labels.map((l, i) => el('div', {}, el('dt', {}, l), cells[i])));
  node.set = (...v) => v.forEach((x, i) => { cells[i].textContent = x; });
  return node;
}
const verdict = () => {
  const p = el('p', { class: 'verdict', 'aria-live': 'polite' });
  p.set = (text, bad) => { p.textContent = text; p.classList.toggle('bad', !!bad); };
  return p;
};
const dots = (n, cls) => { const d = el('div', { class: 'dots', 'aria-hidden': 'true' }); d.paint = f => d.replaceChildren(...Array.from({ length: n }, (_, i) => el('i', { class: f(i) || '' }))); if (cls) d.classList.add(cls); return d; };
// Runs fn every ms until the simulator leaves the page.
const every = (box, ms, fn) => { let seen = false; const t = setInterval(() => { if (box.isConnected) { seen = true; fn(); } else if (seen) clearInterval(t); }, ms); };
const log = max => { const l = el('ol', { class: 'log', 'aria-live': 'polite' }); l.add = (t, cls) => { l.prepend(el('li', { class: cls || '' }, t)); while (l.children.length > max) l.lastChild.remove(); }; return l; };

export { title, btn, row, fmt, slider, toggle, stats, verdict, dots, every, log };

export const sims = {
  race(box) {
    title(box, 'Rob the bank', 'The account holds 100. Two requests each want 80. Choose the order of their steps and get both paid.');
    let balance, paid, req;
    const out = stats('Balance', 'Paid out'), say = verdict(), history = log(8), buttons = row();
    const safe = toggle('Atomic update (the fix)', false, () => reset());
    const steps = () => safe.on
      ? [r => { if (balance >= 80) { balance -= 80; paid += 80; r.done = 'paid'; return 'subtract 80 if the balance allows it: yes, paid'; } r.done = 'refused'; return 'subtract 80 if the balance allows it: refused'; }]
      : [r => { r.seen = balance; return `reads the balance: ${balance}`; },
         r => { if (r.seen >= 80) return `checks ${r.seen} ≥ 80: fine`; r.done = 'refused'; return `checks ${r.seen} ≥ 80: refused`; },
         r => { balance = r.seen - 80; paid += 80; r.done = 'paid'; return `writes ${r.seen} − 80 = ${balance} and pays out 80`; }];
    const draw = () => {
      out.set(balance, paid);
      buttons.replaceChildren(...req.map(r => { const b = btn(r.done ? `${r.name}: ${r.done}` : `Next step of ${r.name}`, () => { history.add(`${r.name} ${steps()[r.at++](r)}`); draw(); }); b.disabled = !!r.done; return b; }), btn('Start again', reset, 'quiet'));
      if (req.every(r => r.done)) say.set(paid > 100 ? `The bank paid ${paid} from an account with 100. Each request was right on its own.` : safe.on ? 'Correct, whatever order you choose. Checking and subtracting can no longer be pulled apart.' : 'Correct this time. Now try to let both read before either one writes.', paid > 100);
      else say.set('');
    };
    const reset = () => { balance = 100; paid = 0; req = [{ name: 'A', at: 0 }, { name: 'B', at: 0 }]; history.replaceChildren(); draw(); };
    box.append(out, buttons, say, history, safe);
    reset();
  },

  latency(box) {
    title(box, 'Where does the time go?', 'The server needs only 20 ms per call. Everything else is distance and habit.');
    const chart = el('div', { class: 'waterfall' }), say = verdict();
    const draw = () => {
      const r = rtt.value, n = calls.value, setup = 2 * r, work = r + 20, bars = [];
      let t = 0;
      for (let i = 0; i < n; i++) {
        const s = !reuse.on || i === 0 ? setup : 0;
        const start = parallel.on ? (reuse.on && i ? setup : 0) : t;
        bars.push([start, s, work]);
        t = start + s + work;
      }
      const total = Math.max(...bars.map(b => b[0] + b[1] + b[2]));
      chart.replaceChildren(...bars.map(([start, s, w], i) => el('div', {}, el('i', { style: `width:${start / total * 100}%` }), el('b', { class: 'setup', style: `width:${s / total * 100}%` }), el('b', { style: `width:${w / total * 100}%` }))));
      say.set(`Total: ${total} ms. The server worked for only 20 ms per call.`, total > 1000);
    };
    const rtt = slider('Round trip', 5, 300, 150, 5, v => v + ' ms', draw), calls = slider('Calls on this screen', 1, 10, 6, 1, v => v, draw);
    const parallel = toggle('Run calls together', false, draw), reuse = toggle('Reuse one connection', false, draw);
    box.append(chart, el('p', { class: 'key' }, el('b', { class: 'setup' }), 'opening a connection (TCP + TLS 1.3)', el('b'), 'request and answer'), say, rtt, calls, row(parallel, reuse));
    draw();
  },

  lb(box) {
    title(box, 'Keep the service alive', 'Requests keep arriving. Kill a server or slow one down, and watch how long the balancer needs to notice.');
    const servers = [0, 1, 2].map(i => ({ name: 'Server ' + (i + 1), alive: true, listed: true, slow: false, busy: [], died: 0 }));
    let turn = 0, ok = 0, failed = 0, tick = 0;
    const view = el('div', { class: 'servers' }), out = stats('Answered', 'Failed'), least = toggle('Send to the least busy (not in turn)', false);
    const cards = servers.map(s => {
      const load = el('div', { class: 'load' }), state = el('small');
      const kill = btn('Kill', () => { s.alive = !s.alive; if (!s.alive) { failed += s.busy.length; s.busy = []; s.died = tick; } draw(); }), slow = btn('Slow down', () => { s.slow = !s.slow; draw(); });
      return Object.assign(el('div', { class: 'card', html: icon('server') }, el('b', {}, s.name), state, load, kill, slow), { load, state, kill, slow });
    });
    const draw = () => {
      servers.forEach((s, i) => {
        const c = cards[i];
        c.classList.toggle('dead', !s.alive);
        c.state.textContent = !s.alive ? (s.listed ? 'dead, not noticed yet' : 'dead, taken out') : !s.listed ? 'starting up' : s.slow ? 'slow' : 'healthy';
        c.load.replaceChildren(...s.busy.slice(0, 24).map(() => el('i')));
        c.kill.textContent = s.alive ? 'Kill' : 'Restart';
        c.slow.textContent = s.slow ? 'Speed up' : 'Slow down';
      });
      out.set(ok, failed);
    };
    every(box, 250, () => {
      tick++;
      for (const s of servers) {
        const before = s.busy.length;
        s.busy = s.busy.filter(end => end > tick);
        ok += before - s.busy.length;
        if (tick % 10 === 0) s.listed = s.alive; // health check every 2.5 s
      }
      const up = servers.filter(s => s.listed);
      if (!up.length) failed++;
      else {
        const s = least.on ? up.reduce((a, b) => b.busy.length < a.busy.length ? b : a) : up[turn++ % up.length];
        if (s.alive) s.busy.push(tick + (s.slow ? 40 : 4)); else failed++;
      }
      draw();
    });
    view.append(...cards);
    box.append(view, out, least);
    draw();
  },

  index(box) {
    title(box, 'Find row 47', 'The same 64 rows, twice: first without an index, then with one.');
    const cells = Array.from({ length: 64 }, (_, i) => el('i', {}, String(i + 1)));
    const grid = el('div', { class: 'cells', 'aria-hidden': 'true' }, cells), say = verdict();
    let timer;
    const clear = () => { clearInterval(timer); cells.forEach(c => { c.className = ''; }); };
    const scan = () => {
      clear(); let i = 0;
      const step = () => { cells[i].className = i === 46 ? 'hit' : 'seen'; i++; say.set(`Reading every row: ${i} looked at`); if (i === 47) { clearInterval(timer); say.set('Found after 47 rows. On a real table that could be millions.', true); } };
      if (calm()) while (i < 47) step(); else timer = setInterval(step, 45);
    };
    const tree = () => {
      clear(); let size = 64, from = 0, n = 0;
      const step = () => { size /= 4; from += Math.floor((46 - from) / size) * size; n++; cells.forEach((c, i) => { c.className = i >= from && i < from + size ? (size === 1 ? 'hit' : 'seen') : 'out'; }); say.set(size === 1 ? 'Found in 3 looks. Each look throws away three quarters of what’s left.' : `Look ${n}: only ${size} rows can still match`); if (size === 1) clearInterval(timer); };
      if (calm()) while (size > 1) step(); else { step(); timer = setInterval(step, 900); }
    };
    const out = stats('Rows read by a scan', 'Pages read with an index');
    const rows = slider('Rows in a real table', 2, 9, 6, 1, v => fmt(10 ** v), () => size());
    const size = () => out.set(fmt(10 ** rows.value), Math.max(1, Math.ceil(rows.value / Math.log10(300))));
    box.append(grid, row(btn('Scan the table', scan), btn('Use the index', tree, 'main')), say, rows, out, el('p', { class: 'hint' }, 'Assumes about 300 keys per index page.'));
    size();
  },

  idem(box) {
    title(box, 'Pay on a bad network', 'The answers get lost, so the user keeps tapping. How often do they pay?');
    let charges, key, taps;
    const out = stats('Taps', 'Charges', 'Money taken'), say = verdict(), history = log(6);
    const safe = toggle('Send an idempotency key', false, () => reset()), lossy = toggle('Lose the answers', true);
    const pay = () => {
      taps++;
      const repeat = safe.on && charges.includes(key);
      if (!repeat) charges.push(safe.on ? key : null);
      history.add(`${safe.on ? `key ${key}: ` : ''}${repeat ? 'seen before, sending the saved result' : 'new charge of 50'}${lossy.on ? ', but the answer was lost' : ', answer received'}`, repeat ? '' : 'bad');
      draw();
    };
    const draw = () => {
      out.set(taps, charges.length, charges.length * 50);
      const wanted = new Set(safe.on ? charges : charges.slice(0, 1)).size;
      say.set(!taps ? '' : charges.length > wanted ? `One purchase, charged ${charges.length} times. The server can’t tell a retry from a second purchase.` : taps > 1 && safe.on ? 'The key says “this is still the same purchase”. Tap as often as you like.' : 'Tap again, as an impatient user would.', charges.length > wanted);
    };
    const newKey = () => { key = Math.random().toString(16).slice(2, 6); };
    const reset = () => { charges = []; taps = 0; newKey(); history.replaceChildren(); draw(); };
    box.append(out, row(btn('Tap “Pay 50”', pay, 'main'), btn('Start again', reset, 'quiet')), say, history, row(safe, lossy));
    reset();
  },

  cache(box) {
    title(box, 'What a cache really buys', 'Each dot is one request in a hundred. Filled ones still reach the database.');
    const view = dots(100), out = stats('Average answer', 'Database load'), say = verdict();
    const draw = () => {
      const h = hit.value, miss = 100 - h, avg = 1 + miss / 100 * 50;
      view.paint(i => i >= h ? 'on' : '');
      out.set(avg.toFixed(1) + ' ms', fmt(rps.value * miss / 100) + ' / s');
      say.set(h >= 99 ? 'Now drop to 98% and look at the database load. One small percent doubles it.' : h === 0 ? 'This is also what happens in the minute after your cache restarts empty.' : `If the cache dies, the database suddenly gets ${fmt(100 / miss)} times its current traffic. Would it survive?`, h === 0);
    };
    const hit = slider('Hit rate', 0, 99, 90, 1, v => v + '%', draw), rps = slider('Requests per second', 100, 20000, 5000, 100, fmt, draw);
    box.append(view, out, say, hit, rps, el('p', { class: 'hint' }, 'Assumes 1 ms for the cache and 50 ms for the database.'));
    draw();
  },

  repl(box) {
    title(box, 'Where did my comment go?', 'You write to the leader. You read from a follower that’s a little behind.');
    let leader = 0, follower = 0;
    const phone = verdict(), history = log(5);
    const L = el('div', { class: 'card', html: icon('database') }, el('b', {}, 'Leader')), F = el('div', { class: 'card', html: icon('copy') }, el('b', {}, 'Follower'));
    const l = el('small'), f = el('small'); L.append(l); F.append(f);
    const draw = () => { l.textContent = `${leader} comments`; f.textContent = `${follower} comments`; F.classList.toggle('dead', follower < leader); };
    let lastWrite = -1e9;
    const post = () => { leader++; lastWrite = performance.now(); history.add(`Saved comment ${leader} on the leader`); const v = leader; setTimeout(() => { follower = Math.max(follower, v); draw(); }, lag.value * 1000); draw(); };
    const read = () => {
      const own = sticky.on && performance.now() - lastWrite < lag.value * 1000 + 500, seen = own ? leader : follower;
      history.add(`Read ${seen} comments from the ${own ? 'leader' : 'follower'}`, seen < leader ? 'bad' : '');
      phone.set(seen < leader ? 'The user: “I just posted that. Where is it?”' : 'The user sees their own comment. All good.', seen < leader);
    };
    const lag = slider('Replication lag', 0, 6, 3, .5, v => v + ' s');
    const sticky = toggle('After a write, read from the leader for a while', false);
    box.append(el('div', { class: 'servers two' }, L, F), row(btn('Post a comment', post, 'main'), btn('Refresh the list', read)), phone, history, lag, sticky);
    draw();
  },

  ring(box) {
    title(box, 'Add a server. How much moves?', 'Dots are keys, and each belongs to the next server clockwise. Compare that with the simple method, hash % N.');
    const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return (h >>> 0) / 2 ** 32; };
    const keys = Array.from({ length: 600 }, (_, i) => hash('key-' + i)), VN = 40;
    let n = 4, moved = null, movedMod = null;
    const points = c => Array.from({ length: c * VN }, (_, i) => ({ s: Math.floor(i / VN), at: hash(`server-${Math.floor(i / VN)}-${i % VN}`) })).sort((a, b) => a.at - b.at);
    const owner = (k, p) => (p.find(x => x.at >= k) || p[0]).s;
    const view = el('div', { class: 'ring' }), out = stats('Moved on the ring', 'Moved with hash % N'), shares = el('ul', { class: 'barlist' });
    const draw = () => {
      const p = points(n), own = keys.map(k => owner(k, p));
      const xy = (t, r) => [120 + r * Math.sin(t * 2 * Math.PI), 120 - r * Math.cos(t * 2 * Math.PI)].map(v => v.toFixed(1));
      view.innerHTML = `<svg viewBox="0 0 240 240" role="img" aria-label="Hash ring with ${n} servers"><circle cx="120" cy="120" r="92"/>` +
        p.map(x => { const [a, b] = xy(x.at, 86), [c, d] = xy(x.at, 98); return `<path class="s${x.s}" d="M${a} ${b}L${c} ${d}"/>`; }).join('') +
        keys.slice(0, 120).map((k, i) => { const [a, b] = xy(k, 110); return `<circle class="k s${own[i]}" cx="${a}" cy="${b}" r="3"/>`; }).join('') +
        `<text x="120" y="116">${n}</text><text x="120" y="136" class="small">servers</text></svg>`;
      shares.replaceChildren(...Array.from({ length: n }, (_, s) => { const c = own.filter(o => o === s).length / keys.length * 100; return el('li', {}, el('span', {}, 'Server ' + (s + 1)), el('b', { class: 's' + s, style: `width:${c}%` }), el('small', {}, c.toFixed(0) + '% of keys')); }));
      out.set(moved == null ? 'add a server' : moved + '%', movedMod == null ? 'add a server' : movedMod + '%');
    };
    const change = to => {
      if (to < 2 || to > 6) return;
      const a = points(n), b = points(to), pct = f => Math.round(keys.filter(f).length / keys.length * 100);
      moved = pct(k => owner(k, a) !== owner(k, b));
      movedMod = pct(k => Math.floor(k * 1e6) % n !== Math.floor(k * 1e6) % to);
      n = to; draw();
    };
    box.append(view, row(btn('Add a server', () => change(n + 1), 'main'), btn('Remove one', () => change(n - 1))), out, shares, el('p', { class: 'hint' }, 'Each server appears 40 times on the ring, so the shares come out fairly even.'));
    draw();
  },

  quorum(box) {
    title(box, 'Will the read see the write?', 'Choose how many copies must confirm a write, and how many you ask when reading.');
    const view = el('div', { class: 'servers' }), say = verdict();
    const draw = () => {
      const N = n.value, W = Math.min(w.value, N), R = Math.min(r.value, N), D = Math.min(dead.value, N), alive = N - D;
      const canW = W <= alive, canR = R <= alive;
      view.style.setProperty('--c', N);
      view.replaceChildren(...Array.from({ length: N }, (_, i) => {
        const up = i < alive, wr = canW && i < W, rd = canR && up && i >= alive - R;
        return el('div', { class: 'card' + (up ? '' : ' dead') + (wr && rd ? ' both' : ''), html: icon('database') }, el('small', {}, !up ? 'down' : [wr && 'written', rd && 'read'].filter(Boolean).join(' + ') || 'idle'));
      }));
      if (!canW || !canR) say.set(`${[!canW && 'Writes', !canR && 'Reads'].filter(Boolean).join(' and ')} stop: not enough copies are alive.`, true);
      else if (R + W > N) say.set(`R + W = ${R + W} is more than N = ${N}. The groups always overlap, so a read meets the newest write.`);
      else say.set(`R + W = ${R + W} isn’t more than N = ${N}. In the worst case shown here, the read misses the newest write.`, true);
    };
    const opt = (l, a, b, v) => slider(l, a, b, v, 1, x => x, draw);
    const n = opt('N: copies', 3, 5, 3), w = opt('W: confirm a write', 1, 5, 2), r = opt('R: ask when reading', 1, 5, 2), dead = opt('Copies that are down', 0, 3, 0);
    box.append(view, say, n, w, r, dead);
    draw();
  },

  bucket(box) {
    title(box, 'Token bucket', 'The bucket holds 8 tokens and refills steadily. Each request takes one.');
    let tokens = 8, ok = 0, no = 0;
    const view = dots(8, 'big'), out = stats('Allowed', 'Refused (429)'), say = verdict();
    const draw = () => { view.paint(i => i < Math.floor(tokens) ? 'on' : ''); out.set(ok, no); };
    const send = n => { let a = 0; for (let i = 0; i < n; i++) if (tokens >= 1) { tokens--; ok++; a++; } else no++; say.set(a === n ? (n === 1 ? '200 OK' : `All ${n} allowed: a burst is fine while there are tokens.`) : `${a} of ${n} allowed. The rest get 429 and should wait ${Math.ceil((1 - tokens) / rate.value)} s.`, a < n); draw(); };
    const rate = slider('Refill', .5, 4, 1, .5, v => v + ' per second');
    every(box, 200, () => { tokens = Math.min(8, tokens + rate.value / 5); draw(); });
    box.append(view, row(btn('Send 1', () => send(1), 'main'), btn('Send 10 at once', () => send(10))), say, out, rate);
    draw();
  },

  queue(box) {
    title(box, 'Why 95% busy feels broken', 'Move the slider slowly to the right and watch the last few percent.');
    const view = el('div', { class: 'plot' }), out = stats('Time in the system', 'Compared with an idle server', 'In progress at once'), say = verdict();
    const draw = () => {
      const u = busy.value / 100, k = 1 / (1 - u), W = 320, H = 150, X = v => 8 + v * (W - 16), Y = v => H - 8 - Math.min(v, 50) / 50 * (H - 16);
      const pts = Array.from({ length: 99 }, (_, i) => `${X(i / 100).toFixed(1)} ${Y(1 / (1 - i / 100)).toFixed(1)}`).join('L');
      view.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Latency rises steeply near full load"><path d="M${pts}"/><path class="guide" d="M${X(u)} ${H - 8}V${Y(k)}"/><circle cx="${X(u)}" cy="${Y(k)}" r="7"/></svg>`;
      out.set(Math.round(k * 50) + ' ms', k.toFixed(k < 10 ? 1 : 0) + '×', (u * k).toFixed(1));
      say.set(u < .6 ? 'Plenty of room. A burst passes unnoticed.' : u < .85 ? 'Most teams stop about here on purpose. The spare part absorbs bursts.' : u < .95 ? 'Every small burst now takes a long time to drain.' : 'The server does hardly any more work than at 85%, and everyone waits many times longer.', u >= .85);
    };
    const busy = slider('How busy the server is', 5, 98, 50, 1, v => v + '%', draw);
    box.append(view, out, say, busy, el('p', { class: 'hint' }, 'The simplest queueing model (M/M/1): one server, random arrivals, 50 ms of work per request.'));
    draw();
  },

  retry(box) {
    title(box, '1,000 clients come back', 'The service fails at second 0 and can handle 150 requests per second. When does everyone get through?');
    const view = el('div', { class: 'hist' }), out = stats('Total requests sent', 'All served after'), say = verdict();
    const run = (mode, b) => {
      let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
      const T = 130, due = Array.from({ length: T + 10 }, () => []), sent = Array(T).fill(0);
      due[0] = Array(1000).fill(0);
      let left = 1000, end = null;
      for (let t = 0; t < T; t++) {
        sent[t] = due[t].length;
        const served = t ? Math.max(0, Math.round(150 - Math.max(0, sent[t] - 150) * .15)) : 0; // refusing work costs capacity too
        due[t].forEach((tries, i) => {
          if (i < served) { left--; return; }
          const cap = Math.min(8, 2 ** tries);
          due[t + (mode === 'fixed' ? 2 : mode === 'backoff' ? cap : 1 + Math.floor(rnd() * cap))].push(tries + 1);
        });
        if (!left && end == null) end = t;
      }
      tools.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
      view.replaceChildren(...sent.slice(0, 40).map((v, t) => el('i', { class: v > 150 ? 'bad' : '', style: `height:${Math.max(v ? 2 : 0, v / 10)}%`, title: `second ${t}: ${v} requests` })));
      out.set(fmt(sent.reduce((a, b2) => a + b2)), end + ' s');
      say.set({ fixed: 'Everyone returns in the same second. The server is flooded, then idle, then flooded.', backoff: 'The waves are further apart and just as high, because all clients double their wait in step. Backoff alone doesn’t fix this.', jitter: 'Randomness breaks up the waves. The server does useful work every second, and everyone is through much sooner.' }[mode], mode !== 'jitter');
    };
    const tools = row(...[['Fixed 2 s delay', 'fixed'], ['Backoff', 'backoff'], ['Backoff + jitter', 'jitter']].map(([l, m]) => btn(l, e => run(m, e.currentTarget))));
    box.append(tools, view, el('p', { class: 'hint' }, 'Requests arriving in each of the first 40 seconds. Pink bars are more than the server can handle. In this model, refusing a request costs 15% of serving one, and waits stop growing at 8 s.'), out, say);
    run('fixed', tools.firstChild);
  },

  breaker(box) {
    title(box, 'Trip the breaker', 'Switch the partner off and keep calling. Then switch it on again and see how the service recovers.');
    let state = 'closed', fails = 0, openAt = 0, waited = 0;
    const S = ['closed', 'open', 'half-open'], view = el('div', { class: 'servers' }, S.map(s => el('div', { class: 'card' }, el('b', {}, s), el('small', {}, { closed: 'calls go through', open: 'fail at once, don’t call', 'half-open': 'let one test call through' }[s]))));
    const out = stats('Failures in a row', 'Time users spent waiting'), history = log(6), down = toggle('Partner is down', false);
    const draw = () => { [...view.children].forEach((c, i) => { c.classList.toggle('both', S[i] === state); }); out.set(fails, (waited / 1000).toFixed(1) + ' s'); };
    const call = () => {
      if (state === 'open') { history.add('Refused at once: 0 ms. The user sees the fallback.'); return draw(); }
      if (down.on) { waited += 3000; fails++; history.add('Timed out after 3,000 ms', 'bad'); if (state === 'half-open' || fails >= 3) { state = 'open'; openAt = Date.now(); history.add('Too many failures: the breaker opens'); } }
      else { waited += 50; fails = 0; history.add(state === 'half-open' ? 'Test call worked: the breaker closes' : 'OK in 50 ms'); state = 'closed'; }
      draw();
    };
    every(box, 300, () => { if (state === 'open' && Date.now() - openAt > 5000) { state = 'half-open'; history.add('5 seconds passed: ready for one test call'); draw(); } });
    box.append(view, row(btn('Call the partner', call, 'main'), down), out, history);
    draw();
  },

  hash(box) {
    title(box, 'A fingerprint for text', 'Real SHA-256, computed in your browser. Change one letter and watch about half the bits flip.');
    const input = el('input', { type: 'text', value: 'pay 50 to Bob', 'aria-label': 'Text to hash', id: 'hash-text', autocomplete: 'off', maxlength: '80' });
    const view = dots(256, 'bits'), hex = el('code', { class: 'hex' }), say = verdict();
    const sha = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))];
    const toHex = b => b.map(x => x.toString(16).padStart(2, '0')).join('');
    let last;
    const draw = async () => {
      const bytes = await sha(input.value), bits = bytes.flatMap(b => Array.from({ length: 8 }, (_, i) => b >> (7 - i) & 1));
      const diff = last ? bits.filter((b, i) => b !== last[i]).length : 0;
      view.paint(i => (bits[i] ? 'on' : '') + (last && bits[i] !== last[i] ? ' new' : ''));
      hex.textContent = toHex(bytes);
      say.set(diff ? `${diff} of 256 bits changed. Nobody can work backwards from this to the text.` : 'Now change one letter.');
      last = bits;
    };
    input.addEventListener('input', draw);
    const users = el('div', { class: 'hashes' });
    const salted = toggle('Add a random salt per user', false, () => table());
    const table = async () => {
      const rows = await Promise.all(['Ana', 'Ben'].map(async (u, i) => [u, toHex(await sha((salted.on ? ['x7f2', 'q91c'][i] : '') + 'sunshine1')).slice(0, 20) + '…']));
      users.replaceChildren(...rows.map(([u, h]) => el('p', {}, el('b', {}, u), el('code', {}, h))), el('p', { class: 'hint' }, salted.on ? 'Same password, different hashes. A ready-made list of hashes is useless now. For real passwords use a slow hash as well.' : 'Both chose “sunshine1”, and the database shows it. Crack one and you’ve cracked both.'));
    };
    box.append(input, view, hex, say, el('h3', {}, 'Why passwords need salt'), users, salted);
    draw(); table();
  },

  sqli(box) {
    title(box, 'Log in without the password', 'A pretend login with a real flaw: it glues your text into the query. Try to get in as admin.');
    const users = [{ name: 'admin', pass: 'T7#k!x' }, { name: 'mina', pass: 'river42' }];
    const field = (label, id, v) => el('input', { type: 'text', id, value: v, 'aria-label': label, placeholder: label, autocomplete: 'off', spellcheck: 'false', autocapitalize: 'off' });
    const name = field('Name', 'sqli-name', 'admin'), pass = field('Password', 'sqli-pass', 'guess');
    const query = el('div', { class: 'code sql' }), say = verdict(), safe = toggle('Use a parameterised query (the fix)', false, () => run());
    const set = (n, p) => { name.value = n; pass.value = p; run(); };
    const run = () => {
      const part = v => el('mark', {}, v);
      if (safe.on) {
        query.replaceChildren("SELECT * FROM users WHERE name = ? AND pass = ?", el('br'), 'values: ', part(name.value), ' , ', part(pass.value));
        const u = users.find(x => x.name === name.value && x.pass === pass.value);
        return say.set(u ? `Logged in as ${u.name}.` : 'Refused. Whatever you type stays a value. It can never become part of the command.');
      }
      query.replaceChildren("SELECT * FROM users WHERE name = '", part(name.value), "' AND pass = '", part(pass.value), "'");
      try {
        const test = where(`name = '${name.value}' AND pass = '${pass.value}'`), hits = users.filter(test);
        const legit = users.some(u => u.name === name.value && u.pass === pass.value);
        say.set(!hits.length ? 'Refused: no row matches.' : legit ? `Logged in as ${hits[0].name}, with the right password.` : `You’re in as ${hits[0].name}, without the password. Your text became part of the command.`, hits.length && !legit);
      } catch { say.set('Database error: broken syntax. To an attacker this is good news: it proves that their text reaches the command.', true); }
    };
    name.addEventListener('input', run); pass.addEventListener('input', run);
    box.append(el('div', { class: 'fields' }, name, pass), query, say,
      row(btn('A single quote', () => set("admin'", 'guess')), btn('Comment out the rest', () => set("admin' --", 'anything')), btn('Always true', () => set('admin', "x' OR '1'='1"))), safe,
      el('p', { class: 'hint' }, 'Runs only on this page. Real systems never store readable passwords like this demo does.'));
    run();
  },

  idor(box) {
    title(box, 'Read someone else’s order', 'You’re logged in as Mina. Your order is 1001. Change the number.');
    const orders = { 1000: ['Omar', 'running shoes', 'Lake Road 4'], 1001: ['Mina', 'headphones', 'Hill Street 12'], 1002: ['Chen', 'pregnancy test', 'Station Square 9'], 1003: ['Ruth', 'home safe', 'Mill Lane 31'] };
    const id = el('input', { type: 'number', value: '1001', id: 'idor-id', 'aria-label': 'Order number', min: '1000', max: '1004' });
    const out = el('div', { class: 'code' }), say = verdict(), safe = toggle('Server checks the owner (the fix)', false, () => run());
    const run = () => {
      const o = orders[id.value], mine = o?.[0] === 'Mina';
      const ok = o && (mine || !safe.on);
      out.textContent = ok ? `200 OK\n${JSON.stringify({ id: +id.value, customer: o[0], item: o[1], address: o[2] }, null, 2)}` : '404 Not Found';
      say.set(ok && !mine ? `That’s ${o[0]}’s private order. You were logged in, and nobody asked whether it’s yours.` : ok ? 'Your own order. Now try the numbers next to it.' : o ? 'Refused. It says 404, not 403, so you don’t even learn that the order exists.' : 'No such order.', ok && !mine);
    };
    id.addEventListener('input', run);
    const move = d => { id.value = +id.value + d; run(); };
    box.append(el('div', { class: 'url' }, el('code', {}, 'GET /orders/'), id, btn('−', () => move(-1)), btn('+', () => move(1))), out, say, safe);
    run();
  },

  estimate(box) {
    title(box, 'How big is it, really?', 'Guess the result before you move a slider.');
    const out = stats('Average', 'At peak', 'New data per year'), say = verdict();
    const steps = [1e3, 1e4, 1e5, 5e5, 1e6, 5e6, 1e7, 5e7, 1e8, 5e8];
    const bytes = b => b >= 1e15 ? (b / 1e15).toFixed(1) + ' PB' : b >= 1e12 ? (b / 1e12).toFixed(1) + ' TB' : (b / 1e9).toFixed(b < 1e10 ? 1 : 0) + ' GB';
    const draw = () => {
      const d = steps[u.value], day = d * r.value, avg = day / 86400, top = avg * peak.value, year = d * kb.value * 1e3 * 365;
      out.set(avg < 10 ? avg.toFixed(1) + ' / s' : fmt(avg) + ' / s', fmt(Math.max(1, top)) + ' / s', bytes(year));
      say.set(top < 1000 && year < 2e12 ? 'One ordinary server and one database are usually enough. Spend your energy elsewhere.' : top < 20000 && year < 2e13 ? 'Several app servers, a cache, and one strong database with replicas.' : 'Now it’s worth talking about splitting the data and spreading the load.');
    };
    const u = slider('Daily users', 0, steps.length - 1, 4, 1, v => fmt(steps[v]), draw), r = slider('Requests per user per day', 1, 200, 20, 1, v => v, draw);
    const kb = slider('New data per user per day', 1, 500, 5, 1, v => v + ' KB', draw), peak = slider('Peak compared with average', 1, 10, 5, 1, v => v + '×', draw);
    box.append(out, say, u, r, kb, peak, el('p', { class: 'hint' }, 'The advice is a rule of thumb. Heavy requests change everything, so measure.'));
    draw();
  },

  slo(box) {
    title(box, 'Spend your error budget', 'Choose a target for 30 days, then have some bad luck.');
    const targets = [99, 99.5, 99.9, 99.95, 99.99, 99.999];
    let used = 0;
    const time = m => m >= 60 ? (m / 60).toFixed(1) + ' hours' : m >= 1 ? m.toFixed(1) + ' min' : (m * 60).toFixed(0) + ' s';
    const bar = el('div', { class: 'budget' }, el('b')), out = stats('Budget for 30 days', 'Used', 'Best case with these dependencies'), say = verdict();
    const draw = () => {
      const total = 30 * 24 * 60 * (1 - targets[t.value] / 100), share = used / total * 100;
      bar.firstChild.style.width = Math.min(100, share) + '%';
      out.set(time(total), used ? time(used) : 'nothing', (99.9 / 100) ** deps.value * 100 >= 99.995 ? '100%' : ((99.9 / 100) ** deps.value * 100).toFixed(1) + '%');
      const best = .999 ** deps.value * 100;
      say.set(share > 100 ? 'The budget is gone. Stop shipping features and work on reliability.' : best < targets[t.value] ? 'You promise more than your dependencies can give. Add a fallback, or lower the promise.' : used ? 'Still within budget. Keep shipping, carefully.' : 'Nothing has happened yet.', share > 100 || best < targets[t.value]);
    };
    const t = slider('Target', 0, 5, 2, 1, v => targets[v] + '%', draw), deps = slider('Services you depend on (99.9% each)', 0, 10, 0, 1, v => v, draw);
    const lose = m => () => { used += m; draw(); };
    box.append(bar, out, say, t, deps, row(btn('Bad deploy: 5 min', lose(5)), btn('Database outage: 40 min', lose(40)), btn('New month', () => { used = 0; draw(); }, 'quiet')));
    draw();
  },

  pctl(box) {
    title(box, 'A 1% problem', 'Each dot is a page. A page is slow if any one of its calls is slow.');
    const view = dots(100), say = verdict();
    const draw = () => {
      const p = 1 - (1 - slow.value / 100) ** calls.value, n = Math.round(p * 100);
      // Spread the slow pages evenly instead of filling the grid from the top.
      view.paint(i => i * 37 % 100 < n ? 'on' : '');
      say.set(`${(p * 100).toFixed(p < .1 ? 1 : 0)}% of pages are slow, though ${(100 - slow.value).toFixed(1)}% of the calls are fine.`, p > .2);
    };
    const slow = slider('Calls that are slow', .1, 5, 1, .1, v => v.toFixed(1) + '%', draw), calls = slider('Calls per page', 1, 100, 1, 1, v => v, draw);
    box.append(view, say, calls, slow);
    draw();
  },

  canary(box) {
    title(box, 'Ship version 2', 'It has a hidden bug that you don’t know about. Roll it out step by step and read the numbers.');
    const plan = [1, 10, 50, 100]; let at, hurt, over;
    const view = dots(100), out = stats('On version 2', 'Errors on version 1', 'Errors on version 2'), say = verdict(), tools = row();
    const draw = () => {
      const share = at < 0 || over === 'back' ? 0 : plan[at];
      view.paint(i => i < share ? 'on' : '');
      out.set(share + '% of users', '0.1%', share ? '8%' : 'no data');
      if (over) return tools.replaceChildren(btn('Try again', reset, 'main'));
      tools.replaceChildren(btn(at < 0 ? 'Give it to 1%' : `Continue to ${plan[at + 1]}%`, next, at < 0 ? 'main' : ''), btn('All at once', all), ...(at < 0 ? [] : [btn('Roll back', back, 'main')]));
    };
    const next = () => { at++; hurt = plan[at] * 80; if (plan[at] === 100) return finish(); say.set(`Errors on version 2 are 80 times higher. ${fmt(hurt)} of 100,000 users have been hit so far. Continue?`, true); draw(); };
    const all = () => { at = 3; hurt = 8000; finish(); };
    const finish = () => { over = 'all'; say.set(`${fmt(hurt)} of 100,000 users were hit. The numbers were warning you from the first step.`, true); draw(); };
    const back = () => { over = 'back'; say.set(`Rolled back. ${fmt(hurt)} users were hit instead of 8,000. That’s the whole point of a canary.`); draw(); };
    const reset = () => { at = -1; hurt = 0; over = null; say.set('Everyone is on version 1. How do you want to start?'); draw(); };
    box.append(view, out, say, tools);
    reset();
  },
};

// A tiny WHERE evaluator, so the SQL injection demo reacts to anything you type instead of a list of known tricks.
export function where(sql) {
  const tokens = [];
  const re = /\s*(?:(--.*$)|'((?:[^']|'')*)'|(\d+)|(\w+)|(=|\(|\))|(\S))/gy;
  sql = sql.trim();
  for (let m; re.lastIndex < sql.length;) {
    m = re.exec(sql);
    if (!m || m[6]) throw new SyntaxError('unexpected input');
    if (m[1]) break;
    if (m[2] != null) tokens.push({ v: m[2].replaceAll("''", "'") });
    else if (m[3]) tokens.push({ v: m[3] });
    else if (m[4]) tokens.push(/^(and|or)$/i.test(m[4]) ? { op: m[4].toLowerCase() } : { col: m[4].toLowerCase() });
    else tokens.push({ op: m[5] });
  }
  let i = 0;
  const value = () => { const t = tokens[i++]; if (!t || t.op) throw new SyntaxError('value expected'); if (t.col && !['name', 'pass', 'true', 'false'].includes(t.col)) throw new SyntaxError('no such column'); return row => t.col ? (t.col === 'true' ? '1' : t.col === 'false' ? '0' : row[t.col]) : t.v; };
  const term = () => {
    if (tokens[i]?.op === '(') { i++; const e = or(); if (tokens[i++]?.op !== ')') throw new SyntaxError(') expected'); return e; }
    const a = value();
    if (tokens[i]?.op !== '=') return row => a(row) !== '0' && a(row) !== '';
    i++; const b = value();
    return row => a(row) === b(row);
  };
  const and = () => { let a = term(); while (tokens[i]?.op === 'and') { i++; const l = a, r = term(); a = row => l(row) && r(row); } return a; };
  const or = () => { let a = and(); while (tokens[i]?.op === 'or') { i++; const l = a, r = and(); a = row => l(row) || r(row); } return a; };
  const e = or();
  if (i < tokens.length) throw new SyntaxError('unexpected end');
  return e;
}
