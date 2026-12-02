import Scrollbar from '../../core/Scrollbar.js';
import { defineExample } from './registry.js';
import { shouldLoadMore, sightings } from './support/feed.js';

const CODE = `import Scrollbar from '@andresclua/scrollbar';
import '@andresclua/scrollbar/style.css';

const feed = document.querySelector('.feed'); // .c--scrollbar-a
const list = feed.querySelector('.cards'); // inside .c--scrollbar-a__content
const more = document.querySelector('.load-more');
const MAX = 48;
let loading = false;
let infinite = false; // a toggle turns this on

const shouldLoadMore = ({ progressY, loading, count, max, threshold = 0.95 }) =>
  !loading && count < max && progressY >= threshold;

const scrollbar = new Scrollbar({
  element: feed,
  style: 'rail',
  onScroll: ({ progressY }) => {
    const count = list.children.length;
    if (infinite && shouldLoadMore({ progressY, loading, count, max: MAX })) loadMore();
  },
});

async function loadMore() {
  if (loading || list.children.length >= MAX) return;
  loading = true; // the guard: one load at a time
  const cards = await fetchCards(list.children.length, 6); // your data source
  list.append(...cards);
  // Children are not observed: re-measure now, or the thumb keeps its old size until the next scroll.
  scrollbar.update({});
  loading = false;
  more.hidden = list.children.length >= MAX;
}

more.addEventListener('click', loadMore);`;

const START = 12;
const BATCH = 6;
const MAX = 48;
const DELAY = 650; // ms: a stand-in for the network
const HABITAT = { shore: 'Shore', sea: 'Open sea', cliff: 'Cliff', marsh: 'Salt marsh', heath: 'Heath' };

const ago = (m) => (m < 60 ? `${m} min ago` : `${Math.floor(m / 60)} h ${m % 60} min ago`);

const node = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
};

function card(s) {
    const li = node('li', 'c--feed-x__card');
    li.dataset.habitat = s.habitat;
    li.tabIndex = -1;
    const head = node('div', 'c--feed-x__card-head');
    const name = node('h4', 'c--feed-x__species', s.species);
    const count = node('span', 'c--feed-x__count', `×${s.count}`);
    count.setAttribute('aria-label', `${s.count} seen`);
    head.append(name, count);
    const latin = node('p', 'c--feed-x__latin', s.latin);
    const meta = node('p', 'c--feed-x__meta');
    const who = node('span', 'c--feed-x__observer', s.observer);
    who.setAttribute('aria-label', `Observer ${s.observer}`);
    meta.append(
        who,
        node('span', 'c--feed-x__place', s.place),
        node('span', 'c--feed-x__ago', ago(s.minutesAgo)),
        node('span', 'c--feed-x__habitat', HABITAT[s.habitat]),
    );
    li.append(head, latin, meta);
    return li;
}

function markup(ids) {
    return `
        <div class="c--feed-x__app">
            <header class="c--feed-x__head">
                <div class="c--feed-x__brand">
                    <svg class="c--feed-x__logo" viewBox="0 0 32 32" width="30" height="30" aria-hidden="true" focusable="false"><circle cx="16" cy="16" r="15" fill="currentColor"/><path d="M7 19c4-1 6-5 10-6 3-1 6 0 8 2-2 0-3 1-4 2-2 3-6 5-10 4-2 0-3-1-4-2z" fill="#f2ede1"/><circle cx="21.5" cy="14.5" r="1" fill="#1f2a22"/></svg>
                    <div>
                        <p class="c--feed-x__app-name">Tidewatch</p>
                        <h3 class="c--feed-x__title" id="${ids.title}">Coast sightings, today</h3>
                    </div>
                </div>
                <p class="c--feed-x__tally"><b data-loaded>${START}</b> of ${MAX}</p>
                <button type="button" class="c--feed-x__switch" aria-pressed="false" data-infinite>
                    <span class="c--feed-x__switch-track" aria-hidden="true"><span></span></span>
                    Infinite scroll
                </button>
            </header>
            <div class="c--scrollbar-a c--feed-x__scroller" data-scroller>
                <div class="c--scrollbar-a__content c--feed-x__content" tabindex="0" role="region" aria-labelledby="${ids.title}" data-content>
                    <ol class="c--feed-x__list" data-list></ol>
                    <div class="c--feed-x__skeleton" aria-hidden="true" hidden data-skeleton><i></i><i></i></div>
                    <button type="button" class="c--feed-x__more" data-more>Load ${BATCH} more</button>
                    <p class="c--feed-x__end" tabindex="-1" hidden data-end><b>End of feed</b> All ${MAX} sightings from today are loaded.</p>
                </div>
            </div>
            <footer class="c--feed-x__foot">
                <span><code>update({})</code> after each batch</span>
                <span class="c--feed-x__readout" data-readout></span>
            </footer>
            <p class="u--visually-hidden" role="status" data-status></p>
        </div>`;
}

