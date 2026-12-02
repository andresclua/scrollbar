import { describe, it, expect } from 'vitest';
import * as sass from 'sass';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ruleSet, ruleList, renameFromV1 } from './helpers-css.js';

// src/scss/style.scss (built on the scss/ partial) is pinned two ways:
//  1. tests/fixtures/style-2.0.0.css: the 2.0.0 compile, set AND cascade order (regenerate only on purpose).
//  2. tests/fixtures/style-1.0.0.css with the 1.x -> 2.0 rename mapping applied (renameFromV1): the 2.0 compile must be
//     the 1.0.0 stylesheet with the names changed and nothing else, including the :root block.
const ROOT = resolve(__dirname, '..');
const read = (f) => readFileSync(resolve(ROOT, 'tests/fixtures', f), 'utf8');
const compiled = () => sass.compile(resolve(ROOT, 'src/scss/style.scss')).css;

describe('style.scss pinned to the 2.0.0 fixture', () => {
    it('has the same rule set', () => {
        expect(ruleSet(compiled())).toEqual(ruleSet(read('style-2.0.0.css')));
    });
    it('keeps the exact rule order', () => {
        expect(ruleList(compiled())).toEqual(ruleList(read('style-2.0.0.css')));
    });
});

describe('rename equivalence: 2.0 compile == 1.0.0 fixture with the names mapped', () => {
    // Unavoidable structural differences between the renamed 1.0.0 stylesheet and the 2.0 compile. There are none:
    // the partial keeps every selector list, declaration block and rule position of 1.0.0, so the comparison below is
    // exact (set, order and every declaration). Any entry added here must say what differs and why; the test then
    // removes that rule from BOTH sides by selector head, so an unlisted change still fails.
    const STRUCTURAL_DIFFERENCES = [];
    const without = (list) => list.filter((r) => !STRUCTURAL_DIFFERENCES.includes(r.split('|')[1]));
    const renamed = () => ruleList(renameFromV1(read('style-1.0.0.css')));

    it('the mapping covers every 1.x name (no stale name survives in the renamed fixture)', () => {
        expect(renameFromV1(read('style-1.0.0.css'))).not.toMatch(/__track|__thumb|is-dragging/);
        expect(renameFromV1(read('style-1.0.0.css'))).toMatch(/__overlay\[data-scrollbar-axis=y\]/);
    });
    it('has the same rule set', () => {
        expect(without(ruleSet(compiled()))).toEqual(without(renamed().sort()));
    });
    it('keeps the exact rule order', () => {
        expect(without(ruleList(compiled()))).toEqual(without(renamed()));
    });
    it('fails when a declaration changes (the comparison is declaration-sensitive)', () => {
        const mutated = renameFromV1(read('style-1.0.0.css')).replace('cursor: grabbing', 'cursor: grab');
        expect(ruleList(mutated)).not.toEqual(ruleList(compiled()));
        const dropped = renameFromV1(read('style-1.0.0.css')).replace('z-index: 2147483000;', '');
        expect(ruleSet(dropped)).not.toEqual(ruleSet(compiled()));
    });
});
