import Scrollbar from '../../core/Scrollbar.js';
import { defineExample } from './registry.js';
import { wheelToHorizontal, snapStops, stepStop, nearestStop, navState } from './support/gallery-wheel.js';
import { POSTERS, posterSvg } from './support/posters.js';

const CODE = `import Scrollbar from '@andresclua/scrollbar';
import '@andresclua/scrollbar/style.css';

// .gallery > .c--scrollbar-a__content { scroll-snap-type: x mandatory }
const gallery = document.querySelector('.gallery');
const content = gallery.querySelector('.c--scrollbar-a__content');
const scrollbar = new Scrollbar({ element: gallery, axis: 'x', style: 'thin' });

// The vertical wheel moves the gallery while it still has room that way.
let target = null;
let idle;
content.addEventListener('wheel', (e) => {
  if (e.ctrlKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;
  const max = content.scrollWidth - content.clientWidth;
  const from = target ?? content.scrollLeft;
  const x = Math.min(max, Math.max(0, from + e.deltaY * (e.deltaMode === 1 ? 40 : 1)));
  if (Math.abs(x - from) < 1) return; // at the end: the page scrolls on
  e.preventDefault();
  target = x;
  content.style.scrollSnapType = 'none'; // ease freely, snap again when idle
  scrollbar.scrollTo({ x }, true);
}, { passive: false });

content.addEventListener('scroll', () => {
  clearTimeout(idle);
  idle = setTimeout(() => {
    target = null;
    content.style.scrollSnapType = '';
  }, 150);
});`;

