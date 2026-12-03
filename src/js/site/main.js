import Scrollbar from '../core/Scrollbar.js';
import { renderSnippet } from './code.js';
import { mountHud } from './hud.js';
import { INSTALL, QUICKSTART } from './snippets.js';

const SNIPPETS = { 'install-cmd': INSTALL, quickstart: QUICKSTART };
document.querySelectorAll('[data-snippet]').forEach((el) => {
  renderSnippet(el, SNIPPETS[el.dataset.snippet], { lang: el.dataset.lang || 'js' });
});

// Chapter indicator: current chapter from IntersectionObserver, percentage from the scroll position.
const chapters = [...document.querySelectorAll('[data-chapter]')];
const indicator = document.querySelector('.c--indicator-a');
const num = indicator.querySelector('.c--indicator-a__number');
const title = indicator.querySelector('.c--indicator-a__title');
const pct = indicator.querySelector('.c--indicator-a__progress');

const setChapter = (el) => {
  num.textContent = String(chapters.indexOf(el)).padStart(2, '0');
  title.textContent = el.dataset.chapter;
};
const visible = new Set();
const io = new IntersectionObserver(
  (entries) => {
    entries.forEach((e) => (e.isIntersecting ? visible.add(e.target) : visible.delete(e.target)));
    const current = chapters.filter((c) => visible.has(c)).pop();
    if (current) setChapter(current);
  },
  { rootMargin: '-45% 0px -50% 0px' }
);
chapters.forEach((c) => io.observe(c));

const updateHud = mountHud(document.querySelector('[data-hud-root]'));
const onScroll = (pos) => {
  updateHud(pos);
  pct.textContent = `${Math.round(pos.progressY * 100)}%`;
};

const scrollbar = new Scrollbar({
  element: 'body',
  mode: 'simulated',
  style: 'secondary',
  autoHide: true,
  onScroll,
});

// Touch devices opt out of the custom bar (and its callbacks): keep the readouts alive from the native scroll.
if (!scrollbar.active) {
  const root = document.scrollingElement || document.documentElement;
  window.addEventListener(
    'scroll',
    () => {
      const max = root.scrollHeight - root.clientHeight;
      onScroll({ x: root.scrollLeft, y: root.scrollTop, progressX: 0, progressY: max > 0 ? root.scrollTop / max : 0 });
    },
    { passive: true }
  );
}

// Strip demo: a second instance, scoped to the horizontal strip.
const strip = document.getElementById('strip');
if (strip) new Scrollbar({ element: strip, mode: 'native', axis: 'x', style: 'tertiary' });
