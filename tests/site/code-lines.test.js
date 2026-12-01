import { describe, it, expect } from 'vitest';
import { firstVisibleLine, tokenizeLine } from '../../src/js/site/examples/support/code-lines.js';

describe('firstVisibleLine', () => {
    it('is line 1 at the top', () => {
        expect(firstVisibleLine(0, 22, 80)).toBe(1);
    });

    it('counts whole lines scrolled past, 1-based', () => {
        expect(firstVisibleLine(21.9, 22, 80)).toBe(1);
        expect(firstVisibleLine(22, 22, 80)).toBe(2);
        expect(firstVisibleLine(22 * 41 + 5, 22, 80)).toBe(42);
    });

    it('clamps to 1..total', () => {
        expect(firstVisibleLine(-30, 22, 80)).toBe(1);
        expect(firstVisibleLine(1e6, 22, 80)).toBe(80);
    });

    it('survives bad input', () => {
        expect(firstVisibleLine(Number.NaN, 22, 80)).toBe(1);
        expect(firstVisibleLine(100, 0, 80)).toBe(1);
        expect(firstVisibleLine(100, 22, 0)).toBe(1);
    });
});

describe('tokenizeLine', () => {
    const types = (line) => tokenizeLine(line).map((t) => [t.type, t.text]);

    it('keeps the text intact', () => {
        const line = "const bar = new Scrollbar({ element: '.log', width: 6 }); // go";
        expect(tokenizeLine(line).map((t) => t.text).join('')).toBe(line);
    });

    it('classifies keywords, strings, numbers, calls, properties and comments', () => {
        const t = types("const x = fn('a', 12).y; // note");
        expect(t).toContainEqual(['keyword', 'const']);
        expect(t).toContainEqual(['fn', 'fn']);
        expect(t).toContainEqual(['string', "'a'"]);
        expect(t).toContainEqual(['number', '12']);
        expect(t).toContainEqual(['prop', 'y']);
        expect(t).toContainEqual(['comment', '// note']);
    });

    it('does not highlight inside strings or comments', () => {
        expect(types("'const new'")).toEqual([['string', "'const new'"]]);
        expect(types('// return 1')).toEqual([['comment', '// return 1']]);
    });

    it('returns plain text for an empty line', () => {
        expect(tokenizeLine('')).toEqual([]);
    });
});
