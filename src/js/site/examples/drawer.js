import Scrollbar from '../../core/Scrollbar.js';
import { defineExample } from './registry.js';
import { BOOKING, STOPS, TRAVELLERS, SECTIONS, NOTES } from './support/voyage.js';

const CODE = `import Scrollbar from '@andresclua/scrollbar';
import '@andresclua/scrollbar/style.css';

// <dialog class="drawer" aria-labelledby="drawer-title">
//   <h3 id="drawer-title">…</h3> <button class="close">Close</button>
//   <div class="c--scrollbar-a">
//     <div class="c--scrollbar-a__content" tabindex="0">…long content…</div>
//   </div>
// </dialog>
const drawer = document.querySelector('.drawer');
const opener = document.querySelector('.open-drawer');
const content = drawer.querySelector('.c--scrollbar-a__content');

// Its own instance, next to the page's: a wheel inside the drawer scrolls only the drawer.
new Scrollbar({
  element: drawer.querySelector('.c--scrollbar-a'),
  style: 'pill',
  autoHide: true,
});

opener.addEventListener('click', () => {
  drawer.showModal(); // modal: Escape closes it and the page behind is inert
  content.focus();
});
drawer.querySelector('.close').addEventListener('click', () => drawer.close());
drawer.addEventListener('click', (e) => {
  if (e.target === drawer) drawer.close(); // a click on the backdrop
});
drawer.addEventListener('close', () => opener.focus());`;

const ICON_CLOSE = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
const ICON_SHIP = '<svg viewBox="0 0 24 16" width="22" height="15" aria-hidden="true" focusable="false"><path d="M2 10h20l-3 5H5zM6 10V6h9l3 4M9 6V3h4v3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>';

const rows = (list) => list.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');

function drawerBody() {
    const stops = STOPS.map(
        (s, i) => `<li class="c--drawer-x__stop${i === 1 || i === STOPS.length - 1 ? ' c--drawer-x__stop--key' : ''}">
            <time class="c--drawer-x__stop-time">${s.time}</time>
            <span class="c--drawer-x__stop-place">${s.place}</span>
            <span class="c--drawer-x__stop-note">${s.note}</span>
        </li>`,
    ).join('');
    const people = TRAVELLERS.map(
        ([name, kind, seat]) => `<li><span class="c--drawer-x__person">${name}</span><span>${kind}</span><b>${seat}</b></li>`,
    ).join('');
    const sections = SECTIONS.map(
        (s) => `<section class="c--drawer-x__block"><h4 class="c--drawer-x__h">${s.title}</h4><dl class="c--drawer-x__facts">${rows(s.rows)}</dl></section>`,
    ).join('');
    const notes = NOTES.map(([t, p]) => `<h5 class="c--drawer-x__note-title">${t}</h5><p>${p}</p>`).join('');
    return `
        <section class="c--drawer-x__block">
            <h4 class="c--drawer-x__h">Sailing</h4>
            <ol class="c--drawer-x__stops">${stops}</ol>
        </section>
        <section class="c--drawer-x__block">
            <h4 class="c--drawer-x__h">Travellers</h4>
            <ul class="c--drawer-x__people">${people}</ul>
        </section>
        ${sections}
        <section class="c--drawer-x__block c--drawer-x__notes">
            <h4 class="c--drawer-x__h">Good to know</h4>
            ${notes}
        </section>
        <p class="c--drawer-x__fine">Nordlys Line is a made-up ferry company for this demo. Booking ${BOOKING.ref}.</p>`;
}

