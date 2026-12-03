import { describe, it, expect } from 'vitest';
import * as sass from 'sass';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ruleSet, ruleList, renameFromV1, renameFromV2 } from './helpers-css.js';

// src/scss/style.scss (built on the scss/ partial) is pinned three ways:
//  1. tests/fixtures/style-3.0.0.css: the 3.0.0 compile, set AND cascade order (regenerate only on purpose).
//  2. tests/fixtures/style-2.0.0.css with the 2.0 -> 3.0 rename mapping applied (renameFromV2): the 3.0 compile must be
//     the 2.0.0 stylesheet with the names changed and nothing else, including the :root block.
//  3. tests/fixtures/style-1.0.0.css through both mappings (renameFromV1 then renameFromV2), for history.
const ROOT = resolve(__dirname, '..');
const read = (f) => readFileSync(resolve(ROOT, 'tests/fixtures', f), 'utf8');
const compiled = () => sass.compile(resolve(ROOT, 'src/scss/style.scss')).css;

describe('style.scss pinned to the 3.0.0 fixture', () => {
    it('has the same rule set', () => {
        expect(ruleSet(compiled())).toEqual(ruleSet(read('style-3.0.0.css')));
    });
    it('keeps the exact rule order', () => {
        expect(ruleList(compiled())).toEqual(ruleList(read('style-3.0.0.css')));
    });
});

describe('renameFromV2', () => {
    it('maps every 2.0 token, quoted or not, and flips --is-active before --second takes its name', () => {
        const v2 =
            ".c--scrollbar-a__overlay[data-scrollbar-axis='y'] .c--scrollbar-a__overlay__item," +
            '.c--scrollbar-a__overlay[data-scrollbar-axis="x"],.c--scrollbar-a__overlay[data-scrollbar-axis=y],' +
            '.c--scrollbar-a__overlay[data-scrollbar-page],.c--scrollbar-a__overlay,' +
            '.c--scrollbar-a--is-active,.c--scrollbar-a--second,' +
            "[data-scrollbar-style='thin'],[data-scrollbar-style=\"rail\"],[data-scrollbar-style=thin]>x," +
            '.c--scrollbar-a[data-scrollbar-css] .c--scrollbar-a__content';
        expect(renameFromV2(v2)).toBe(
            '.scrollbar__wrapper--y .scrollbar__item,' +
                '.scrollbar__wrapper--x,.scrollbar__wrapper--y,' +
                '.scrollbar__wrapper--page,.scrollbar__wrapper,' +
                '.scrollbar--is-scrolling,.scrollbar--is-active,' +
                '.scrollbar--secondary,.scrollbar--tertiary,.scrollbar--secondary>x,' +
                '.scrollbar[data-scrollbar-css] .scrollbar__content',
        );
    });
});

describe('rename equivalence: 3.0 compile == 2.0.0 fixture with the names mapped', () => {
    // Unavoidable structural differences between the renamed 2.0.0 stylesheet and the 3.0 compile. There are none:
    // every 2.0 selector maps to exactly one 3.0 selector (an axis/page attribute on __overlay becomes a modifier
    // class on __wrapper, a host [data-scrollbar-style] attribute becomes a host modifier class, so the page-mode
    // form "[data-scrollbar-style=thin] > __overlay" maps to the equally page-safe ".scrollbar--secondary > ..."), and
    // the partial keeps every selector list, declaration block and rule position of 2.0.0. The comparison below is
    // therefore exact (set, order and every declaration). Any entry added here must say what differs and why; the test
    // then removes that rule from BOTH sides by selector head, so an unlisted change still fails.
    const STRUCTURAL_DIFFERENCES = [];
    const without = (list) => list.filter((r) => !STRUCTURAL_DIFFERENCES.includes(r.split('|')[1]));
    const renamed = () => ruleList(renameFromV2(read('style-2.0.0.css')));

    it('the mapping covers every 2.0 name (no stale name survives in the renamed fixture)', () => {
        const out = renameFromV2(read('style-2.0.0.css'));
        expect(out).not.toMatch(/c--scrollbar-a|__overlay|data-scrollbar-(axis|page|style)|--second\b/);
        ['.scrollbar__wrapper--y', '.scrollbar__wrapper--page', '.scrollbar__item', '.scrollbar--is-scrolling', '.scrollbar--is-active',
            '.scrollbar--secondary', '.scrollbar--tertiary'].forEach((t) => expect(out).toContain(t));
    });
    it('has the same rule set', () => {
        expect(without(ruleSet(compiled()))).toEqual(without(renamed().sort()));
    });
    it('keeps the exact rule order', () => {
        expect(without(ruleList(compiled()))).toEqual(without(renamed()));
    });
    it('fails when a declaration changes (the comparison is declaration-sensitive)', () => {
        const mutated = renameFromV2(read('style-2.0.0.css')).replace('cursor: grabbing', 'cursor: grab');
        expect(ruleList(mutated)).not.toEqual(ruleList(compiled()));
        const dropped = renameFromV2(read('style-2.0.0.css')).replace('z-index: 2147483000;', '');
        expect(ruleSet(dropped)).not.toEqual(ruleSet(compiled()));
    });
});

describe('history: 3.0 compile == 1.0.0 fixture through both mappings', () => {
    it('keeps the exact rule order and declarations', () => {
        expect(ruleList(compiled())).toEqual(ruleList(renameFromV2(renameFromV1(read('style-1.0.0.css')))));
    });
});
