import { describe, it, expect, afterEach } from 'vitest';
import * as sass from 'sass';
import { readFileSync } from 'node:fs';
import { ruleSet } from '../helpers-css.js';
import { buildBlocks, parseBlocks } from '../../src/js/site/styling/build-blocks.js';
import { assemble } from '../../src/js/site/styling/assemble.js';
import { mountStylingPanel } from '../../src/js/site/styling/panel.js';

const data = buildBlocks();
const IDS = ['base', 'secondary', 'tertiary', 'autohide', 'reduced-motion', 'css-mode'];
const NAMES = ['light', 'dark', 'neon', 'paper', 'glass'];
const SELECTIONS = [[], ['secondary'], ['tertiary', 'autohide'], ['css-mode', 'reduced-motion', 'secondary'], IDS];
const THEME_CHOICES = [null, ...NAMES];
// The 3.0.0 stylesheet fixture (pinned to the 2.0.0 and 1.0.0 ones through the rename maps in style-equivalence.test.js).
const fixture = readFileSync('tests/fixtures/style-3.0.0.css', 'utf8');
const compileScss = (text) => sass.compileString(text, { loadPaths: [] }).css;
const partialCss = (selected, theme) => {
    const ids = IDS.filter((id) => id === 'base' || selected.includes(id));
    const w = theme ? ` with ($scrollbar-theme: ${theme})` : '';
    return sass.compileString(`@use 'index' as sb${w}; ${ids.map((i) => `@include sb.${i};`).join(' ')}`, { loadPaths: ['scss'] }).css;
};

describe('buildBlocks', () => {
    it('returns the blocks in catalogue order with base required', () => {
        expect(data.blocks.map((b) => b.id)).toEqual(IDS);
        expect(data.blocks.map((b) => b.required)).toEqual([true, false, false, false, false, false]);
        for (const b of data.blocks) {
            expect(b.lines.source).toBeGreaterThan(0);
            expect(b.lines.css).toBeGreaterThan(0);
            expect(b.call).toBe(`@include sb.${b.id};`);
            expect(b.lines.source).toBe(b.source.split('\n').filter((l) => l.trim()).length);
        }
    });
    it('keeps the nested body, standalone', () => {
        const base = data.blocks[0];
        expect(base.source).toContain('.scrollbar {');
        expect(base.source).toContain('&__wrapper {');
        expect(base.source).toContain('&--y {');
        expect(base.source).toContain('&__item {');
        expect(base.source).not.toMatch(/c--scrollbar-a|data-scrollbar-(axis|page|style)|base-class|\$b\b/);
        expect(base.source).not.toContain('@mixin');
        expect(base.source).not.toContain('config.$');
    });
    it('returns the five themes with their values and variable block', () => {
        expect(data.themes.map((t) => t.name)).toEqual(NAMES);
        for (const t of data.themes) {
            expect(t.style).toBeTruthy();
            expect(t.values.thumb).toBeTruthy();
            expect(t.vars).toContain(`[data-scrollbar-theme=${t.name}]`);
        }
    });
});