defineExample({
    id: 'dynamic',
    kicker: 'Dynamic content · update({})',
    title: 'Dynamic content',
    description:
        "A feed that grows. The library watches the container's size, not its children, so after appending cards the code calls update({}) and the rail's thumb shrinks to match. Switch on infinite scroll and onScroll loads the next batch near the end (progressY of 0.95 or more), one load at a time, up to a fixed cap.",
    options: ["style: 'rail'", 'onScroll', 'update({})'],
    code: CODE,
    mount(root) {
        root.classList.add('c--feed-x');
        root.innerHTML = markup({ title: 'feed-x-title' });
        const bar = root.querySelector('[data-scroller]');
        const content = root.querySelector('[data-content]');
        const list = root.querySelector('[data-list]');
        const more = root.querySelector('[data-more]');
        const end = root.querySelector('[data-end]');
        const skeleton = root.querySelector('[data-skeleton]');
        const loaded = root.querySelector('[data-loaded]');
        const toggle = root.querySelector('[data-infinite]');
        const status = root.querySelector('[data-status]');
        const readout = root.querySelector('[data-readout]');

        let count = 0;
        let loading = false;
        let infinite = false;
        let timer = null;

        const append = (n) => {
            const cards = sightings(count, n).map(card);
            list.append(...cards);
            count += cards.length;
            return cards;
        };
        append(START);

        const showReadout = () => {
            const thumb = bar.querySelector('.c--scrollbar-a__overlay[data-scrollbar-axis="y"] .c--scrollbar-a__overlay__item');
            const h = thumb ? Math.round(parseFloat(thumb.style.height) || 0) : 0;
            readout.textContent = `${count} cards · ${content.scrollHeight.toLocaleString('en')} px tall · thumb ${h} px`;
        };

        const sync = () => {
            loaded.textContent = String(count);
            const full = count >= MAX;
            more.hidden = full;
            end.hidden = !full;
            more.setAttribute('aria-disabled', String(loading));
            more.textContent = loading ? 'Loading…' : `Load ${Math.min(BATCH, MAX - count)} more`;
            skeleton.hidden = !loading;
        };

        const load = (fromButton) => {
            if (loading || count >= MAX) return;
            loading = true;
            status.textContent = 'Loading more sightings';
            sync();
            timer = setTimeout(() => {
                timer = null;
                const before = count;
                const cards = append(Math.min(BATCH, MAX - count));
                loading = false;
                const hadFocus = document.activeElement === more;
                sync(); // also swaps the button for the end-of-feed note at the cap
                // Appending children does not resize the container, so nothing tells the library: re-measure here.
                scrollbar.update({});
                showReadout();
                status.textContent = count >= MAX
                    ? `End of feed. All ${MAX} sightings loaded.`
                    : `${count - before} more sightings, ${count} of ${MAX}.`;
                // Keyboard users continue at the first new card; the button may be hidden now.
                if (fromButton || hadFocus) (cards[0] || end).focus({ preventScroll: true });
            }, DELAY);
        };

        const progressNow = () => {
            const max = content.scrollHeight - content.clientHeight;
            return max > 1 ? Math.min(1, Math.max(0, content.scrollTop / max)) : 0;
        };

        const onPosition = ({ progressY }) => {
            if (infinite && shouldLoadMore({ progressY, loading, count, max: MAX })) load(false);
        };

        const scrollbar = new Scrollbar({ element: bar, style: 'rail', onScroll: onPosition });
        // Inert on touch (no onScroll): read the native scroll instead.
        const fallback = scrollbar.active ? null : () => onPosition({ progressY: progressNow() });
        if (fallback) content.addEventListener('scroll', fallback, { passive: true });

        const onMore = () => {
            if (more.getAttribute('aria-disabled') === 'true') return;
            load(true);
        };
        const onToggle = () => {
            infinite = !infinite;
            toggle.setAttribute('aria-pressed', String(infinite));
            // Already at the end when switching on: that counts as reaching it.
            onPosition({ progressY: progressNow() });
        };

        more.addEventListener('click', onMore);
        toggle.addEventListener('click', onToggle);
        sync();
        showReadout();

        let done = false;
        return () => {
            if (done) return;
            done = true;
            clearTimeout(timer);
            timer = null;
            if (fallback) content.removeEventListener('scroll', fallback);
            more.removeEventListener('click', onMore);
            toggle.removeEventListener('click', onToggle);
            scrollbar.destroy();
            root.classList.remove('c--feed-x');
            root.textContent = '';
        };
    },
});
