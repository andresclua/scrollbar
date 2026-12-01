import { describe, it, expect } from 'vitest';
import * as sass from 'sass';

const css = sass.compile('src/scss/style.scss').css;
describe('style.scss track color contract', () => {
    it('rail background reads --scrollbar-track before --scrollbar-track-rail', () => {
        const m = css.match(/\[data-scrollbar-style=['"]?rail['"]?\][^{]*\{[^}]*background:\s*([^;]+);/);
        expect(m).not.toBeNull();
        const bg = m[1];
        expect(bg.indexOf('--scrollbar-track,')).toBeGreaterThanOrEqual(0);
        expect(bg.indexOf('--scrollbar-track,')).toBeLessThan(bg.indexOf('--scrollbar-track-rail'));
    });
    it('default tracks use --scrollbar-track with a transparent fallback', () => {
        expect(css).toMatch(/__track--y,[^{]*__track--x\s*\{[^}]*background:\s*var\(--scrollbar-track,\s*transparent\)/);
    });
    it('does not define a :root default that would shadow the rail fallback', () => {
        const root = css.match(/:root\s*\{([^}]*)\}/)[1];
        expect(root).not.toMatch(/--scrollbar-track\s*:/);
    });
    it('css mode keeps a transparent fallback', () => {
        expect(css).toMatch(/scrollbar-color:\s*var\(--scrollbar-thumb\)\s+var\(--scrollbar-track,\s*transparent\)/);
    });
});
