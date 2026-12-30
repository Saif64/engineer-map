import { el, inline, prose, icon } from './dom.js';
import { render } from './visuals.js';
import { BRANCHES, STAGES, MAP } from './curriculum-security.js';

const number = n => String(n).padStart(2, '0');
const glyph = name => el('span', { class: 'glyph', html: icon(name) });
const tag = text => el('span', { class: 'tag' }, text);
const link = (t, label) => el('a', { class: 'pill main', href: '#/t/' + t.id }, label, glyph('arrow-right'));
const progress = (done, total) => el('div', { class: 'meter', 'aria-hidden': 'true' },
  el('b', { style: `width:${100 * done / total}%` }));

export function overview(main, core, level, goal, stage) {
  const done = list => list.filter(t => level(t.id) === 2).length;
  const modules = STAGES.map((_, i) => core.filter(t => t.stage === i + 1));
  const active = STAGES[stage - 1] ? +stage : goal?.stage || 1;
  const items = modules[active - 1], module = STAGES[active - 1];
  const completed = done(core), total = core.length;
  const selector = el('select', { 'aria-label': 'Choose module', onchange: e => { location.hash = '#/stage/' + e.target.value; } },
    BRANCHES.map((b, i) => el('option', { value: String(i + 1), selected: i + 1 === active }, number(i + 1) + '  ' + b.name)));
  main.className = 'academy';
  main.replaceChildren(
    el('section', { class: 'hero' },
      tag('Security engineer path'),
      el('h1', { tabindex: '-1' }, MAP.title),
      el('p', {}, 'Follow a fictional wallet from first login to incident response. Read the traces, test your defenses and prove what happened.'),
      el('div', { class: 'herofoot' }, goal ? link(goal, (core.some(t => level(t.id)) ? 'Resume room ' : 'Start room ') + number(core.indexOf(goal) + 1)) : link(core[0], 'Review rooms'),
        el('div', { class: 'overall' }, el('small', {}, `${completed} of ${total} rooms complete`), progress(completed, total)))),
    el('div', { class: 'workspace' },
      el('nav', { class: 'modules', 'aria-label': 'Modules' },
        el('h2', {}, 'Modules', tag(number(modules.length))), selector,
        BRANCHES.map((b, i) => el('a', { href: '#/stage/' + (i + 1), 'aria-current': i + 1 === active ? 'true' : null },
          glyph(b.icon), b.name, el('small', {}, done(modules[i]) + '/' + modules[i].length)))),
      el('section', { class: 'module' }, tag(`Module ${number(active)}  /  ${number(modules.length)}`),
        el('h2', {}, module.name), el('p', {}, module.goal),
        items.map(t => {
          const next = t === goal, passed = level(t.id) === 2;
          return el('a', { class: 'roomlink' + (next ? ' current' : ''), href: '#/t/' + t.id },
            el('b', {}, number(core.indexOf(t) + 1)),
            el('span', {}, t.title, el('small', {}, t.lab.title)),
            passed ? tag('Solved') : next ? tag('Up next') : level(t.id) ? tag('Started') : null, glyph(passed ? 'circle-check' : 'chevron-right'));
        }),
        el('div', { class: 'mission' }, glyph('target'), el('div', {}, el('b', {}, 'Module deliverable'), el('p', {}, module.prove))),
        el('div', { class: 'tools' }, active > 1 && el('a', { class: 'pill', href: '#/stage/' + (active - 1) }, 'Previous module'),
          active < modules.length && el('a', { class: 'pill', href: '#/stage/' + (active + 1) }, 'Next module', glyph('arrow-right'))))));
}

// Each switch denies the listed fictional cases. A safe rule also preserves legitimate use.
export function replay(cases, controls) {
  const blocked = new Set(controls.flatMap(c => c.blocks));
  return cases.map(c => blocked.has(c.id) ? 'block' : 'allow');
}

function policy({ cases, controls }, onChange) {
  const rows = el('div', { class: 'trials', 'aria-live': 'polite' });
  const switches = controls.map(c => el('input', { type: 'checkbox', onchange: run }));
  function run() {
    const results = replay(cases, controls.filter((_, i) => switches[i].checked));
    rows.replaceChildren(...cases.map((c, i) => {
      const pass = results[i] === c.expected;
      return el('div', { class: pass ? 'pass' : 'fail' }, glyph(pass ? 'circle-check' : 'circle-x'), el('span', {}, c.label),
        el('small', {}, pass ? results[i] : results[i] + ' → need ' + c.expected));
    }));
    onChange(results.every((result, i) => result === cases[i].expected));
  }
  const panel = el('section', { class: 'policy' }, tag('Control simulator'), el('h3', {}, 'Make every test pass'),
    el('p', {}, 'Toggle a rule to replay these sample cases. Keep legitimate activity working.'),
    controls.map((c, i) => el('label', {}, switches[i], c.label)), rows);
  run();
  return panel;
}