describe('assemble', () => {
    it('includes base only for an empty selection', () => {
        const { text } = assemble({ selected: [], theme: null, format: 'scss-partial', data });
        expect(text).toContain('@include sb.base;');
        expect(text).not.toContain('sb.secondary');
    });
    it('the minimum (base only) compiles to the base rules of the 3.0.0 fixture, in every format', () => {
        const base = ruleSet(assemble({ selected: [], theme: null, format: 'css-vars', data }).text);
        for (const r of base) expect(r).toMatch(/^\|(:root|\.scrollbar(__wrapper--(y|x|page)|__item|--is-active ))/);
        expect(ruleSet(compileScss(assemble({ selected: [], theme: null, format: 'scss-nested', data }).text))).toEqual(ruleSet(partialCss([], null)));
        expect(assemble({ selected: [], theme: null, format: 'scss-nested', data }).text).toMatch(/^\$scrollbar-width: 8px;$/m);
    });
    it('is deterministic, ordered, and counts non-empty lines', () => {
        for (const format of ['scss-partial', 'scss-nested', 'css-vars'])
            for (const sel of SELECTIONS)
                for (const theme of THEME_CHOICES) {
                    const a = assemble({ selected: sel, theme, format, data });
                    const b = assemble({ selected: [...sel].reverse(), theme, format, data });
                    expect(b.text).toBe(a.text);
                    expect(a.lines).toBe(a.text.split('\n').filter((l) => l.trim()).length);
                }
    });
    it('scss-partial carries the theme in @use', () => {
        const none = assemble({ selected: ['secondary'], theme: null, format: 'scss-partial', data }).text;
        const neon = assemble({ selected: ['secondary'], theme: 'neon', format: 'scss-partial', data }).text;
        expect(none).toContain("@use '@andresclua/scrollbar/scss' as sb;");
        expect(neon).toContain("@use '@andresclua/scrollbar/scss' as sb with ($scrollbar-theme: neon);");
        expect(none).toContain('@include sb.secondary;');
    });
    it('scss-nested compiles standalone to the same rules as the partial', () => {
        for (const sel of SELECTIONS)
            for (const theme of THEME_CHOICES) {
                const { text } = assemble({ selected: sel, theme, format: 'scss-nested', data });
                expect(text).not.toMatch(/@use|@include|@import/);
                expect(ruleSet(compileScss(text))).toEqual(ruleSet(partialCss(sel, theme)));
            }
    });
    it('css-vars equals the matching rules of the style-3.0.0.css fixture', () => {
        const rules = new Set(ruleSet(fixture));
        for (const sel of SELECTIONS) {
            const { text } = assemble({ selected: sel, theme: null, format: 'css-vars', data });
            const got = ruleSet(text);
            expect(got.length).toBeGreaterThan(0);
            for (const r of got) expect(rules.has(r), r).toBe(true);
        }
        const all = ruleSet(assemble({ selected: IDS, theme: null, format: 'css-vars', data }).text);
        expect(all).toEqual(ruleSet(fixture));
    });
    it('css-vars appends the selected theme variable block only', () => {
        const themed = assemble({ selected: [], theme: 'glass', format: 'css-vars', data }).text;
        expect(themed).toContain('[data-scrollbar-theme=glass]');
        expect(themed).not.toContain('[data-scrollbar-theme=neon]');
        const css = sass.compileString("@use 'index' as sb; @include sb.themes-vars;", { loadPaths: ['scss'] }).css;
        const rule = ruleSet(css).filter((r) => r.includes('=glass'));
        expect(rule).toHaveLength(1);
        for (const r of rule) expect(ruleSet(themed)).toContain(r);
    });
    it('css-vars is self-sufficient: valid CSS, every variable defined, track left to its fallbacks', () => {
        for (const sel of SELECTIONS)
            for (const theme of THEME_CHOICES) {
                const { text } = assemble({ selected: sel, theme, format: 'css-vars', data });
                const css = text.replace(/\/\*[\s\S]*?\*\//g, '');
                expect(css.split('{').length).toBe(css.split('}').length);
                expect(() => sass.compileString(css)).not.toThrow(); // plain CSS parses
                const root = css.match(/(^|\n):root \{([^}]*)\}/)[2];
                for (const k of ['width', 'radius', 'thumb', 'thumb-hover']) expect(root).toContain(`--scrollbar-${k}:`);
                expect(root).not.toMatch(/--scrollbar-track(-rail)?:/);
                const defined = new Set([...css.matchAll(/(--scrollbar-[\w-]+):/g)].map((m) => m[1]));
                for (const m of css.matchAll(/var\((--scrollbar-[\w-]+)(,?)/g)) {
                    if (m[1] === '--scrollbar-track' || m[1] === '--scrollbar-track-rail') expect(m[2]).toBe(',');
                    else expect(defined.has(m[1]), m[1]).toBe(true);
                }
                if (theme) {
                    const t = data.themes.find((x) => x.name === theme);
                    expect(css).toContain(`--scrollbar-width: ${t.values.width}`);
                    expect(css).toContain(`--scrollbar-radius: ${t.values.radius}`);
                }
            }
    });
    it('css-vars hint is generated from the output', () => {
        const { text } = assemble({ selected: ['tertiary'], theme: null, format: 'css-vars', data });
        expect(text).toContain('width: null');
        expect(text).toMatch(/--scrollbar-track-rail/);
    });
});

describe('css-vars theme hint', () => {
    const hint = (name) => `Set data-scrollbar-theme="${name}" on <html> (page mode) or on the container or an ancestor to apply the theme.`;
    it('is in the header comments of the css-vars output for every theme', () => {
        for (const theme of NAMES) {
            for (const sel of SELECTIONS) {
                const { text } = assemble({ selected: sel, theme, format: 'css-vars', data });
                expect(text, theme).toContain(hint(theme));
                const header = text.slice(0, text.indexOf(':root'));
                expect(header, `${theme} hint sits in the header comments`).toContain(hint(theme));
            }
        }
    });
    it('is absent without a theme and in the other two formats', () => {
        for (const sel of SELECTIONS) {
            expect(assemble({ selected: sel, theme: null, format: 'css-vars', data }).text).not.toContain('Set data-scrollbar-theme=');
            for (const format of ['scss-partial', 'scss-nested']) {
                for (const theme of THEME_CHOICES) expect(assemble({ selected: sel, theme, format, data }).text).not.toContain('Set data-scrollbar-theme=');
            }
        }
    });
    it('is repeated in the theme note under the select, only for the css-vars format', () => {
        const root = document.createElement('div');
        document.body.append(root);
        const teardown = mountStylingPanel(root, data);
        const sel = root.querySelector('select');
        sel.value = 'neon';
        sel.dispatchEvent(new Event('change', { bubbles: true }));
        const note = () => root.querySelector('[data-theme-note]').textContent;
        expect(note()).not.toContain('data-scrollbar-theme');
        const radio = root.querySelector('input[type=radio][value=css-vars]');
        radio.checked = true;
        radio.dispatchEvent(new Event('change', { bubbles: true }));
        expect(note()).toContain('data-scrollbar-theme="neon"');
        expect(note()).toContain('recommends the tertiary look');
        teardown();
        root.remove();
    });
});

describe('parseBlocks validation', () => {
    const blk = (id, extra = '', mixin = id) => `// @block ${id} "L ${id}"${extra}\n@mixin ${mixin} {\n    a { b: c; }\n}\n// @end\n`;
    it('accepts a well-formed file', () => {
        expect(parseBlocks(blk('base', ' required') + blk('secondary')).map((b) => b.id)).toEqual(['base', 'secondary']);
    });
    it('throws on a typo in a marker', () => {
        expect(() => parseBlocks(blk('base', ' required') + '// @block secondary Secondary\n@mixin secondary {\n}\n// @end\n')).toThrow(/marker/i);
    });
    it('throws on a missing @end', () => {
        expect(() => parseBlocks(blk('base', ' required').replace('// @end\n', '') + blk('secondary'))).toThrow(/@end|marker/i);
    });
    it('throws unless exactly one block is required', () => {
        expect(() => parseBlocks(blk('base') + blk('secondary'))).toThrow(/required/);
        expect(() => parseBlocks(blk('base', ' required') + blk('secondary', ' required'))).toThrow(/required/);
    });
    it('throws when the mixin name differs from the id', () => {
        expect(() => parseBlocks(blk('base', ' required') + blk('secondary', '', 'thicker'))).toThrow(/mixin/);
    });
    it('throws on a missing closing brace', () => {
        expect(() => parseBlocks('// @block base "B" required\n@mixin base {\n    a { b: c; }\n// @end\n')).toThrow(/brace|\}/);
    });
});

