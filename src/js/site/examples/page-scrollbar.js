import Scrollbar from '../../core/Scrollbar.js';
import '../../../../scss/themes.scss'; // the CSS-variable flavor of the themes (what '@andresclua/scrollbar/themes.css' ships)
import { defineExample } from './registry.js';
import { mountHud } from '../hud.js';
import { recommendedStyle } from './support/page-scrollbar.js';

const CODE = `import Scrollbar from '@andresclua/scrollbar';
import '@andresclua/scrollbar/style.css';
import '@andresclua/scrollbar/themes.css'; // [data-scrollbar-theme='neon'] { --scrollbar-thumb: ... }

// One instance on body replaces the scrollbar of the whole page.
const scrollbar = new Scrollbar({
  element: 'body',
  mode: 'simulated',
  style: 'secondary',
  autoHide: true,
});

// Themes are CSS variables: the attribute can sit on <html> (or any ancestor of the scrollbar).
document.documentElement.dataset.scrollbarTheme = 'neon';
scrollbar.update({ style: 'tertiary' }); // the style a theme recommends is an option, not CSS
scrollbar.update({ autoHide: false });

// No theme: remove the attribute and the default colors come back.
delete document.documentElement.dataset.scrollbarTheme;

// disable() restores the browser's own bar; enable() brings the custom one back.
scrollbar.disable();
scrollbar.enable();`;

const STYLES = ['primary', 'secondary', 'tertiary'];
const THEMES = [['', 'None'], ['light', 'Light'], ['dark', 'Dark'], ['neon', 'Neon'], ['paper', 'Paper'], ['glass', 'Glass']];

const radio = (name, value, label, checked, extra = '') => `
    <label class="c--pagebar-x__option">
        <input type="radio" name="${name}" value="${value}"${checked ? ' checked' : ''} />
        ${extra}<span>${label}</span>
    </label>`;

function markup() {
    const styles = STYLES.map((s) => radio('pagebar-style', s, s, s === 'secondary', `<span class="c--pagebar-x__glyph c--pagebar-x__glyph--${s}" aria-hidden="true"><i></i></span>`)).join('');
    const themes = THEMES.map(([v, l]) => radio('pagebar-theme', v, l, v === '', `<span class="c--pagebar-x__swatch"${v ? ` data-scrollbar-theme="${v}"` : ''} data-swatch="${v}" aria-hidden="true"><i></i></span>`)).join('');
    return `
        <div class="c--pagebar-x__controls">
            <button type="button" class="c--pagebar-x__toggle" aria-pressed="true" data-toggle>
                <span class="c--pagebar-x__led" aria-hidden="true"></span>
                <span class="c--pagebar-x__toggle-label">Smooth scroll</span>
                <span class="c--pagebar-x__rocker" aria-hidden="true"><span>Off</span><span>On</span></span>
            </button>
            <fieldset class="c--pagebar-x__group">
                <legend class="c--pagebar-x__legend">Style</legend>
                <div class="c--pagebar-x__options">${styles}</div>
            </fieldset>
            <fieldset class="c--pagebar-x__group">
                <legend class="c--pagebar-x__legend">Theme</legend>
                <div class="c--pagebar-x__options">${themes}</div>
            </fieldset>
            <label class="c--pagebar-x__check">
                <input type="checkbox" name="pagebar-autohide" checked />
                <span>Auto-hide when idle</span>
            </label>
        </div>
        <div class="c--pagebar-x__side">
            <div class="c--pagebar-x__hud" data-hud aria-label="Page scroll position"></div>
            <p class="c--pagebar-x__status" role="status" data-status></p>
            <p class="c--pagebar-x__note" data-touch hidden>Touch device: the custom bar opts out (disableTouch), so this page keeps its native scrollbar and these controls do nothing.</p>
        </div>`;
}

