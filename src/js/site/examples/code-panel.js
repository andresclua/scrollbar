import Scrollbar from '../../core/Scrollbar.js';
import { defineExample } from './registry.js';
import { firstVisibleLine, tokenizeLine } from './support/code-lines.js';
import { FILE, SOURCE } from './support/code-source.js';

const CODE = `import Scrollbar from '@andresclua/scrollbar';
import '@andresclua/scrollbar/style.css';

// <div class="editor c--scrollbar-a">
//   <div class="c--scrollbar-a__content" tabindex="0">
//     <div class="rows">                 display: flex; width: max-content; min-width: 100%
//       <div class="gutter">1 2 3 …</div> position: sticky; left: 0
//       <pre><code>…</code></pre>        margin: 0; line 1 starts at the top, so y maps straight to lines
//     </div>
//   </div>
// </div>
const code = document.querySelector('.editor pre');
const status = document.querySelector('.status-line');
const total = code.textContent.split('\\n').length;
const lineHeight = parseFloat(getComputedStyle(code).lineHeight) || 20; // 'normal' falls back to 20px

const firstVisibleLine = (y, lineHeight, total) =>
  Math.min(total, Math.max(1, Math.floor(y / lineHeight) + 1));

new Scrollbar({
  element: '.editor',
  axis: 'both', // long lines scroll sideways, the gutter stays put
  style: 'rail',
  onScroll: ({ y }) => {
    status.textContent = \`Ln \${firstVisibleLine(y, lineHeight, total)}, Col 1 · \${total} lines\`;
  },
});`;

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function lineHtml(line) {
    return tokenizeLine(line)
        .map((t) => (t.type === 'plain' ? esc(t.text) : `<span class="c--code-x__t-${t.type}">${esc(t.text)}</span>`))
        .join('');
}

function markup(lines, ids) {
    const gutter = lines.map((_, i) => `<span>${i + 1}</span>`).join('');
    const code = lines.map((l) => `<span class="c--code-x__line">${lineHtml(l)}</span>`).join('\n');
    const name = FILE.split('/').pop();
    return `
        <div class="c--code-x__window">
            <div class="c--code-x__titlebar">
                <ul class="c--code-x__tabs" aria-label="Open files">
                    <li class="c--code-x__tab c--code-x__tab--on" aria-current="true"><span class="c--code-x__lang" aria-hidden="true">JS</span>${name}</li>
                    <li class="c--code-x__tab"><span class="c--code-x__lang" aria-hidden="true">JS</span>Scrollbar.js</li>
                    <li class="c--code-x__tab"><span class="c--code-x__lang c--code-x__lang--css" aria-hidden="true">#</span>log.css</li>
                </ul>
            </div>
            <p class="c--code-x__crumbs" aria-hidden="true">${FILE.split('/').join('<i>/</i>')}</p>
            <div class="c--scrollbar-a c--code-x__editor">
                <div class="c--scrollbar-a__content c--code-x__content" tabindex="0" role="region" aria-labelledby="${ids.label}">
                    <div class="c--code-x__grid">
                        <div class="c--code-x__gutter" aria-hidden="true">${gutter}</div>
                        <pre class="c--code-x__code"><code>${code}</code></pre>
                    </div>
                </div>
            </div>
            <footer class="c--code-x__status">
                <span class="c--code-x__branch"><svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" focusable="false"><circle cx="4.5" cy="3.5" r="1.8" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="4.5" cy="12.5" r="1.8" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="11.5" cy="5.5" r="1.8" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M4.5 5.3v5.4M11.5 7.3c0 2.5-2 3-5 3.6" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>main</span>
                <span class="c--code-x__spacer"></span>
                <span class="c--code-x__pos" data-pos>Ln 1, Col 1 · ${lines.length} lines</span>
                <span class="c--code-x__meta">Spaces: 2</span>
                <span class="c--code-x__meta">UTF-8</span>
                <span class="c--code-x__meta">JavaScript</span>
            </footer>
            <p class="u--visually-hidden" id="${ids.label}">${name}, ${lines.length} lines of JavaScript. Use the arrow keys to scroll.</p>
        </div>`;
}

defineExample({
    id: 'code-panel',
    kicker: 'Two axes · onScroll readout',
    title: 'Code panel with line counter',
    description:
        'An editor pane on a rail scrollbar in both directions: long lines scroll sideways while the line-number gutter stays pinned with position: sticky. The status bar line number comes from onScroll, as the first visible line for the current y.',
    options: ["axis: 'both'", "style: 'rail'", 'onScroll', 'position: sticky'],
    code: CODE,
    mount(root) {
        const lines = SOURCE.replace(/\n$/, '').split('\n');
        root.classList.add('c--code-x');
        root.innerHTML = markup(lines, { label: 'code-x-label' });
        const editor = root.querySelector('.c--code-x__editor');
        const content = root.querySelector('.c--code-x__content');
        const pre = root.querySelector('.c--code-x__code');
        const pos = root.querySelector('[data-pos]');
        const numbers = root.querySelector('.c--code-x__gutter').children;
        const total = pre.textContent.split('\n').length;

        let current = 0;
        const show = ({ y }) => {
            const lineHeight = parseFloat(getComputedStyle(pre).lineHeight) || 20;
            const n = firstVisibleLine(y, lineHeight, total);
            if (n === current) return;
            numbers[current - 1]?.classList.remove('c--code-x__ln--top');
            numbers[n - 1]?.classList.add('c--code-x__ln--top');
            current = n;
            pos.textContent = `Ln ${n}, Col 1 · ${total} lines`;
        };

        const scrollbar = new Scrollbar({ element: editor, axis: 'both', style: 'rail', onScroll: show });
        // Inert on touch (no onScroll): feed the status bar from the native scroll.
        const fallback = scrollbar.active ? null : () => show({ y: content.scrollTop });
        if (fallback) content.addEventListener('scroll', fallback, { passive: true });
        show({ y: content.scrollTop });

        let done = false;
        return () => {
            if (done) return;
            done = true;
            if (fallback) content.removeEventListener('scroll', fallback);
            scrollbar.destroy();
            root.classList.remove('c--code-x');
            root.textContent = '';
        };
    },
});
