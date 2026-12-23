// Simulators for the mobile map. Same rules as sims.js: simplified models, not benchmarks.
import { el, icon, calm } from './dom.js';
import { title, btn, row, fmt, slider, toggle, stats, verdict, dots, every, log } from './sims.js';

// A row of buttons of which one is active.
function choice(options, on) {
  const wrap = row(...options.map(([label, value]) => btn(label, () => pick(value))));
  const pick = value => { wrap.value = value; [...wrap.children].forEach((b, i) => b.setAttribute('aria-pressed', String(options[i][1] === value))); on?.(value); };
  wrap.pick = pick;
  return wrap;
}
const mb = n => n >= 1000 ? (n / 1000).toFixed(1) + ' GB' : n >= 10 ? Math.round(n) + ' MB' : n.toFixed(n < 1 ? 2 : 1) + ' MB';

// WCAG 2 contrast ratio of two #rrggbb colours.
export function contrastRatio(a, b) {
  const light = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
  const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x);
  return (hi + .05) / (lo + .05);
}

// Two offline edits of one record, joined by one rule. B is always the later one.
export function mergeEdits(base, a, b, rule) {
  const lost = [], result = { ...base };
  for (const k of Object.keys(base)) {
    const inA = k in a, inB = k in b;
    if (rule === 'last') { result[k] = inB ? b[k] : base[k]; if (inA && a[k] !== result[k]) lost.push(k); }
    else if (inA && inB && rule === 'operation' && typeof base[k] === 'number') result[k] = base[k] + (a[k] - base[k]) + (b[k] - base[k]);
    else if (inA && inB) { result[k] = b[k]; if (a[k] !== b[k]) lost.push(k); }
    else result[k] = inA ? a[k] : inB ? b[k] : base[k];
  }
  return { result, lost };
}

