export const el = (tag, props = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (k === 'html') n.innerHTML = v;
    else if (k === 'style') n.style.cssText = v;
    else if (k in n && typeof v !== 'string') n[k] = v;
    else if (v !== false && v != null) n.setAttribute(k, v);
  }
  n.append(...kids.flat().filter(k => k != null && k !== false));
  return n;
};

// The site's root folder. Pages in subfolders share the icons and lessons.
export const ROOT = new URL('../', import.meta.url).href;

export const icon = name => `<svg class="i" aria-hidden="true"><use href="${ROOT}icons.svg#${name}"/></svg>`;

const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export const inline = s => esc(s)
  .replace(/`([^`]+)`/g, '<code>$1</code>')
  .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  .replace(/\[\[([\w.-]+\/)?(\w+)(?:\|([^\]]+))?\]\]/g, (_, map, id, text) => `<a href="${map || ''}#/t/${id}">${text || id}</a>`); // [[../id|text]] links to the other map

const text = s => s.split('\n').filter(l => l.trim())
  .map(l => l.startsWith('- ') ? `<li>${inline(l.slice(2))}</li>` : /^\d+\. /.test(l) ? `<li value="${parseInt(l)}">${inline(l.replace(/^\d+\. /, ''))}</li>` : `<p>${inline(l)}</p>`).join('')
  .replace(/(<li>.*?<\/li>)+/g, '<ul>$&</ul>').replace(/(<li value.*?<\/li>)+/g, '<ol>$&</ol>');

// Paragraphs, "- " and "1. " lists, and code between ``` lines. Words after the opening ``` name the code.
export const prose = s => s.split(/^```(.*)$/m)
  .map((x, i) => [text, name => name.trim() && `<p class="codename">${inline(name.trim())}</p>`, code => `<div class="code">${esc(code.replace(/^\n|\n$/g, ''))}</div>`, () => ''][i % 4](x)).join('');

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
