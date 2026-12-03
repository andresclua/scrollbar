import Scrollbar from '../../core/Scrollbar.js';
import defaults from '../../core/defaults.js';
import { defineExample } from './registry.js';
import { renderSnippet } from '../code.js';
import { buildCode } from './support/playground-code.js';

export { buildCode };

const CODE = `import Scrollbar from '@andresclua/scrollbar';
import '@andresclua/scrollbar/style.css';

const form = document.querySelector('.controls');
const f = (name) => form.elements.namedItem(name);
const scrollbar = new Scrollbar({ element: '.preview' });

// One instance for the life of the page: every control calls update() on it, mode and axis included.
form.addEventListener('input', () => {
  scrollbar.update({
    mode: f('mode').value,
    axis: f('axis').value,
    style: f('style').value,
    width: Number(f('width').value),
    thumbColor: f('thumbNull').checked ? null : f('thumbColor').value, // null: the CSS variable decides
    trackColor: f('trackNull').checked ? null : f('trackColor').value,
    autoHide: f('autoHide').checked,
    autoHideDelay: Number(f('autoHideDelay').value),
    lerp: Number(f('lerp').value), // only used in simulated mode
  });
});`;

// The options the panel controls, at their library defaults.
const KEYS = ['mode', 'axis', 'style', 'width', 'thumbColor', 'trackColor', 'autoHide', 'autoHideDelay', 'lerp'];
const INITIAL = Object.fromEntries(KEYS.map((k) => [k, defaults[k]]));
const PICK = { thumbColor: '#6b4bd6', trackColor: '#e6e0d2' };

const MODES = [['native', 'Native', 'Hidden native bar, drawn thumb'], ['css', 'CSS', 'Browser bar, tinted'], ['simulated', 'Simulated', 'Drawn thumb, eased wheel']];
const AXES = [['y', 'y'], ['x', 'x'], ['both', 'both']];
const STYLES = [['primary', 'primary'], ['secondary', 'secondary'], ['tertiary', 'tertiary']];

const segment = (name, legend, items) => `
    <fieldset class="c--play-x__group">
        <legend class="c--play-x__legend">${legend}</legend>
        <div class="c--play-x__segments">
            ${items.map(([v, label, hint]) => `<label class="c--play-x__segment"${hint ? ` title="${hint}"` : ''}><input type="radio" name="${name}" value="${v}"><span>${label}</span></label>`).join('')}
        </div>
    </fieldset>`;

const color = (key, label) => `
    <fieldset class="c--play-x__group c--play-x__group--color">
        <legend class="c--play-x__legend">${key}</legend>
        <label class="c--play-x__swatch"><input type="color" name="${key}" value="${PICK[key]}"><span class="u--visually-hidden">${label}</span></label>
        <label class="c--play-x__check"><input type="checkbox" name="${key === 'thumbColor' ? 'thumbNull' : 'trackNull'}"><span>Use CSS variable (<code>null</code>)</span></label>
    </fieldset>`;

const range = (name, legend, min, max, step, unit, note = '') => `
    <label class="c--play-x__group c--play-x__range">
        <span class="c--play-x__legend">${legend}${note ? ` <i class="c--play-x__note" data-note="${name}">${note}</i>` : ''}</span>
        <input type="range" name="${name}" min="${min}" max="${max}" step="${step}">
        <output class="c--play-x__value" data-out="${name}" data-unit="${unit}"></output>
    </label>`;

// Believable 2D content: a print shop's production schedule, wider and taller than the preview.
const JOBS = ['Atlas, vol. 1', 'Atlas, vol. 2', 'Field guide', 'Poster run', 'Annual report', 'Seed catalogue', 'Ferry timetable', 'Zine no. 14', 'Wine labels', 'Map sheets', 'Menu cards', 'Museum guide', 'Calendar 2027', 'Letterpress cards', 'Exhibition book', 'Postcards', 'Recipe cards', 'Train posters', 'Lookbook', 'Gig flyers', 'Poetry pamphlet', 'Bus maps', 'Herbarium plates', 'School atlas'];
const STAGES = [['plates', 'Plates'], ['proof', 'Proof'], ['press', 'Press'], ['bind', 'Bind']];
const DAYS = 42;

function schedule() {
    const head = Array.from({ length: DAYS }, (_, d) => `<span class="${d % 7 >= 5 ? 'c--play-x__wk' : ''}">${String(d + 1).padStart(2, '0')}</span>`).join('');
    const rows = JOBS.map((job, i) => {
        let at = (i * 5) % 17;
        const bars = STAGES.map(([kind, label], s) => {
            const len = 2 + ((i + s * 3) % 5);
            const bar = `<span class="c--play-x__bar c--play-x__bar--${kind}" style="grid-column:${at + 1} / span ${len}">${label}</span>`;
            at += len + (s === 1 ? 1 : 0);
            return bar;
        }).join('');
        return `<div class="c--play-x__row"><span class="c--play-x__job">${job}</span><div class="c--play-x__lane">${bars}</div></div>`;
    }).join('');
    return `
        <div class="c--play-x__sheet" style="--days:${DAYS}">
            <div class="c--play-x__row c--play-x__row--head"><span class="c--play-x__job">Job · day</span><div class="c--play-x__lane">${head}</div></div>
            ${rows}
        </div>`;
}