describe('every block call', () => {
    it('compiles through the partial', () => {
        for (const b of data.blocks) {
            const css = sass.compileString(`@use 'index' as sb; ${b.call}`, { loadPaths: ['scss'] }).css;
            expect(css.trim()).toBeTruthy();
        }
    });
});

describe('mountStylingPanel', () => {
    let root;
    afterEach(() => root?.remove());
    const setup = () => {
        root = document.createElement('div');
        document.body.append(root);
        return mountStylingPanel(root, data);
    };
    it('renders a checkbox per block with base locked', () => {
        setup();
        const boxes = [...root.querySelectorAll('input[type=checkbox]')];
        expect(boxes.map((b) => b.value)).toEqual(IDS);
        expect(boxes[0].checked && boxes[0].disabled).toBe(true);
        expect(root.textContent).toContain('minimum');
        expect(root.querySelectorAll('select option')).toHaveLength(6);
        expect(root.querySelectorAll('fieldset legend').length).toBeGreaterThanOrEqual(2);
        expect(root.querySelectorAll('input[type=radio]')).toHaveLength(3);
    });
    it('updates the output, total and live region when toggled', () => {
        setup();
        const code = () => root.querySelector('.c--code-a__code').textContent;
        const secondary = root.querySelector('input[value=secondary]');
        expect(secondary.checked).toBe(false);
        expect(code()).not.toContain('sb.secondary');
        secondary.checked = true;
        secondary.dispatchEvent(new Event('change', { bubbles: true }));
        expect(code()).toContain('sb.secondary');
        secondary.checked = false;
        secondary.dispatchEvent(new Event('change', { bubbles: true }));
        expect(code()).not.toContain('sb.secondary');
        const radio = root.querySelector('input[type=radio][value=scss-nested]');
        radio.checked = true;
        radio.dispatchEvent(new Event('change', { bubbles: true }));
        expect(code()).toContain('$scrollbar-width');
        expect(code()).not.toMatch(/\$(width|base-class):/);
        const sel = root.querySelector('select');
        sel.value = 'neon';
        sel.dispatchEvent(new Event('change', { bubbles: true }));
        expect(code()).toContain('#2ef2ff');
        const n = assemble({ selected: [], theme: 'neon', format: 'scss-nested', data }).lines;
        expect(root.querySelector('[data-total]').textContent).toContain(String(n));
        expect(root.querySelector('[role=status][data-live]').textContent).toContain(String(n));
        expect(root.textContent).toContain("update({ style: 'tertiary' })");
    });
    it('starts at the minimum and offers select all / minimum only', () => {
        setup();
        const checked = () => [...root.querySelectorAll('input[name=block]:checked')].map((i) => i.value);
        expect(checked()).toEqual(['base']);
        expect(root.querySelector('input[type=radio]:checked').value).toBe('scss-partial');
        expect(root.querySelector('select').value).toBe('');
        root.querySelector('[data-select-all]').click();
        expect(checked()).toEqual(IDS);
        expect(root.querySelector('[data-live]').textContent).toContain('lines');
        root.querySelector('[data-select-min]').click();
        expect(checked()).toEqual(['base']);
    });
    it('describes controls with visible text', () => {
        setup();
        for (const r of root.querySelectorAll('input[type=radio]')) {
            const d = document.getElementById(r.getAttribute('aria-describedby'));
            expect(d.textContent.trim().length).toBeGreaterThan(5);
        }
        expect(root.querySelector('select').getAttribute('aria-describedby')).toBeTruthy();
        const base = root.querySelector('input[value=base]');
        expect(document.getElementById(base.getAttribute('aria-describedby')).textContent).toMatch(/always included/i);
        expect(root.querySelector('[title]')).toBeNull();
    });
    it('teardown is idempotent and removes the panel', () => {
        const off = setup();
        off();
        off();
        expect(root.querySelector('input')).toBeNull();
    });
});