const ICON = (d) => `<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" focusable="false"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const pad = (n) => String(n).padStart(2, '0');

function markup(id) {
    const cards = POSTERS.map((p, i) => `
        <li class="c--gallery-x__card" style="--p-bg:${p.bg};--p-ink:${p.ink};--p-accent:${p.accent}">
            ${posterSvg(p, i)}
            <div class="c--gallery-x__type">
                <p class="c--gallery-x__meta"><span>${p.no}</span><span>${p.year} · ${p.minutes} min</span></p>
                <h3 class="c--gallery-x__title">${p.title}</h3>
                <p class="c--gallery-x__credit">A film by ${p.director} · ${p.country}</p>
            </div>
        </li>`).join('');
    return `
        <div class="c--gallery-x__masthead">
            <p class="c--gallery-x__festival"><span class="c--gallery-x__logo">Nocturne</span> <span class="c--gallery-x__edition">Night film festival · Retrospective 1974–1989</span></p>
            <div class="c--gallery-x__controls">
                <span class="c--gallery-x__count" aria-hidden="true"><b data-count>01</b> / ${pad(POSTERS.length)}</span>
                <button type="button" class="c--gallery-x__btn" data-step="-1" aria-controls="${id}" aria-label="Previous poster">${ICON('M12 4l-6 6 6 6')}</button>
                <button type="button" class="c--gallery-x__btn" data-step="1" aria-controls="${id}" aria-label="Next poster">${ICON('M8 4l6 6-6 6')}</button>
            </div>
        </div>
        <div class="c--scrollbar-a c--gallery-x__scroller">
            <div class="c--scrollbar-a__content c--gallery-x__content" id="${id}" tabindex="0" role="region" aria-label="Festival posters, scrolls horizontally. Use the arrow keys to move one poster.">
                <ol class="c--gallery-x__row">${cards}</ol>
            </div>
        </div>
        <p class="c--gallery-x__hint">Wheel, drag the bar, <kbd>←</kbd> <kbd>→</kbd> or the arrows. At either end the wheel hands back to the page.</p>`;
}

defineExample({
    id: 'gallery-x',
    kicker: 'Horizontal · axis x',
    title: 'Horizontal gallery',
    description:
        'A snapping row of posters with a thin bar underneath. The vertical wheel moves the row sideways while it still has room in that direction, then lets the page scroll on. Buttons and arrow keys step one poster at a time.',
    options: ["axis: 'x'", "style: 'thin'", 'scrollTo({ x }, true)', 'scroll-snap-type: x mandatory'],
    code: CODE,
    mount(root) {
        root.classList.add('c--gallery-x');
        root.innerHTML = markup('gallery-x-content');
        const scroller = root.querySelector('.c--gallery-x__scroller');
        const content = root.querySelector('.c--gallery-x__content');
        const cards = [...root.querySelectorAll('.c--gallery-x__card')];
        const count = root.querySelector('[data-count]');
        const [prev, next] = root.querySelectorAll('[data-step]');
        const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)');

        const scrollbar = new Scrollbar({ element: scroller, axis: 'x', style: 'thin' });

        let target = null; // where a JS-driven move is heading
        let dir = 0; // direction of the last wheel move: settle forward, never back to where it started
        let idle = null;
        const max = () => Math.max(0, content.scrollWidth - content.clientWidth);
        const stops = () => {
            const padLeft = parseFloat(getComputedStyle(content).scrollPaddingLeft) || 0;
            return snapStops(cards.map((c) => c.offsetLeft - padLeft), max());
        };

        // Snap is switched off while the eased move runs (it would fight each frame) and back on when idle.
        const go = (x) => {
            target = x;
            const smooth = !reduce?.matches;
            if (scrollbar.active) {
                root.classList.add('c--gallery-x--free');
                scrollbar.scrollTo({ x }, smooth);
            } else {
                content.scrollTo({ left: x, behavior: smooth ? 'smooth' : 'auto' });
            }
        };

        const settle = () => {
            idle = null;
            if (!root.classList.contains('c--gallery-x--free')) return;
            const x = content.scrollLeft;
            const s = stops();
            const near = s.some((p) => Math.abs(p - x) <= 1) ? x : dir ? stepStop(s, x, dir) : nearestStop(s, x);
            if (Math.abs(near - x) > 1) return go(near);
            target = null;
            dir = 0;
            root.classList.remove('c--gallery-x--free');
        };

        // Counter shows the fully visible posters, e.g. "03–05".
        const sync = () => {
            const x = content.scrollLeft;
            const right = x + content.clientWidth;
            const seen = cards.map((c, i) => [i, c.offsetLeft, c.offsetLeft + c.offsetWidth]).filter(([, a, b]) => a >= x - 2 && b <= right + 2);
            const first = seen.length ? seen[0][0] + 1 : 1;
            const last = seen.length ? seen[seen.length - 1][0] + 1 : 1;
            count.textContent = first === last ? pad(first) : `${pad(first)}–${pad(last)}`;
            // aria-disabled, never the disabled attribute: a focused button that disables would drop focus to body.
            const { prevDisabled, nextDisabled } = navState(x, max());
            prev.setAttribute('aria-disabled', String(prevDisabled));
            next.setAttribute('aria-disabled', String(nextDisabled));
        };

        const onScroll = () => {
            sync();
            clearTimeout(idle);
            idle = setTimeout(settle, 150);
        };

        const onWheel = (e) => {
            const hit = wheelToHorizontal({
                deltaX: e.deltaX, deltaY: e.deltaY, deltaMode: e.deltaMode, ctrlKey: e.ctrlKey,
                base: target ?? content.scrollLeft, clientWidth: content.clientWidth, scrollWidth: content.scrollWidth,
            });
            if (!hit) return;
            e.preventDefault();
            // A simulated body instance (Smooth page scroll example) listens on window and ignores defaultPrevented.
            e.stopPropagation();
            dir = Math.sign(hit.x - (target ?? content.scrollLeft));
            go(hit.x);
        };

        const step = (d) => {
            dir = 0;
            go(stepStop(stops(), target ?? content.scrollLeft, d));
        };
        const onClick = (e) => {
            if (e.currentTarget.getAttribute('aria-disabled') === 'true') return;
            step(Number(e.currentTarget.dataset.step));
        };
        const onKey = (e) => {
            const keys = { ArrowRight: () => step(1), ArrowLeft: () => step(-1), Home: () => go(0), End: () => go(max()) };
            if (!keys[e.key] || e.altKey || e.ctrlKey || e.metaKey) return;
            e.preventDefault();
            keys[e.key]();
        };

        content.addEventListener('wheel', onWheel, { passive: false });
        content.addEventListener('scroll', onScroll, { passive: true });
        content.addEventListener('keydown', onKey);
        prev.addEventListener('click', onClick);
        next.addEventListener('click', onClick);
        window.addEventListener('resize', sync);
        sync();

        return () => {
            clearTimeout(idle);
            content.removeEventListener('wheel', onWheel);
            content.removeEventListener('scroll', onScroll);
            content.removeEventListener('keydown', onKey);
            prev.removeEventListener('click', onClick);
            next.removeEventListener('click', onClick);
            window.removeEventListener('resize', sync);
            scrollbar.destroy();
            root.classList.remove('c--gallery-x', 'c--gallery-x--free');
            root.textContent = '';
        };
    },
});