defineExample({
    id: 'page-scrollbar',
    kicker: 'Page · mode simulated',
    title: 'Page scrollbar',
    description:
        "This styles the scrollbar of the whole page, live. A body instance replaces this page's own: pick a style, a theme or auto-hide and the bar at the edge of the window changes through update(). A theme is a data-scrollbar-theme attribute on <html> plus the style it recommends. The switch calls disable() and enable().",
    options: ["element: 'body'", "mode: 'simulated'", "style: 'primary' | 'secondary' | 'tertiary'", 'autoHide', 'update({ style, autoHide })', 'data-scrollbar-theme', 'disable() / enable()'],
    code: CODE,
    mount(root) {
        root.classList.add('c--pagebar-x');
        root.innerHTML = markup();
        const $ = (s) => root.querySelector(s);
        const button = $('[data-toggle]');
        const status = $('[data-status]');
        const touchNote = $('[data-touch]');
        const hide = $('input[name="pagebar-autohide"]');
        const updateHud = mountHud($('[data-hud]'));
        const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)');
        const html = document.documentElement;

        const scrollbar = new Scrollbar({ element: 'body', mode: 'simulated', style: 'secondary', autoHide: true, onScroll: updateHud });
        let on = scrollbar.active;
        let theme = '';

        // Off (or inert on touch) there is no onScroll: keep the readout alive from the native scroll.
        const doc = document.scrollingElement || document.documentElement;
        const read = () => {
            const max = doc.scrollHeight - doc.clientHeight;
            updateHud({ x: doc.scrollLeft, y: doc.scrollTop, progressX: 0, progressY: max > 0 ? doc.scrollTop / max : 0 });
        };
        const onNativeScroll = () => {
            if (!on) read();
        };

        const render = () => {
            button.setAttribute('aria-pressed', String(on));
            root.classList.toggle('c--pagebar-x--off', !on);
            if (!scrollbar.active) {
                root.classList.add('c--pagebar-x--inert');
                button.disabled = true;
                inputs.forEach((i) => (i.disabled = true)); // nothing to drive: the instance is inert
                touchNote.hidden = false;
                status.textContent = 'Native scrolling · custom bar inactive';
                return;
            }
            const motion = reduce?.matches ? ' · reduced motion: the wheel scrolls natively' : '';
            const t = theme ? ` · theme ${theme}` : '';
            status.textContent = on ? `Custom bar on${t}${motion}` : 'Custom bar off · native browser bar';
        };

        const setStyle = (style) => {
            const radioEl = $(`input[name="pagebar-style"][value="${style}"]`);
            if (radioEl) radioEl.checked = true;
            scrollbar.update({ style });
        };
        const onStyle = (e) => {
            if (scrollbar.active) scrollbar.update({ style: e.target.value });
        };
        const onTheme = (e) => {
            if (!scrollbar.active) return;
            theme = e.target.value;
            if (theme) html.dataset.scrollbarTheme = theme;
            else delete html.dataset.scrollbarTheme;
            const style = recommendedStyle(theme);
            if (style) setStyle(style);
            render();
        };
        const onHide = () => {
            if (scrollbar.active) scrollbar.update({ autoHide: hide.checked });
        };
        const onClick = () => {
            if (on) scrollbar.disable();
            else scrollbar.enable();
            on = !on;
            render();
            read();
        };

        const styleInputs = [...root.querySelectorAll('input[name="pagebar-style"]')];
        const themeInputs = [...root.querySelectorAll('input[name="pagebar-theme"]')];
        const inputs = [...styleInputs, ...themeInputs, hide];
        styleInputs.forEach((i) => i.addEventListener('change', onStyle));
        themeInputs.forEach((i) => i.addEventListener('change', onTheme));
        hide.addEventListener('change', onHide);
        button.addEventListener('click', onClick);
        window.addEventListener('scroll', onNativeScroll, { passive: true });
        reduce?.addEventListener?.('change', render);
        render();
        read();

        return () => {
            styleInputs.forEach((i) => i.removeEventListener('change', onStyle));
            themeInputs.forEach((i) => i.removeEventListener('change', onTheme));
            hide.removeEventListener('change', onHide);
            button.removeEventListener('click', onClick);
            window.removeEventListener('scroll', onNativeScroll);
            reduce?.removeEventListener?.('change', render);
            scrollbar.destroy();
            delete html.dataset.scrollbarTheme;
            root.classList.remove('c--pagebar-x', 'c--pagebar-x--off', 'c--pagebar-x--inert');
            root.textContent = '';
        };
    },
});
