import Scrollbar from '../../core/Scrollbar.js';
import { defineExample } from './registry.js';
import { COLUMNS, ledgerRows, formatCell } from './support/ledger.js';

const CODE = `import Scrollbar from '@andresclua/scrollbar';
import '@andresclua/scrollbar/style.css';

// <div class="ledger c--scrollbar-a">
//   <div class="c--scrollbar-a__content" tabindex="0" role="region" aria-labelledby="ledger-title">
//     <table>
//       <thead><tr><th scope="col">Container</th><th scope="col">Vessel</th>…</tr></thead>
//       <tbody><tr><th scope="row">CALU 482193 7</th><td>Nordic Wren</td>…</tr></tbody>
//     </table>
//   </div>
// </div>
new Scrollbar({ element: '.ledger', axis: 'both', style: 'rail' });

/* ledger.css: sticky works because __content is the scrolling box. */
.ledger thead th { position: sticky; top: 0; z-index: 2; }
.ledger tbody th { position: sticky; left: 0; z-index: 1; }
.ledger thead th:first-child { left: 0; z-index: 3; } /* the corner cell stays on top */
.ledger td { font-variant-numeric: tabular-nums; }

/* Start each track just past the sticky header (44px) and column (168px). */
.ledger > .c--scrollbar-a__overlay[data-scrollbar-axis='y'] { top: 48px; right: 3px; }
.ledger > .c--scrollbar-a__overlay[data-scrollbar-axis='x'] { left: 172px; bottom: 3px; }`;

const STATUS_TONE = { Cleared: 'ok', 'In transit': 'move', Inspection: 'check', Held: 'stop' };

function markup(rows, ids) {
    const head = COLUMNS.map((c) => `<th scope="col"${c.numeric ? ' class="c--table-x__num"' : ''}>${c.label}</th>`).join('');
    const body = rows.map((r) => {
        const cells = COLUMNS.slice(1).map((c) => {
            const v = formatCell(c.key, r[c.key]);
            if (c.key === 'status') return `<td><span class="c--table-x__status" data-tone="${STATUS_TONE[v]}">${v}</span></td>`;
            return `<td${c.numeric ? ' class="c--table-x__num"' : ''}>${v}</td>`;
        }).join('');
        return `<tr><th scope="row">${r.container}</th>${cells}</tr>`;
    }).join('');
    const teu = rows.reduce((s, r) => s + r.teu, 0);
    const held = rows.filter((r) => r.status === 'Held' || r.status === 'Inspection').length;
    const tonnes = rows.reduce((s, r) => s + r.weight, 0);
    return `
        <div class="c--table-x__sheet">
            <header class="c--table-x__head">
                <div class="c--table-x__title-block">
                    <p class="c--table-x__authority">Port of Calder · Terminal K–M</p>
                    <h3 class="c--table-x__title" id="${ids.title}">Container ledger, week 48</h3>
                </div>
                <dl class="c--table-x__stats">
                    <div><dt>Boxes</dt><dd>${rows.length}</dd></div>
                    <div><dt>TEU</dt><dd>${teu}</dd></div>
                    <div><dt>Gross t</dt><dd>${new Intl.NumberFormat('en-US').format(Math.round(tonnes))}</dd></div>
                    <div><dt title="Held or under inspection">Flagged</dt><dd>${held}</dd></div>
                </dl>
            </header>
            <div class="c--scrollbar-a c--table-x__scroller">
                <div class="c--scrollbar-a__content c--table-x__content" tabindex="0" role="region" aria-labelledby="${ids.title}" aria-describedby="${ids.hint}">
                    <div class="c--table-x__pad">
                        <table class="c--table-x__table">
                            <caption class="u--visually-hidden">Container ledger, week 48: ${rows.length} containers by vessel, route, cargo, value and customs status.</caption>
                            <thead><tr>${head}</tr></thead>
                            <tbody>${body}</tbody>
                        </table>
                    </div>
                </div>
            </div>
            <p class="c--table-x__hint" id="${ids.hint}">Scrolls both ways. Focus the table and use the arrow keys, or <kbd>Shift</kbd> + wheel to go sideways.</p>
        </div>`;
}

defineExample({
    id: 'table',
    kicker: 'Two axes · sticky cells',
    title: 'Table with sticky header',
    description:
        'Sixty containers across twelve columns. The header row and the container column are position: sticky inside the scrolling __content, so they hold while the body moves under them. Two rail tracks, each starting where the sticky edge ends, with a gap where they would meet.',
    options: ["axis: 'both'", "style: 'rail'", 'position: sticky', '<th scope>'],
    code: CODE,
    mount(root) {
        root.classList.add('c--table-x');
        root.innerHTML = markup(ledgerRows(48, 60), { title: 'table-x-title', hint: 'table-x-hint' });
        const scroller = root.querySelector('.c--table-x__scroller');
        const scrollbar = new Scrollbar({ element: scroller, axis: 'both', style: 'rail' });

        let done = false;
        return () => {
            if (done) return;
            done = true;
            scrollbar.destroy();
            root.classList.remove('c--table-x');
            root.textContent = '';
        };
    },
});