export const matches = (value, answer) => value.trim().toLowerCase() === answer.toLowerCase();

export function labScore(lab, solved, passing) {
  const total = lab.tasks.length + Number(lab.cases.length > 0);
  const score = solved + Number(passing);
  return { score, total, level: score === total ? 2 : score ? 1 : 0 };
}

// Practice answers stay on this page. Only the room level is saved.
function challenge(lab, next, save) {
  let solved = 0, passing = false;
  const count = el('span', { class: 'tag', role: 'status' });
  const finish = el('div', { class: 'finish', hidden: true }, glyph('circle-check'), el('strong', {}, 'Room solved'),
    next ? link(next, 'Next room') : el('a', { class: 'pill main', href: '#/' }, 'Review progress'));
  const update = () => {
    const { score, total, level } = labScore(lab, solved, passing);
    count.textContent = score + ' / ' + total + ' checks';
    finish.hidden = score < total;
    if (level) save(level);
  };
  const box = el('section', { class: 'visual lab' },
    el('div', { class: 'labhead' }, tag('Practice lab'), count), el('h2', {}, lab.title),
    el('p', { class: 'hint' }, 'Use only the fictional evidence below. Your answers stay in this tab.'),
    el('pre', { class: 'code' }, lab.evidence));
  for (const { prompt, answer, hint, why } of lab.tasks) {
    const input = el('input', { type: 'text', required: true, maxlength: '60', autocomplete: 'off', spellcheck: 'false', autocapitalize: 'none' });
    const check = el('button', { class: 'pill main', type: 'submit' }, 'Check');
    const feedback = el('p', { role: 'status' });
    const help = el('details', {}, el('summary', {}, 'Hint'), hint);
    const reveal = el('details', { hidden: true }, el('summary', {}, 'Walkthrough'), el('strong', {}, answer + ' '), why);
    box.append(el('form', { onsubmit: e => {
      e.preventDefault();
      if (input.disabled) return;
      if (!matches(input.value, answer)) {
        feedback.textContent = 'Try again. Use the hint or open the walkthrough.';
        reveal.hidden = false;
        return;
      }
      input.disabled = check.disabled = true;
      help.hidden = reveal.hidden = true;
      feedback.className = 'pass';
      feedback.textContent = 'Correct. ' + why;
      solved++;
      update();
    } }, el('label', {}, el('span', {}, prompt), input), check, help, feedback, reveal));
  }
  if (lab.cases.length) box.append(policy(lab, ok => { passing = ok; update(); }));
  box.append(finish);
  update();
  return box;
}

export function room(main, t, core, level, setLevel) {
  const i = core.indexOf(t), next = core[i + 1];
  const back = el('a', { class: 'back', href: '#/stage/' + t.stage }, glyph('arrow-left'), BRANCHES[t.stage - 1].name);
  const badge = tag(level(t.id) === 2 ? 'Solved · replay' : 'Room ' + number(i + 1) + ' / ' + core.length);
  const save = n => {
    if (n > level(t.id)) setLevel(t.id, n);
    if (n === 2) badge.textContent = 'Solved';
  };
  const section = (heading, body) => el('section', {}, el('h2', {}, heading), el('div', { html: prose(body) }));
  const lab = challenge(t.lab, next, save);
  const jump = el('button', { class: 'pill tolab', onclick: () => {
    lab.scrollIntoView({ block: 'start' });
    lab.querySelector('input:enabled')?.focus({ preventScroll: true });
  } }, 'Open lab', glyph('arrow-right'));
  main.className = 'academy training';
  main.replaceChildren(
    el('div', { class: 'labhead' }, back, badge, jump),
    el('h1', { tabindex: '-1' }, t.title),
    el('div', { class: 'workbench' },
      el('article', {}, el('div', { class: 'lead', html: prose(t.what) }),
        t.visuals.map(render), el('div', { html: prose(t.know) }),
        t.parts.map(p => el('section', {}, el('h2', {}, p.title), el('div', { html: prose(p.text) }), p.visuals.map(render))),
        el('aside', { class: 'caution' }, el('strong', {}, 'Review trap'), el('div', { html: prose(t.ai) })),
        section('Your field notes', t.do),
        el('details', { class: 'debrief' }, el('summary', {}, t.q), el('div', { html: prose(t.a) })),
        el('p', { class: 'mastery', html: inline(t.got) }),
        el('details', { class: 'refs' }, el('summary', {}, 'References'), t.refs.map(r => el('p', {}, el('a', { href: r.url, target: '_blank', rel: 'noopener' }, r.label))))),
      lab),
    el('nav', { class: 'steps', 'aria-label': 'Room navigation' },
      i ? el('a', { href: '#/t/' + core[i - 1].id }, glyph('arrow-left'), core[i - 1].title) : el('span'),
      next ? el('a', { href: '#/t/' + next.id }, next.title, glyph('arrow-right')) : el('a', { href: '#/' }, 'Review course')));
}
