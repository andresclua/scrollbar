import { describe, it, expect } from 'vitest';
import { buildCode } from '../../src/js/site/examples/support/playground-code.js';
import defaults from '../../src/js/core/defaults.js';

const HEAD = "import Scrollbar from '@andresclua/scrollbar';\nimport '@andresclua/scrollbar/style.css';\n\n";
const TAIL = '\n\n// Later changes go through scrollbar.update({ ... }) on this same instance.';
const ctor = (lines) => `${HEAD}const scrollbar = new Scrollbar({\n${lines.map((l) => `  ${l},`).join('\n')}\n});${TAIL}`;

describe('buildCode', () => {
    it('prints only the element when every option is a default', () => {
        expect(buildCode({ element: '.preview' })).toBe(ctor(["element: '.preview'"]));
        expect(buildCode({ ...defaults, element: '.preview' })).toBe(ctor(["element: '.preview'"]));
    });

    it("falls back to '.preview' when no element string is given", () => {
        expect(buildCode()).toBe(ctor(["element: '.preview'"]));
        expect(buildCode({ element: document.createElement('div') })).toBe(ctor(["element: '.preview'"]));
    });

    it('prints changed options in the order of defaults.js, whatever order they come in', () => {
        const code = buildCode({ width: 12, style: 'tertiary', axis: 'both', element: '.preview' });
        expect(code).toBe(ctor(["element: '.preview'", "axis: 'both'", "style: 'tertiary'", 'width: 12']));
    });

    it('quotes strings and escapes quotes and backslashes', () => {
        expect(buildCode({ thumbColor: "rgb(1 2 3 / 0.5)", trackColor: "it's\\" })).toBe(
            ctor(["element: '.preview'", "thumbColor: 'rgb(1 2 3 / 0.5)'", "trackColor: 'it\\'s\\\\'"]),
        );
    });

    it('shows null when it differs from the default, and omits it when it is the default', () => {
        expect(buildCode({ thumbColor: null, trackColor: null })).toBe(ctor(["element: '.preview'"]));
        expect(buildCode({ width: null })).toBe(ctor(["element: '.preview'", 'width: null']));
    });

    it('prints booleans and numbers as literals', () => {
        expect(buildCode({ autoHide: true, autoHideDelay: 1500, disableTouch: false })).toBe(
            ctor(["element: '.preview'", 'autoHide: true', 'autoHideDelay: 1500', 'disableTouch: false']),
        );
    });

    it('omits autoHideDelay unless autoHide is on, and lerp unless the mode is simulated', () => {
        expect(buildCode({ autoHideDelay: 1500 })).toBe(ctor(["element: '.preview'"]));
        expect(buildCode({ lerp: 0.25 })).toBe(ctor(["element: '.preview'"]));
        expect(buildCode({ mode: 'css', lerp: 0.25 })).toBe(ctor(["element: '.preview'", "mode: 'css'"]));
        expect(buildCode({ mode: 'simulated', lerp: 0.25 })).toBe(ctor(["element: '.preview'", "mode: 'simulated'", 'lerp: 0.25']));
        expect(buildCode({ mode: 'simulated', lerp: 0.1 })).toBe(ctor(["element: '.preview'", "mode: 'simulated'"]));
    });

    it('skips undefined values and callbacks, and appends unknown keys alphabetically', () => {
        expect(buildCode({ style: undefined, onScroll: () => {}, zeta: 1, alpha: 'a' })).toBe(
            ctor(["element: '.preview'", "alpha: 'a'", 'zeta: 1']),
        );
    });
});
