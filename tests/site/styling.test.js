import { describe, it, expect, afterEach } from 'vitest';
import * as sass from 'sass';
import { readFileSync } from 'node:fs';
import { ruleSet } from '../helpers-css.js';
import { buildBlocks } from '../../src/js/site/styling/build-blocks.js';
import { assemble } from '../../src/js/site/styling/assemble.js';
import { mountStylingPanel } from '../../src/js/site/styling/panel.js';

const data = buildBlocks();
const IDS = ['base', 'thin', 'rail', 'autohide', 'reduced-motion', 'css-mode'];
const NAMES = ['light', 'dark', 'neon', 'paper', 'glass'];
const SELECTIONS = [[], ['thin'], ['rail', 'autohide'], ['css-mode', 'reduced-motion', 'thin'], IDS];
const THEME_CHOICES = [null, ...NAMES];
const fixture = readFileSync('tests/fixtures/style-1.0.0.css', 'utf8');
const compileScss = (text) => sass.compileString(text, { loadPaths: [] }).css;
const partialCss = (selected, theme) => {
    const ids = IDS.filter((id) => id === 'base' || selected.includes(id));
    const w = theme ? ` with ($theme: ${theme})` : '';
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
        expect(base.source).toContain('&__track--y,');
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
        expect(text).not.toContain('sb.thin');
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
        const none = assemble({ selected: ['thin'], theme: null, format: 'scss-partial', data }).text;
        const neon = assemble({ selected: ['thin'], theme: 'neon', format: 'scss-partial', data }).text;
        expect(none).toContain("@use '@andresclua/scrollbar/scss' as sb;");
        expect(neon).toContain("@use '@andresclua/scrollbar/scss' as sb with ($theme: neon);");
    });
    it('scss-nested compiles standalone to the same rules as the partial', () => {
        for (const sel of SELECTIONS)
            for (const theme of THEME_CHOICES) {
                const { text } = assemble({ selected: sel, theme, format: 'scss-nested', data });
                expect(text).not.toMatch(/@use|@include|@import/);
                expect(ruleSet(compileScss(text))).toEqual(ruleSet(partialCss(sel, theme)));
            }
    });
    it('css-vars equals the matching rules of style-1.0.0.css', () => {
        const rules = new Set(ruleSet(fixture));
        for (const sel of SELECTIONS) {
            const { text } = assemble({ selected: sel, theme: null, format: 'css-vars', data });
            const got = ruleSet(text);
            expect(got.length).toBeGreaterThan(0);
            for (const r of got) expect(rules.has(r), r).toBe(true);
        }
        const all = ruleSet(assemble({ selected: IDS, theme: null, format: 'css-vars', data }).text);
        expect(all).toEqual(ruleSet(fixture).filter((r) => !r.startsWith('|:root|')));
    });
    it('css-vars appends the selected theme variable block only', () => {
        const themed = assemble({ selected: [], theme: 'glass', format: 'css-vars', data }).text;
        expect(themed).toContain('[data-scrollbar-theme=glass]');
        expect(themed).not.toContain('[data-scrollbar-theme=neon]');
        const css = sass.compileString("@use 'index' as sb; @include sb.themes-vars;", { loadPaths: ['scss'] }).css;
        const rule = ruleSet(css).filter((r) => r.includes('=glass'));
        expect(rule).toHaveLength(1);
        expect(ruleSet(themed).filter((r) => r.includes('=glass'))).toEqual(rule);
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
        const thin = root.querySelector('input[value=thin]');
        expect(code()).toContain('sb.thin');
        thin.checked = false;
        thin.dispatchEvent(new Event('change', { bubbles: true }));
        expect(code()).not.toContain('sb.thin');
        const radio = root.querySelector('input[type=radio][value=scss-nested]');
        radio.checked = true;
        radio.dispatchEvent(new Event('change', { bubbles: true }));
        expect(code()).toContain('$width');
        const sel = root.querySelector('select');
        sel.value = 'neon';
        sel.dispatchEvent(new Event('change', { bubbles: true }));
        expect(code()).toContain('#2ef2ff');
        const n = assemble({ selected: IDS.filter((i) => i !== 'thin'), theme: 'neon', format: 'scss-nested', data }).lines;
        expect(root.querySelector('[data-total]').textContent).toContain(String(n));
        expect(root.querySelector('[role=status][data-live]').textContent).toContain(String(n));
        expect(root.textContent).toContain("update({ style: 'rail' })");
    });
    it('teardown is idempotent and removes the panel', () => {
        const off = setup();
        off();
        off();
        expect(root.querySelector('input')).toBeNull();
    });
});
