import Scrollbar from '../../core/Scrollbar.js';
import { defineExample } from './registry.js';
import { mountHud } from '../hud.js';

const CODE = `import Scrollbar from '@andresclua/scrollbar';
import '@andresclua/scrollbar/style.css';

const meter = document.querySelector('.progress'); // <progress max="1">
const scrollbar = new Scrollbar({
  element: 'body',
  mode: 'simulated',
  style: 'thin',
  autoHide: true,
  onScroll: ({ progressY }) => { meter.value = progressY; },
});

// disable() restores the browser's own bar; enable() brings the smooth one back.
const button = document.querySelector('.toggle'); // aria-pressed="true"
button.addEventListener('click', () => {
  const on = button.getAttribute('aria-pressed') === 'true';
  if (on) scrollbar.disable();
  else scrollbar.enable();
  button.setAttribute('aria-pressed', String(!on));
});`;

const R = 52;
const RING = 2 * Math.PI * R;

function markup() {
    return `
        <div class="c--smooth-x__unit">
            <div class="c--smooth-x__plate">
                <p class="c--smooth-x__model">SMOOTH-1 <span>page scroll unit</span></p>
                <button type="button" class="c--smooth-x__toggle" aria-pressed="true" data-toggle>
                    <span class="c--smooth-x__led" aria-hidden="true"></span>
                    <span class="c--smooth-x__toggle-label">Smooth scroll</span>
                    <span class="c--smooth-x__rocker" aria-hidden="true"><span>Off</span><span>On</span></span>
                </button>
                <p class="c--smooth-x__status" role="status" data-status></p>
                <dl class="c--smooth-x__specs">
                    <div><dt>Mode</dt><dd>simulated</dd></div>
                    <div><dt>Lerp</dt><dd>0.1</dd></div>
                    <div><dt>Style</dt><dd>thin</dd></div>
                    <div><dt>Auto-hide</dt><dd>800 ms</dd></div>
                </dl>
            </div>
            <div class="c--smooth-x__screen">
                <svg class="c--smooth-x__dial" viewBox="0 0 128 128" aria-hidden="true" focusable="false">
                    <circle cx="64" cy="64" r="${R}" class="c--smooth-x__dial-track"/>
                    <circle cx="64" cy="64" r="${R}" class="c--smooth-x__dial-value" data-dial stroke-dasharray="${RING}" stroke-dashoffset="${RING}"/>
                    <text x="64" y="70" text-anchor="middle" class="c--smooth-x__dial-text" data-dial-text>0%</text>
                </svg>
                <div class="c--smooth-x__hud" data-hud aria-label="Page scroll position"></div>
            </div>
        </div>
        <div class="c--smooth-x__notes">
            <p>This example owns the page's scrollbar. Creating a second instance on <code>body</code> replaces the page's own native one, so the wheel now eases the real scroll position with <code>lerp</code>. Keyboard, anchors and find-in-page still move the page as usual.</p>
            <p>Switch it off and <code>disable()</code> removes the custom bar and gives the browser's native scrollbar back. Switch it on and <code>enable()</code> rebuilds it.</p>
            <p>With reduced motion requested, simulated mode does not animate: the wheel scrolls natively and only the custom bar remains.</p>
        </div>`;
}

defineExample({
    id: 'page-smooth',
    kicker: 'Page · mode simulated',
    title: 'Smooth page scroll',
    description:
        "A body instance in simulated mode eases wheel scrolling of this whole page. The switch calls disable() and enable(); the readout is fed by onScroll and shows the page's progressY.",
    options: ["element: 'body'", "mode: 'simulated'", "style: 'thin'", 'autoHide: true', 'onScroll', 'disable() / enable()'],
    code: CODE,
    mount(root) {
        root.classList.add('c--smooth-x');
        root.innerHTML = markup();
        const button = root.querySelector('[data-toggle]');
        const status = root.querySelector('[data-status]');
        const dial = root.querySelector('[data-dial]');
        const dialText = root.querySelector('[data-dial-text]');
        const updateHud = mountHud(root.querySelector('[data-hud]'));
        const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)');

        const show = (pos) => {
            updateHud(pos);
            const p = Math.min(1, Math.max(0, pos.progressY || 0));
            dial.setAttribute('stroke-dashoffset', String(RING * (1 - p)));
            dialText.textContent = `${Math.round(p * 100)}%`;
        };

        const scrollbar = new Scrollbar({ element: 'body', mode: 'simulated', style: 'thin', autoHide: true, onScroll: show });
        let on = scrollbar.active;

        // Off (or inert on touch) there is no onScroll: keep the readout alive from the native scroll.
        const doc = document.scrollingElement || document.documentElement;
        const read = () => {
            const max = doc.scrollHeight - doc.clientHeight;
            show({ x: doc.scrollLeft, y: doc.scrollTop, progressX: 0, progressY: max > 0 ? doc.scrollTop / max : 0 });
        };
        const onNativeScroll = () => {
            if (!on) read();
        };

        const render = () => {
            button.setAttribute('aria-pressed', String(on));
            root.classList.toggle('c--smooth-x--off', !on);
            if (!scrollbar.active) {
                button.disabled = true;
                status.textContent = 'Touch device: the custom bar opts out (disableTouch), native scrolling.';
                return;
            }
            const motion = reduce?.matches ? ' · reduced motion: the wheel scrolls natively' : '';
            status.textContent = on ? `Smooth scroll on · mode simulated${motion}` : 'Smooth scroll off · native browser bar';
        };

        const onClick = () => {
            if (on) scrollbar.disable();
            else scrollbar.enable();
            on = !on;
            render();
            read();
        };

        button.addEventListener('click', onClick);
        window.addEventListener('scroll', onNativeScroll, { passive: true });
        reduce?.addEventListener?.('change', render);
        render();
        read();

        return () => {
            button.removeEventListener('click', onClick);
            window.removeEventListener('scroll', onNativeScroll);
            reduce?.removeEventListener?.('change', render);
            scrollbar.destroy();
            root.classList.remove('c--smooth-x', 'c--smooth-x--off');
            root.textContent = '';
        };
    },
});
