import { renderSnippet } from '../code.js';
import { assemble, FORMATS, themeHint } from './assemble.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

function markup(data, uid) {
    const blocks = data.blocks
        .map(
            (b) => `
            <li class="c--styling-a__item">
                <label class="c--styling-a__check">
                    <input type="checkbox" name="block" value="${esc(b.id)}"${b.required ? ` checked disabled aria-describedby="${uid}-base"` : ''}>
                    <span class="c--styling-a__name">${esc(b.label)}</span>
                    ${b.required ? `<span class="c--styling-a__badge">minimum</span><span class="u--visually-hidden" id="${uid}-base">Always included.</span>` : ''}
                    <span class="c--styling-a__count" data-count="${esc(b.id)}"></span>
                </label>
            </li>`
        )
        .join('');
    const themes = ['<option value="">None</option>', ...data.themes.map((t) => `<option value="${esc(t.name)}">${esc(t.name)}</option>`)].join('');
    const formats = FORMATS.map(
        ([v, label, hint], i) => `
            <div class="c--styling-a__format">
                <label class="c--styling-a__radio"><input type="radio" name="format" value="${v}"${i === 0 ? ' checked' : ''} aria-describedby="${uid}-f-${v}"><span>${esc(label)}</span></label>
                <span class="c--styling-a__hint" id="${uid}-f-${v}">${esc(hint)}</span>
            </div>`
    ).join('');
    return `
        <div class="c--styling-a__layout">
            <form class="c--styling-a__controls" aria-label="Styling options" data-form>
                <fieldset class="c--styling-a__group">
                    <legend class="c--styling-a__legend">Blocks</legend>
                    <div class="c--styling-a__bulk">
                        <button type="button" class="c--styling-a__btn" data-select-all>Select all</button>
                        <button type="button" class="c--styling-a__btn" data-select-min>Minimum only</button>
                    </div>
                    <ul class="c--styling-a__list">${blocks}</ul>
                </fieldset>
                <div class="c--styling-a__group">
                    <label class="c--styling-a__legend" for="${uid}-theme">Theme</label>
                    <select class="c--styling-a__select" id="${uid}-theme" name="theme" aria-describedby="${uid}-note">${themes}</select>
                    <p class="c--styling-a__hint" id="${uid}-note" data-theme-note></p>
                </div>
                <fieldset class="c--styling-a__group">
                    <legend class="c--styling-a__legend">Format</legend>
                    <div class="c--styling-a__radios">${formats}</div>
                </fieldset>
            </form>
            <div class="c--styling-a__result">
                <p class="c--styling-a__total"><span data-total></span></p>
                <div class="c--styling-a__out" data-out></div>
            </div>
        </div>
        <ul class="c--styling-a__notes">
            <li>Layout and native-bar hiding are done by the JS, not by the SCSS: these blocks only paint the bar.</li>
            <li>With your own SCSS, do not combine the <code>thumbColor</code>, <code>trackColor</code> or <code>width</code> options: they write inline variables that win over your rules.</li>
        </ul>
        <p class="u--visually-hidden" role="status" aria-live="polite" data-live></p>`;
}

/** Mounts the Styling panel in `root`. `data` is the catalogue from build-blocks.js. Returns an idempotent teardown. */
export function mountStylingPanel(root, data) {
    if (!root) return () => {};
    const uid = `styling-${Math.random().toString(36).slice(2, 7)}`;
    root.classList.add('c--styling-a');
    root.innerHTML = markup(data, uid);
    const form = root.querySelector('[data-form]');
    const out = root.querySelector('[data-out]');
    const total = root.querySelector('[data-total]');
    const live = root.querySelector('[data-live]');
    const note = root.querySelector('[data-theme-note]');
    const counts = Object.fromEntries(data.blocks.map((b) => [b.id, root.querySelector(`[data-count="${b.id}"]`)]));
    let lastLines = null;

    const read = () => ({
        selected: [...form.querySelectorAll('input[name=block]:checked')].map((i) => i.value),
        theme: form.elements.namedItem('theme').value || null,
        format: form.querySelector('input[name=format]:checked').value,
    });

    const render = (announce, prefix = '') => {
        const state = read();
        const { text, lines } = assemble({ ...state, data });
        renderSnippet(out, text, { lang: 'scss' });
        total.textContent = `${lines} ${lines === 1 ? 'line' : 'lines'} in total`;
        const key = state.format === 'css-vars' ? 'css' : 'source';
        for (const b of data.blocks) counts[b.id].textContent = `${b.lines[key]} lines`;
        const t = data.themes.find((x) => x.name === state.theme);
        note.textContent = t
            ? `${t.name} recommends the ${t.style} look: apply it from JS with update({ style: '${t.style}' }). Width is ${t.values.width}.${state.format === 'css-vars' ? ` ${themeHint(t.name)}` : ''}`
            : '';
        // Polite and quiet: announce only when the total actually changes, never on the first render.
        if (announce && (prefix || lines !== lastLines)) live.textContent = `${prefix}${lines} lines in total`;
        lastLines = lines;
    };

    const onChange = () => render(true);
    const onSubmit = (e) => e.preventDefault();
    const setAll = (all) => {
        form.querySelectorAll('input[name=block]').forEach((i) => (i.checked = all || i.disabled));
        render(true, all ? 'All blocks selected. ' : 'Minimum only. ');
    };
    const onBulk = (e) => {
        if (e.target.closest('[data-select-all]')) setAll(true);
        else if (e.target.closest('[data-select-min]')) setAll(false);
    };
    form.addEventListener('click', onBulk);
    form.addEventListener('change', onChange);
    form.addEventListener('submit', onSubmit);
    render(false);

    let done = false;
    return () => {
        if (done) return;
        done = true;
        form.removeEventListener('click', onBulk);
        form.removeEventListener('change', onChange);
        form.removeEventListener('submit', onSubmit);
        root.classList.remove('c--styling-a');
        root.textContent = '';
    };
}