export const sims = {
  death(box) {
    title(box, 'Will the draft survive?', 'Choose where the typed text is kept, then do something to the app.');
    const homes = { screen: ['home'], memory: ['home', 'rotate'], saved: ['home', 'rotate', 'kill'], disk: ['home', 'rotate', 'kill', 'swipe'] };
    const draft = el('input', { type: 'text', value: 'Rent for March', 'aria-label': 'Draft text' }), say = verdict();
    const where = choice([['In the screen', 'screen'], ['In memory', 'memory'], ['In saved state', 'saved'], ['In the database', 'disk']], () => { draft.value = 'Rent for March'; say.set('The draft is back. Now do something to the app.'); });
    const act = (what, name) => () => {
      const ok = homes[where.value].includes(what);
      if (!draft.value) draft.value = 'Rent for March';
      if (!ok) draft.value = '';
      say.set(ok ? (what === 'swipe' ? `${name}: still there. Right for a payment, and perhaps odd for a half-typed search.` : `${name}: still there.`)
        : what === 'swipe' ? `${name}: gone. The user closed the app on purpose, so for a draft that can be fine.`
          : what === 'kill' ? `${name}: gone. The user only looked at another app for a minute.` : `${name}: gone. All they did was turn the phone.`, !ok && what !== 'swipe');
    };
    box.append(where, draft, row(btn('Turn the phone', act('rotate', 'Turned')), btn('Go home and back', act('home', 'Back from home')), btn('System kills it, come back', act('kill', 'New process'), 'main'), btn('Swipe it away, open again', act('swipe', 'Fresh start'))), say,
      el('p', { class: 'hint' }, 'How it works on Android when the system builds the screen again after a turn. Many toolkits, Flutter included, keep the screen in that case. No toolkit keeps memory after a kill.'));
    where.pick('memory');
  },

  leak(box) {
    title(box, 'Forty visits to one screen', 'Each visit needs 12 MB. The app may use 256 MB.');
    let held = 0, waste = 0, dead = false;
    const bar = el('div', { class: 'budget' }, el('b')), out = stats('Memory', 'Screens still held', 'Waiting for collection'), say = verdict();
    const draw = () => { const m = 60 + 12 * (held + waste); bar.firstChild.style.width = Math.min(100, m / 2.56) + '%'; out.set(m + ' MB', held, waste); };
    const visit = n => () => {
      if (dead) { held = waste = 0; dead = false; }
      for (let i = 0; i < n && !dead; i++) { if (fix.on) { if (++waste > 6) waste = 0; } else held++; if (60 + 12 * (held + waste) > 256) dead = true; }
      say.set(dead ? 'The system ended the app. In the reports it may not even look like a crash.' : fix.on ? 'Memory goes up and comes down again. The low points stay the same: no leak.' : 'It only ever goes up. The listener still points to each closed screen.', dead || !fix.on);
      draw();
    };
    const collect = () => { waste = 0; say.set(held ? `Collected. ${held} closed screens stay, because something still points to them. That’s the leak.` : 'Collected. Nothing is left over.', held > 0); draw(); };
    const fix = toggle('Remove the listener when the screen closes', false, () => { held = waste = 0; dead = false; say.set(''); draw(); });
    box.append(bar, out, say, row(btn('Open and close', visit(1), 'main'), btn('10 times', visit(10)), btn('Force a collection', collect)), fix);
    draw();
  },

  loop(box) {
    title(box, 'What prints next?', 'Tap the letters in the order in which they’ll be printed.');
    const code = ["print('A');", "timer(0 ms, () => print('B'));", "microtask(() => print('C'));", "go();   // async: print('D'); await nothing; print('E');", "print('F');"];
    const order = 'ADFCEB', why = { A: 'Plain code runs at once.', D: 'An async function runs like plain code until its first await.', F: 'Still the same task. Nothing can come in between.', C: 'The task is over. Now the small fast queue is emptied, oldest first.', E: 'The rest of go() went into the fast queue when it reached the await.', B: 'A timer of zero still waits for its turn as a new task, after the fast queue.' };
    let at, misses;
    const say = verdict(), printed = el('div', { class: 'code', 'aria-live': 'polite' }), keys = row();
    const draw = () => { printed.textContent = 'Printed: ' + (order.slice(0, at) || '…'); [...keys.children].forEach(b => { b.disabled = order.indexOf(b.textContent) < at; }); };
    const guess = l => () => {
      if (l === order[at]) { at++; say.set(why[l] + (at === 6 ? (misses ? ` Done, with ${misses} wrong ${misses === 1 ? 'guess' : 'guesses'}. Start again until it’s none.` : ' All six right.') : '')); }
      else { misses++; say.set(`Not ${l} yet. ${at < 3 ? 'The current task isn’t finished.' : 'Look at the fast queue first.'}`, true); }
      draw();
    };
    const reset = () => { at = misses = 0; say.set(''); draw(); };
    keys.append(...'ABCDEF'.split('').map(l => btn(l, guess(l))));
    box.append(el('div', { class: 'code' }, code.join('\n')), keys, printed, say, btn('Start again', reset, 'quiet'));
    reset();
  },

  stale(box) {
    title(box, 'Type “bka” quickly', 'Three searches start. The first is the slowest: 2.4 s, then 1.2 s, then 0.5 s.');
    let newest = 0, shown = '';
    const out = stats('In the search box', 'Results on the screen'), say = verdict(), history = log(8);
    const draw = typed => out.set(typed || '…', shown ? `for “${shown}”` : 'none');
    const run = () => {
      const turn = newest += 10; // a new run makes every older answer stale
      shown = ''; history.replaceChildren(); say.set('Typing…'); go.disabled = true;
      [['b', 2400], ['bk', 1200], ['bka', 500]].forEach(([q, wait], i) => {
        setTimeout(() => { newest = turn + i; history.add(`ask for “${q}”`); draw(q); }, i * 250);
        setTimeout(() => {
          const old = turn + i !== newest;
          if (old && fix.on) history.add(`answer for “${q}”: too old, ignored`);
          else { shown = q; history.add(`answer for “${q}”: shown`, old ? 'bad' : ''); }
          draw('bka');
          if (q === 'b') { go.disabled = false; say.set(shown === 'bka' ? 'Right. Late answers still arrive, but only the newest question may change the screen.' : `The box says “bka”, the results are for “${shown}”. Every request worked. Only the order was wrong.`, shown !== 'bka'); }
        }, i * 250 + wait);
      });
    };
    const go = btn('Type b, k, a', run, 'main'), fix = toggle('Ignore answers to old questions (the fix)', false);
    box.append(row(go, fix), out, say, history);
    draw('');
  },

  debounce(box) {
    title(box, 'Too many events', 'Tap the pad quickly, pause, and tap again. Each line follows a different rule.');
    const lanes = [['Every event', []], ['Debounce: after 400 ms of quiet', []], ['Throttle: at most one per 400 ms', []], ['Latest only: each takes 900 ms', []]];
    let quiet = null, busy = 0, waiting = false;
    const view = el('div', { class: 'lanes4' }, lanes.map(([name]) => el('div', {}, el('small', {}, name), el('div', { class: 'track' })))), out = stats('Events', 'Debounce', 'Throttle', 'Latest');
    const counts = [0, 0, 0, 0], hit = i => { lanes[i][1].push(performance.now()); counts[i]++; };
    const fire = () => { const t = performance.now(); hit(0); quiet = t; if (t - (lanes[2][1].at(-1) ?? -1e9) >= 400) hit(2); waiting = true; };
    every(box, 60, () => {
      const t = performance.now();
      if (quiet && t - quiet >= 400) { hit(1); quiet = null; }
      if (waiting && t >= busy) { hit(3); waiting = false; busy = t + 900; }
      lanes.forEach(([, list], i) => { while (list.length > 1 && t - list[0] > 6000) list.shift(); view.children[i].lastChild.replaceChildren(...list.filter(x => t - x < 6000).map(x => el('i', { style: `left:${100 - (t - x) / 60}%` }))); });
      out.set(...counts);
    });
    box.append(btn('Tap here, fast', fire, 'main wide'), row(btn('Send 12 events in 1.2 s', () => { for (let i = 0; i < 12; i++) setTimeout(fire, i * 100); })), view, out,
      el('p', { class: 'hint' }, 'The last six seconds. Debounce waits for quiet, so during a long burst it says nothing at all.'));
  },

  jam(box) {
    title(box, 'Freeze this page', 'This one is real. The dot moves in the page’s own main thread, like a screen in your app.');
    const dot = el('i'), track = el('div', { class: 'jam', 'aria-hidden': 'true' }, dot), out = stats('Longest pause', 'Frames lost', 'Your taps'), say = verdict();
    let last = 0, worst = 0, lost = 0, taps = 0, seen = false;
    const work = ms => { const end = Date.now() + ms; let x = 0; while (Date.now() < end) x += Math.sqrt(x + 1); return x; };
    const frame = now => {
      if (box.isConnected) seen = true; else if (seen) return;
      if (last && !document.hidden) { const gap = now - last; if (gap > 50 && gap < 5000) { worst = Math.max(worst, gap); lost += Math.round(gap / 16.7) - 1; } }
      last = now;
      if (!calm()) dot.style.left = 50 + 46 * Math.sin(now / 500) + '%';
      out.set(Math.round(worst) + ' ms', lost, taps);
      requestAnimationFrame(frame);
    };
    const here = btn('Work here for 1.5 s', () => { say.set('Working on the main thread…'); setTimeout(() => { work(1500); say.set('Nothing moved, and taps had to wait in the queue. The work was right. The place was wrong.', true); }, 60); }, 'main');
    const there = btn('Work on another thread', () => {
      say.set('Working elsewhere. Keep tapping.');
      const url = URL.createObjectURL(new Blob(['const e=Date.now()+1500;while(Date.now()<e);postMessage(1)'])), w = new Worker(url);
      w.onmessage = () => { w.terminate(); URL.revokeObjectURL(url); say.set('The same 1.5 seconds of work, and the page stayed alive.'); };
    });
    box.append(track, row(here, there, btn('Tap me meanwhile', () => { taps++; })), out, say, btn('Reset', () => { worst = lost = taps = 0; say.set(''); }, 'quiet'));
    requestAnimationFrame(frame);
  },

  frames(box) {
    title(box, 'Thirty frames', 'Each bar is one frame. Above the line it’s late, and the old picture stays.');
    const view = el('div', { class: 'hist' }), out = stats('Budget', 'Average', 'Late frames'), say = verdict();
    const draw = () => {
      const budget = fast.on ? 8.33 : 16.67, list = Array.from({ length: 30 }, (_, i) => work.value + (i % 10 === 6 ? spike.value : 0) + (i * 7 % 5) * .3);
      const late = list.filter(t => t > budget).length, avg = list.reduce((a, b) => a + b) / 30, p = budget / 60 * 100;
      view.style.background = `linear-gradient(to top, transparent ${p}%, var(--soft) ${p}%, var(--soft) calc(${p}% + 1.5px), transparent calc(${p}% + 1.5px))`;
      view.replaceChildren(...list.map(t => el('i', { class: t > budget ? 'bad' : '', style: `height:${Math.min(100, t / .6)}%` })));
      out.set(budget.toFixed(1) + ' ms', avg.toFixed(1) + ' ms', `${late} of 30`);
      say.set(!late ? 'Smooth. Every picture is ready in time.' : avg < budget ? 'The average is inside the budget, and people still see a hiccup. Averages hide jank.' : 'Most frames are late. No single fix for one spike will help here: do less in every frame.', late > 0);
    };
    const work = slider('Work in every frame', 2, 30, 7, .5, v => v + ' ms', draw), spike = slider('Extra in every tenth frame', 0, 50, 0, 1, v => v + ' ms', draw), fast = toggle('120 Hz screen', false, draw);
    box.append(view, out, say, work, spike, fast);
    draw();
  },

  recycle(box) {
    title(box, '5,000 payments', 'A real list. Scroll it and watch how many rows exist.');
    const N = 5000, H = 40;
    let built = 0;
    const inner = el('div', { class: 'rowsbox' }), view = el('div', { class: 'scroller', tabindex: '0', role: 'region', 'aria-label': 'List of payments' }, inner), out = stats('Rows that exist', 'Built so far', 'Time to build'), say = verdict();
    const make = i => { built++; return el('div', { style: `top:${i * H}px` }, el('b', {}, `Payment ${i + 1}`), el('span', {}, `${(i * 37 % 900 + 10)}.00`)); };
    const live = new Map();
    const draw = () => {
      if (all.on) return;
      const from = Math.max(0, Math.floor(view.scrollTop / H) - 3), to = Math.min(N, from + Math.ceil(view.clientHeight / H) + 6), t = performance.now();
      for (const [i, n] of live) if (i < from || i >= to) { n.remove(); live.delete(i); }
      for (let i = from; i < to; i++) if (!live.has(i)) { const n = make(i); live.set(i, n); inner.append(n); }
      out.set(live.size, fmt(built), (performance.now() - t).toFixed(1) + ' ms');
    };
    const all = toggle('Build all rows at once (the mistake)', false, () => {
      live.clear(); inner.replaceChildren(); built = 0;
      if (all.on) { const t = performance.now(); inner.append(...Array.from({ length: N }, (_, i) => make(i))); void inner.offsetHeight; out.set(fmt(N), fmt(built), (performance.now() - t).toFixed(0) + ' ms'); say.set('It scrolls, but all 5,000 rows were built before you saw the first. On a slow phone, with pictures, this is a frozen screen.', true); }
      else { say.set('Only the visible rows and a few more. The bar on the side is a trick: the empty space is as high as 5,000 rows.'); draw(); }
    });
    view.addEventListener('scroll', draw, { passive: true });
    inner.style.height = N * H + 'px';
    box.append(view, out, say, all);
    say.set('Only the visible rows and a few more. The bar on the side is a trick: the empty space is as high as 5,000 rows.');
    requestAnimationFrame(draw);
  },

  bitmap(box) {
    title(box, 'What does a picture weigh?', '4 bytes for each pixel, whatever the size of the file.');
    const out = stats('Decoded as it is', 'Decoded to fit', 'Difference'), bar = el('ul', { class: 'barlist' }), say = verdict();
    const draw = () => {
      const px = Math.min(size.value * 3, Math.sqrt(mp.value * 1e6 * 4 / 3)), raw = mp.value * 4 * n.value, fit = px * px * .75 * 4 / 1e6 * n.value;
      out.set(mb(raw), mb(fit), Math.round(raw / fit) + '×');
      bar.replaceChildren(...[['As it is', raw], ['To fit', fit]].map(([l, v]) => el('li', {}, el('span', {}, l), el('b', { style: `width:${Math.max(1, Math.min(100, v / Math.max(raw, 256) * 100))}%` }))));
      say.set(raw > 256 ? `Decoded as they are, these pictures need ${mb(raw)}. Many phones give an app about 256 MB, so it would be closed.` : 'It fits for now. Add a few more pictures, or a better camera.', raw > 256);
    };
    const mp = slider('Camera', 1, 50, 12, 1, v => v + ' megapixels', draw), size = slider('Shown at', 24, 400, 120, 8, v => v + ' dp wide', draw), n = slider('Pictures on the screen', 1, 60, 20, 1, v => v, draw);
    box.append(out, bar, say, mp, size, n, el('p', { class: 'hint' }, 'Pictures in 4:3, on a screen with 3 pixels per dp.'));
    draw();
  },

  constraints(box) {
    title(box, 'Parent and child', 'The parent offers limits. The child picks a size inside them.');
    const child = el('div', { class: 'child' }), parent = el('div', { class: 'parent' }, child), talk = el('div', { class: 'code' }), say = verdict();
    const draw = () => {
      const max = p.value, greedy = c.value > 400, wish = greedy ? Infinity : c.value, mode = rule.value, W = 320;
      const got = mode === 'exact' ? max : mode === 'free' ? wish : Math.min(wish, max);
      const limits = mode === 'exact' ? `exactly ${max}` : mode === 'free' ? '0 to unlimited' : `0 to ${max}`, broken = got === Infinity;
      parent.style.width = max / W * 100 + '%';
      child.style.width = Math.min(got / max * 100, W / max * 100) + '%';
      child.classList.toggle('over', got > max);
      talk.textContent = `parent: your width may be ${limits}\nchild:  I’d like ${greedy ? 'as much as there is' : wish}\nresult: ${broken ? 'no answer' : got}`;
      say.set(broken ? '“As much as there is” of an unlimited space isn’t a number. This is the famous unbounded error.' : got > max ? 'The parent set no limit, and the child is wider than its place: an overflow.' : mode === 'exact' && got !== wish ? 'The child’s wish doesn’t count. That’s why a width sometimes seems to be ignored.' : got < wish ? 'The child wanted more and got the maximum.' : 'The wish fits inside the limits.', broken || got > max);
    };
    const p = slider('Width of the parent', 80, 320, 200, 10, v => v, draw), c = slider('The child’s wish', 40, 410, 150, 10, v => v > 400 ? 'as much as there is' : v, draw);
    const rule = choice([['Up to its own width', 'loose'], ['Exactly its width', 'exact'], ['No limit (a scroll view)', 'free']], draw);
    box.append(el('div', { class: 'stagebox' }, parent), talk, say, rule, p, c);
    rule.pick('loose');
  },

  radio(box) {
    title(box, 'One minute of radio', 'Each dot is a second. After sending, the radio stays awake for about ten more.');
    const view = dots(60), out = stats('Sends per minute', 'Radio awake', 'Data sent'), say = verdict();
    const draw = () => {
      const k = n.value, sends = batch.on ? [0] : Array.from({ length: k }, (_, i) => Math.floor(i * 60 / k));
      const on = Array(60).fill('');
      sends.forEach(s => { for (let i = 0; i <= 10; i++) on[(s + i) % 60] ||= 'tail'; });
      sends.forEach(s => { on[s] = 'on'; });
      view.paint(i => on[i]);
      const awake = on.filter(Boolean).length;
      out.set(sends.length, awake + ' of 60 s', k + ' KB');
      say.set(batch.on ? 'The same data in one go. The radio sleeps for the rest of the minute.' : awake === 60 ? 'It never sleeps. More small messages now cost hardly any more, and the battery is already lost.' : `${k} small message${k > 1 ? 's' : ''}, and the radio is awake for ${awake} seconds.`, !batch.on && awake > 40);
    };
    const n = slider('Small messages per minute (1 KB each)', 1, 30, 6, 1, v => v, draw), batch = toggle('Collect them and send once', false, draw);
    box.append(view, el('p', { class: 'key' }, el('b', { class: 'setup' }), 'sending', el('b', { class: 'tail' }), 'awake and waiting'), out, say, n, batch, el('p', { class: 'hint' }, 'Real times depend on the network and the phone. The shape is the same.'));
    draw();
  },

  keys(box) {
    title(box, 'Whose tick is it?', 'Tick “Rent”, then move the rows. The tick is state. The name is only a description.');
    const start = ['Rent', 'Coffee', 'Books', 'Train'];
    let names, ticks;
    const list = el('ul', { class: 'ticks' }), say = verdict();
    const draw = () => list.replaceChildren(...names.map((n, i) => el('li', {}, toggle(n, ticks[i], v => { ticks[i] = v; }))));
    const change = (next, text) => () => {
      const before = names.filter((_, i) => ticks[i]);
      const order = next(names.map((_, i) => i)), old = names, oldTicks = ticks;
      names = order.map(i => old[i]);
      ticks = names.map((_, at) => keyed.on ? oldTicks[order[at]] : oldTicks[at]);
      const after = names.filter((_, i) => ticks[i]), kept = before.filter(n => names.includes(n));
      const ok = String([...kept].sort()) === String([...after].sort());
      say.set(!before.length ? 'Tick a row first.' : ok ? `${text} The tick stayed with its row.` : `${text} Now ${after.join(' and ') || 'nothing'} is ticked. You ticked ${before.join(' and ')}.`, before.length && !ok);
      draw();
    };
    const reset = () => { names = [...start]; ticks = [true, false, false, false]; say.set('“Rent” is ticked.'); draw(); };
    const keyed = toggle('Give each row a key', false, reset);
    box.append(list, row(btn('Move the first row down', change(o => [...o.slice(1), o[0]], 'Moved.'), 'main'), btn('Delete the first row', change(o => o.length > 1 ? o.slice(1) : o, 'Deleted.')), btn('Reset', reset, 'quiet')), say, keyed);
    reset();
  },

  rebuild(box) {
    title(box, 'What gets built again?', 'Tap +1 and see which widgets are built for one changed number.');
    const tree = [['Screen', 0], ['Header', 1, 'const'], ['Payment list', 1, 'const'], ['Row 1', 2, 'const'], ['Row 2', 2, 'const'], ['Row 3', 2, 'const'], ['Counter', 1], ['Number', 2]];
    let n = 0, total = 0;
    const rows = tree.map(([name, depth]) => el('li', { style: `margin-left:${depth * 22}px` }, name)), out = stats('Counter', 'Built for this tap', 'Built in total'), say = verdict();
    const tap = () => {
      n++;
      const hit = tree.map(([name, , fixed]) => low.on ? name === 'Counter' || name === 'Number' : !(fixed && constant.on)), k = hit.filter(Boolean).length;
      total += k;
      rows.forEach((r, i) => { r.classList.toggle('hit', hit[i]); });
      out.set(n, `${k} of 8`, total);
      say.set(low.on ? 'The state lives next to the number that shows it. Nothing else has to be asked.' : constant.on ? 'The screen is built again, but constant parts are the very same object, so Flutter stops there.' : 'The state lives at the top, so everything below is built again. With 8 widgets nobody notices. With 800, on every frame, they do.', k > 4);
    };
    const reset = () => { n = total = 0; rows.forEach(r => r.classList.remove('hit')); out.set(0, '–', 0); say.set(''); };
    const low = toggle('Keep the state in Counter', false, reset), constant = toggle('Make header and list const', false, reset);
    box.append(el('ul', { class: 'tree' }, rows), row(btn('+1', tap, 'main')), out, say, row(low, constant));
    reset();
  },

  ondevice(box) {
    title(box, 'Does the model fit?', 'Size = parameters × bits ÷ 8. Every word needs a walk through all of it.');
    const bits = choice([['4 bits', 4], ['8 bits', 8], ['16 bits', 16]], () => draw()), bar = el('div', { class: 'budget' }, el('b')), out = stats('Weights in memory', 'Share of the phone’s memory', 'Speed, at best'), say = verdict();
    const draw = () => {
      const gb = size.value * bits.value / 8, share = gb / ram.value * 100, speed = 40 / gb;
      bar.firstChild.style.width = Math.min(100, share) + '%';
      out.set(gb.toFixed(1) + ' GB', Math.round(share) + '%', speed >= 100 ? 'over 100 tokens/s' : speed.toFixed(speed < 10 ? 1 : 0) + ' tokens/s');
      say.set(share > 50 ? 'Too much. The system and the other apps need their part, and yours would be ended.' : speed < 8 ? 'It fits, but the answer appears more slowly than people read.' : share > 25 ? 'Possible on this phone, if it’s the only big thing you do. Watch the heat.' : 'It fits. Now check the quality on your own examples.', share > 50 || speed < 8);
    };
    const size = slider('Parameters', .5, 14, 3, .5, v => v + ' billion', draw), ram = slider('Memory of the phone', 4, 16, 8, 2, v => v + ' GB', draw);
    box.append(bar, out, say, bits, size, ram, el('p', { class: 'hint' }, 'Assumes that the phone reads 40 GB of memory per second. Real speed is lower, and falls when the phone gets hot.'));
    bits.pick(4);
  },

  outbox(box) {
    title(box, 'Lose a payment', 'Tap Pay, then use airplane mode, lost answers and the kill button. Try to lose one, or to pay twice.');
    let alive = true, queue = [], server = [], taps = 0, id = 0;
    const view = el('div', { class: 'servers two' }), out = stats('You tapped Pay', 'Waiting on the phone', 'Payments at the server'), say = verdict(), history = log(6);
    const draw = () => {
      view.replaceChildren(el('div', { class: 'card' + (alive ? '' : ' dead'), html: icon('smartphone') }, el('small', {}, !alive ? 'app killed' : online.on ? 'online' : 'airplane mode'), el('div', { class: 'load' }, queue.map(() => el('i')))),
        el('div', { class: 'card', html: icon('server') }, el('small', {}, 'server'), el('div', { class: 'load' }, server.map(() => el('i')))));
      out.set(taps, queue.length, server.length);
      kill.textContent = alive ? 'Kill the app' : 'Open the app';
      pay.disabled = !alive;
      const missing = taps - server.length - queue.length;
      if (server.length > taps) say.set('Paid twice. The answer was lost, the app tried again with a new key, and the server saw a new payment.', true);
      else if (missing > 0) say.set(`${missing} payment${missing > 1 ? 's are' : ' is'} gone. The list was only in memory, and the app said “saved”.`, true);
      else say.set(queue.length ? 'Waiting. Nothing is lost while it’s written down.' : taps ? 'Each tap became exactly one payment.' : '');
    };
    every(box, 900, () => {
      if (!alive || !online.on || !queue.length) return;
      const p = queue[0], key = keyed.on ? p : `${p}/${Math.random()}`;
      if (server.includes(key)) history.add(`payment ${p}: the server knows this key`); else { server.push(key); history.add(`payment ${p}: the server books it`); }
      if (lossy.on && Math.random() < .6) history.add(`payment ${p}: the answer got lost`, 'bad'); else { queue.shift(); history.add(`payment ${p}: confirmed, removed from the phone`); }
      draw();
    });
    const pay = btn('Pay 50', () => { taps++; queue.push(++id); history.add(`payment ${id}: ${disk.on ? 'written to disk' : 'kept in memory'}`); draw(); }, 'main');
    const kill = btn('Kill the app', () => { alive = !alive; if (!alive && !disk.on) queue = []; history.add(alive ? 'app opened' : 'app killed', alive ? '' : 'bad'); draw(); });
    const reset = () => { alive = true; queue = []; server = []; taps = id = 0; history.replaceChildren(); draw(); };
    const online = toggle('Network', true, draw), lossy = toggle('Answers get lost', false), disk = toggle('Outbox on disk (fix 1)', false, reset), keyed = toggle('One key per payment (fix 2)', false, reset);
    box.append(view, row(pay, kill, online, lossy), out, say, history, row(disk, keyed), btn('Start again', reset, 'quiet'));
    draw();
  },

  merge(box) {
    title(box, 'Two phones, one contact', 'Both were offline and changed the same record. Phone B was the later one. Choose the rule.');
    const base = { name: 'Mina', number: '555-11', limit: 100 };
    const cases = { fields: [{ name: 'Mina R.' }, { number: '555-99' }], same: [{ name: 'Mina R.' }, { name: 'Dr. Mina' }], sum: [{ limit: 150 }, { limit: 130 }] };
    const words = { name: 'the name', number: 'the number', limit: 'the limit' };
    const out = el('div', { class: 'code' }), say = verdict();
    const draw = () => {
      if (!what.value || !rule.value) return;
      const [a, b] = cases[what.value], { result, lost } = mergeEdits(base, a, b, rule.value), line = o => Object.entries(o).map(([k, v]) => `${k}: ${v}`).join(', ');
      out.textContent = `before:  ${line(base)}\nphone A: ${line(a)}${what.value === 'sum' ? '  (added 50)' : ''}\nphone B: ${line(b)}${what.value === 'sum' ? '  (added 30)' : ''}\nafter:   ${line(result)}`;
      say.set(lost.length ? `Phone A’s change to ${lost.map(k => words[k]).join(' and ')} is gone, and nobody was told.${what.value === 'same' && rule.value !== 'last' ? ' No automatic rule can know which name is right. Ask a person, or keep both.' : ''}` : 'Both changes survived.', lost.length > 0);
    };
    const what = choice([['Different fields', 'fields'], ['The same field', 'same'], ['Both added money', 'sum']], draw), rule = choice([['Last one wins', 'last'], ['Merge by field', 'field'], ['Send operations', 'operation']], draw);
    box.append(el('p', { class: 'hint' }, 'What happened:'), what, el('p', { class: 'hint' }, 'The rule:'), rule, out, say);
    rule.pick('last'); what.pick('fields');
  },

  refresh(box) {
    title(box, 'Five requests, one old token', 'The access token has just run out, and the screen sends five requests at once.');
    const out = stats('Refreshes at the server', 'Requests answered', 'Still logged in?'), say = verdict(), history = log(14);
    const run = () => {
      history.replaceChildren();
      const lines = ['5 requests → 5 × “token expired”'];
      if (one.on) lines.push('request 1 starts a refresh with R1', 'requests 2 to 5 wait for the same refresh', 'server: R1 is fine, here are A2 and R2', '5 requests again, with A2 → 5 × OK');
      else lines.push('request 1 refreshes with R1', 'server: R1 is fine, here are A2 and R2', 'request 2 refreshes with R1 too', 'server: R1 was already used. Is it stolen?', 'server: end every session of this user', 'requests 3 to 5 refresh with R1 → refused');
      lines.forEach((l, i) => history.add(l, !one.on && i > 2 ? 'bad' : ''));
      out.set(one.on ? 1 : 5, one.on ? '5 of 5' : '0 of 5', one.on ? 'yes' : 'no');
      say.set(one.on ? 'One refresh, and everyone waits for it. Nobody notices anything.' : 'The user did nothing wrong and is logged out. In support this is called “it logs me out at random”.', !one.on);
    };
    const one = toggle('Share one refresh (the fix)', false, run);
    box.append(row(btn('Open the screen', run, 'main'), one), out, say, history, el('p', { class: 'hint' }, 'Newest line first. The server uses refresh tokens that work once.'));
    out.set('–', '–', 'yes');
  },

  contrast(box) {
    title(box, 'Can people read this?', 'Choose two colours. The number is the official WCAG contrast ratio.');
    const sample = el('div', { class: 'sample' }, el('p', {}, 'You sent 50 to Mina.'), el('strong', {}, 'Large and bold')), out = stats('Contrast', 'Normal text (4.5)', 'Large text (3)'), say = verdict();
    const colour = (label, value) => { const i = el('input', { type: 'color', value, 'aria-label': label, oninput: () => draw() }); return [el('label', { class: 'colour' }, i, el('span', {}, label)), i]; };
    const [a, text] = colour('Text', '#9aa5ab'), [b, ground] = colour('Background', '#ffffff');
    const draw = () => {
      const r = contrastRatio(text.value, ground.value);
      sample.style.cssText = `color:${text.value};background:${ground.value}`;
      out.set((Math.floor(r * 10) / 10).toFixed(1) + ' : 1', r >= 4.5 ? 'passes' : 'fails', r >= 3 ? 'passes' : 'fails');
      say.set(r >= 7 ? 'Readable for nearly everyone, even in the sun.' : r >= 4.5 ? 'Enough for normal text.' : r >= 3 ? 'Only for large text. In small print many people will struggle.' : 'It looks elegant on your monitor and is invisible on a phone in the sun.', r < 4.5);
    };
    const preset = (t, g) => () => { text.value = t; ground.value = g; draw(); };
    box.append(sample, row(a, b), row(btn('Elegant grey', preset('#9aa5ab', '#ffffff')), btn('White on orange', preset('#ffffff', '#ff9800')), btn('Dark on light', preset('#06222e', '#dff1f7'))), out, say);
    draw();
  },

  stretch(box) {
    title(box, 'The same button, five languages', 'Change language and text size. Then give the button a fixed size.');
    const T = { en: ['English', 'Send money', 'You sent {n} to Mina.'], de: ['German', 'Geld überweisen', 'Du hast {n} an Mina überwiesen.'], bn: ['Bangla', 'টাকা পাঠান', 'আপনি মিনাকে {n} পাঠিয়েছেন।'], ar: ['Arabic', 'إرسال الأموال', 'لقد أرسلت {n} إلى مينا.'], xx: ['Pseudo', '[Šéñđ ḿöñéý ~~~~~~]', '[Ýöü šéñť {n} ťö Ḿíñå. ~~~~~~~~~]'] };
    const card = el('div', { class: 'preview' }), say = verdict();
    const draw = () => {
      const l = lang.value;
      if (!l) return;
      const n = new Intl.NumberFormat({ xx: 'en', ar: 'ar-EG' }[l] || l, { minimumFractionDigits: 2 }).format(1234567.5);
      card.lang = l === 'xx' ? 'en' : l; card.dir = l === 'ar' ? 'rtl' : 'ltr';
      card.style.fontSize = 16 * scale.value / 100 + 'px';
      card.replaceChildren(el('p', {}, T[l][2].replace('{n}', n)), el('div', { class: 'fake' + (fixed.on ? ' fixed' : '') }, el('span', {}, T[l][1]), el('i', { html: icon('arrow-right') })));
      const f = card.querySelector('.fake'), cut = fixed.on && (f.firstChild.scrollWidth > f.firstChild.clientWidth + 1 || f.scrollHeight > f.clientHeight + 1);
      say.set(cut ? 'Cut off. The size fitted the one text and the one phone it was designed on.' : l === 'ar' ? 'The whole card is mirrored: text, order and the arrow’s side. An arrow that means “onward” should also point the other way.' : l === 'bn' ? 'Other digits, and groups of two after the first three. Code that expects 1,234,567.50 fails here.' : fixed.on ? 'It fits, this time.' : 'The button grows with its text.', cut);
    };
    const lang = choice(Object.entries(T).map(([k, v]) => [v[0], k]), draw), scale = slider('Text size', 100, 200, 100, 10, v => v + '%', draw), fixed = toggle('Fixed button size (the mistake)', false, draw);
    box.append(lang, card, say, scale, fixed);
    requestAnimationFrame(() => lang.pick('en'));
  },

  rollout(box) {
    title(box, 'Release day', 'A million users. The new version has a bug you don’t know: it breaks payments for 4% of those who have it.');
    const plan = [1, 2, 5, 10, 20, 50, 100]; let day, share, state, fixIn, risk, hit;
    const view = dots(100), out = stats('Day', 'Have the bad version', 'Users hit so far', 'Broken today'), say = verdict(), tools = row();
    const draw = () => {
      view.paint(i => i < share ? 'on' : '');
      out.set(day, share < 1 ? fmt(share * 1e4) : share + '%', fmt(hit), fmt(risk));
      if (state === 'done') return tools.replaceChildren(btn('Try again', reset, 'main'));
      tools.replaceChildren(btn(state === 'run' ? 'Next day' : 'Wait a day', next, state === 'run' ? '' : 'main'),
        ...(state === 'run' ? [btn('Halt the rollout', halt, day ? 'main' : ''), ...(flag.on ? [btn('Switch the feature off', off)] : [])] : state === 'halted' && flag.on && risk ? [btn('Switch the feature off', off)] : []));
    };
    const count = () => { risk = Math.round(share * 1e4 * .04); hit = Math.max(hit, risk); };
    const next = () => {
      day++;
      if (state === 'run') { share = all.on ? 100 : plan[Math.min(day - 1, 6)]; count(); say.set(share === 100 ? 'Everyone can have it now. Payments fail for 4 in 100. There’s no way to take it back from their phones.' : `Payments fail for 4% of the new version’s users. Everything else looks normal. What do you do?`, true); if (share === 100) { state = 'halted'; fixIn = 3; } }
      else if (fixIn > 1) { fixIn--; say.set(`The fix is being tested and reviewed. ${fmt(risk)} people still can’t pay today.`, risk > 0); }
      else { share = Math.round(share * .4 * 100) / 100; count(); if (share < .5) { share = 0; risk = 0; state = 'done'; say.set(`Over after ${day} days. ${fmt(hit)} people were hit. The size was decided on the first day, by how many got it at once.`); } else say.set('The fixed version is out. Each day some of the phones update by themselves.', risk > 0); }
      draw();
    };
    const halt = () => { state = 'halted'; fixIn = 3; say.set(share ? `Nobody new gets it. But ${share}% already have it, and it stays on their phones.` : 'Halted before anyone got it. Nice, but how did you know?', share > 0); draw(); };
    const off = () => { risk = 0; state = 'done'; say.set(`Off, within minutes and without a store. ${fmt(hit)} people were hit. Now fix it in peace.`); draw(); };
    const reset = () => { day = share = risk = hit = 0; state = 'run'; fixIn = 0; say.set('The new version is ready.'); draw(); };
    const all = toggle('To everyone at once', false, reset), flag = toggle('The new feature has a kill switch', false, reset);
    box.append(view, out, say, tools, row(all, flag), el('p', { class: 'hint' }, 'Steps as in Apple’s phased release. The store’s review of the fix takes two days here, and then 60% of the remaining phones update per day.'));
    reset();
  },
};