function markup(ids) {
    const b = BOOKING;
    return `
        <div class="c--drawer-x__page">
            <svg class="c--drawer-x__fjord" viewBox="0 0 800 220" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                <path class="c--drawer-x__aurora" d="M-20 70C120 20 260 110 420 54S690 10 820 60" />
                <path class="c--drawer-x__aurora c--drawer-x__aurora--2" d="M-20 96C150 50 300 130 470 80S720 40 820 92" />
                <path class="c--drawer-x__ridge" d="M0 220V150l70-48 46 30 64-62 58 44 40-24 72 66 50-34 66 40 60-58 74 54 52-22 72 46 76-32v108z" />
                <path class="c--drawer-x__ridge c--drawer-x__ridge--near" d="M0 220v-36l90-30 80 34 110-46 90 40 120-30 90 28 120-36 100 34v46z" />
            </svg>
            <p class="c--drawer-x__brand"><span class="c--drawer-x__brand-mark" aria-hidden="true">N</span>Nordlys Line</p>
            <div class="c--drawer-x__ticket">
                <p class="c--drawer-x__ticket-kicker">Booking confirmed · ${b.ref}</p>
                <p class="c--drawer-x__route">
                    <span><b>${b.depart}</b>${b.from}</span>
                    <span class="c--drawer-x__route-line" aria-hidden="true">${ICON_SHIP}</span>
                    <span><b>${b.arrive}</b>${b.to}</span>
                </p>
                <p class="c--drawer-x__ticket-meta">${b.date} · 3 travellers · 1 car · ${b.vessel}</p>
                <button type="button" class="c--drawer-x__open" aria-haspopup="dialog" data-open>Trip details</button>
            </div>
        </div>
        <dialog class="c--drawer-x__dialog" aria-labelledby="${ids.title}" aria-describedby="${ids.desc}" data-dialog>
            <div class="c--drawer-x__panel">
                <header class="c--drawer-x__head">
                    <div>
                        <p class="c--drawer-x__head-kicker">${b.ref} · ${b.date}</p>
                        <h3 class="c--drawer-x__title" id="${ids.title}">${b.from} to ${b.to}</h3>
                        <p class="c--drawer-x__head-meta" id="${ids.desc}">${b.depart} to ${b.arrive} on ${b.vessel}</p>
                    </div>
                    <button type="button" class="c--drawer-x__close" data-close aria-label="Close trip details">${ICON_CLOSE}</button>
                </header>
                <div class="c--scrollbar-a c--drawer-x__scroller" data-scroller>
                    <div class="c--scrollbar-a__content c--drawer-x__content" tabindex="0" role="region" aria-label="Trip details" data-content>
                        ${drawerBody()}
                    </div>
                </div>
                <footer class="c--drawer-x__foot">
                    <p class="c--drawer-x__total"><span>Paid</span> ${b.total}</p>
                    <button type="button" class="c--drawer-x__done" data-close>Done</button>
                </footer>
            </div>
        </dialog>`;
}

defineExample({
    id: 'drawer',
    kicker: 'Two instances · dialog',
    title: 'Drawer with its own scrollbar',
    description:
        "A side drawer with long trip details and its own pill bar that fades when idle. The page keeps its instance too: a wheel inside the drawer scrolls only the drawer, with the Smooth scroll switch of the Page scrollbar example on or off. It is a modal dialog: Escape, the close button and the backdrop close it, and focus goes back to the button that opened it.",
    options: ["style: 'pill'", 'autoHide: true', 'two instances', '<dialog> showModal()'],
    code: CODE,
    mount(root) {
        root.classList.add('c--drawer-x');
        root.innerHTML = markup({ title: 'drawer-x-title', desc: 'drawer-x-desc' });
        const opener = root.querySelector('[data-open]');
        const dialog = root.querySelector('[data-dialog]');
        const content = root.querySelector('[data-content]');
        const closers = [...root.querySelectorAll('[data-close]')];

        const scrollbar = new Scrollbar({ element: root.querySelector('[data-scroller]'), style: 'pill', autoHide: true });

        // showModal() makes the rest of the page inert and handles Escape; the attribute fallback is only for old engines.
        const open = () => {
            if (dialog.open) return;
            if (typeof dialog.showModal === 'function') dialog.showModal();
            else dialog.setAttribute('open', '');
            content.focus({ preventScroll: true });
        };
        const close = () => {
            if (!dialog.open && !dialog.hasAttribute('open')) return;
            if (typeof dialog.close === 'function') dialog.close();
            else {
                dialog.removeAttribute('open');
                dialog.dispatchEvent(new Event('close'));
            }
        };
        // Every way out (button, backdrop, Escape) ends in the close event: focus goes back to the opener.
        const onClose = () => opener.focus();

        // Backdrop: the dialog itself is the target only outside the panel. Require the press to start there too,
        // so a text selection or thumb drag that ends outside the panel does not close it.
        let pressedBackdrop = false;
        const onPointerDown = (e) => { pressedBackdrop = e.target === dialog; };
        const onBackdropClick = (e) => {
            if (e.target === dialog && pressedBackdrop) close();
            pressedBackdrop = false;
        };

        opener.addEventListener('click', open);
        closers.forEach((b) => b.addEventListener('click', close));
        dialog.addEventListener('close', onClose);
        dialog.addEventListener('pointerdown', onPointerDown);
        dialog.addEventListener('click', onBackdropClick);

        let done = false;
        return () => {
            if (done) return;
            done = true;
            opener.removeEventListener('click', open);
            closers.forEach((b) => b.removeEventListener('click', close));
            dialog.removeEventListener('close', onClose);
            dialog.removeEventListener('pointerdown', onPointerDown);
            dialog.removeEventListener('click', onBackdropClick);
            close();
            scrollbar.destroy();
            root.classList.remove('c--drawer-x');
            root.textContent = '';
        };
    },
});