function markup() {
    return `
        <div class="c--play-x__rig">
            <form class="c--play-x__panel" aria-label="Scrollbar options" data-form>
                ${segment('mode', 'mode', MODES)}
                ${segment('axis', 'axis', AXES)}
                ${segment('style', 'style', STYLES)}
                ${range('width', 'width', 2, 24, 1, 'px')}
                ${color('thumbColor', 'Thumb color')}
                ${color('trackColor', 'Track color')}
                <fieldset class="c--play-x__group">
                    <legend class="c--play-x__legend">autoHide</legend>
                    <label class="c--play-x__check"><input type="checkbox" name="autoHide"><span>Fade when idle</span></label>
                </fieldset>
                ${range('autoHideDelay', 'autoHideDelay', 200, 3000, 100, 'ms', 'needs autoHide')}
                ${range('lerp', 'lerp', 0.01, 1, 0.01, '', 'simulated only')}
                <button type="button" class="c--play-x__reset" data-reset>Reset to defaults</button>
            </form>
            <div class="c--play-x__stage">
                <div class="c--play-x__stage-head">
                    <span class="c--play-x__led" aria-hidden="true"></span>
                    <span>Preview</span>
                    <span class="c--play-x__count" data-count></span>
                </div>
                <div class="scrollbar c--play-x__preview" data-preview>
                    <div class="scrollbar__content c--play-x__content" tabindex="0" role="region" aria-label="Preview: production schedule, scrolls in both directions">
                        ${schedule()}
                    </div>
                </div>
                <p class="c--play-x__hint" data-hint aria-live="polite"></p>
            </div>
        </div>
        <div class="c--play-x__code" data-code></div>`;
}

const HINTS = {
    native: 'native: the system bar is hidden and the library draws the thumb. The wheel scrolls natively.',
    css: 'css: the browser draws its own bar, tinted by thumbColor and trackColor (or the CSS variables); secondary makes it narrow. axis, width, autoHide and lerp have no effect here.',
    simulated: 'simulated: a drawn thumb, and the wheel eases toward its target. Lower lerp, longer glide.',
};

/** Mounts a live playground in `root`. All state lives in this call, so two mounts never share anything. */
export function mountPlayground(root) {
    if (!root) return () => {};
    root.classList.add('c--play-x');
    root.innerHTML = markup();
    const form = root.querySelector('[data-form]');
    const f = (name) => form.elements.namedItem(name);
    const preview = root.querySelector('[data-preview]');
    const codeEl = root.querySelector('[data-code]');
    const count = root.querySelector('[data-count]');
    const hint = root.querySelector('[data-hint]');
    const reset = root.querySelector('[data-reset]');

    const write = (o) => {
        f('mode').value = o.mode;
        f('axis').value = o.axis;
        f('style').value = o.style;
        f('width').value = String(o.width);
        f('thumbNull').checked = o.thumbColor === null;
        f('trackNull').checked = o.trackColor === null;
        if (o.thumbColor) f('thumbColor').value = o.thumbColor;
        if (o.trackColor) f('trackColor').value = o.trackColor;
        f('autoHide').checked = o.autoHide;
        f('autoHideDelay').value = String(o.autoHideDelay);
        f('lerp').value = String(o.lerp);
    };

    const read = () => ({
        mode: f('mode').value,
        axis: f('axis').value,
        style: f('style').value,
        width: Number(f('width').value),
        thumbColor: f('thumbNull').checked ? null : f('thumbColor').value,
        trackColor: f('trackNull').checked ? null : f('trackColor').value,
        autoHide: f('autoHide').checked,
        autoHideDelay: Number(f('autoHideDelay').value),
        lerp: Number(f('lerp').value),
    });

    // Controls that do not apply right now are disabled; focus is never on them when that changes
    // (it is on the mode radio, the autoHide box or the null box that caused it).
    const sync = (o) => {
        f('thumbColor').disabled = o.thumbColor === null;
        f('trackColor').disabled = o.trackColor === null;
        f('autoHideDelay').disabled = !o.autoHide;
        f('lerp').disabled = o.mode !== 'simulated';
        root.querySelectorAll('[data-out]').forEach((out) => {
            out.value = `${f(out.dataset.out).value}${out.dataset.unit ? ` ${out.dataset.unit}` : ''}`;
        });
        const text = HINTS[o.mode] || '';
        if (hint.textContent !== text) hint.textContent = text; // live region: announce mode changes only
        renderSnippet(codeEl, buildCode({ element: '.preview', ...o }));
    };

    write(INITIAL);
    const scrollbar = new Scrollbar({ element: preview, ...INITIAL });
    let updates = 0;
    const showCount = () => {
        count.textContent = scrollbar.active
            ? `one instance · update() × ${updates}`
            : 'touch device: the instance is inert (disableTouch)';
    };

    const apply = () => {
        const o = read();
        scrollbar.update(o); // the same instance, whatever changed
        updates++;
        sync(o);
        showCount();
    };

    const onReset = () => {
        write(INITIAL);
        apply();
    };
    const onSubmit = (e) => e.preventDefault();

    form.addEventListener('input', apply);
    form.addEventListener('submit', onSubmit);
    reset.addEventListener('click', onReset);
    sync(INITIAL);
    showCount();

    let done = false;
    return () => {
        if (done) return;
        done = true;
        form.removeEventListener('input', apply);
        form.removeEventListener('submit', onSubmit);
        reset.removeEventListener('click', onReset);
        scrollbar.destroy();
        root.classList.remove('c--play-x');
        root.textContent = '';
    };
}

defineExample({
    id: 'playground',
    kicker: 'Every option · update()',
    title: 'Playground',
    description:
        'Every control calls update() on one instance: style, colors and timing, and also mode and axis, which rebuild the bar in place. The code below the preview lists only the options that differ from the defaults.',
    options: ['update(newOptions)', 'mode', 'axis', 'style', 'width', 'thumbColor / trackColor', 'autoHide / autoHideDelay', 'lerp'],
    code: CODE,
    mount: mountPlayground,
});
