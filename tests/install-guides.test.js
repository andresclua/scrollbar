import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import * as sass from 'sass';
import { readFileSync, mkdirSync, symlinkSync, rmSync, rmdirSync, lstatSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseGuide, mountInstallGuide } from '../src/js/site/install-guide.js';
import { buildBlocks } from '../src/js/site/styling/build-blocks.js';
import { assemble } from '../src/js/site/styling/assemble.js';

const ROOT = resolve(__dirname, '..');
const guide = readFileSync(resolve(ROOT, 'skill/references/install.md'), 'utf8');
const readme = readFileSync(resolve(ROOT, 'readme.md'), 'utf8');
const apiHtml = readFileSync(resolve(ROOT, 'src/api.html'), 'utf8');
const HEADINGS = ['CSS with variables', 'SCSS (nested, partial)', 'Copy the minimum', 'Which path to choose', 'Common mistakes'];

// Fenced blocks with their language and whether the line before the fence is the fragment marker.
function fences(md) {
    const lines = md.split('\n');
    const out = [];
    for (let i = 0; i < lines.length; i++) {
        const m = lines[i].match(/^```(\w*)\s*$/);
        if (!m) continue;
        const start = i;
        const body = [];
        for (i++; i < lines.length && !/^```\s*$/.test(lines[i]); i++) body.push(lines[i]);
        out.push({ lang: m[1], code: body.join('\n'), fragment: lines[start - 1]?.trim() === '<!-- verify:fragment -->' });
    }
    return out;
}
const balanced = (code) => {
    let depth = 0;
    for (const ch of code.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, '')) {
        if (ch === '{') depth++;
        if (ch === '}' && --depth < 0) return false;
    }
    return depth === 0;
};

// Temporary node_modules/@andresclua/scrollbar -> repo root, so '@andresclua/scrollbar/scss' resolves like in a consumer.
const NM = resolve(ROOT, 'node_modules/@andresclua');
const LINK = resolve(NM, 'scrollbar');
let created = false;
beforeAll(() => {
    try {
        lstatSync(LINK);
        return; // already there (a real install or an earlier run): leave it alone
    } catch {
        /* missing: create it below */
    }
    mkdirSync(NM, { recursive: true });
    symlinkSync(ROOT, LINK, 'dir');
    created = true;
});
afterAll(() => {
    if (!created) return;
    rmSync(LINK, { force: true });
    try {
        rmdirSync(NM); // only succeeds when empty: never removes a real install
    } catch {
        /* not empty: leave it */
    }
});

const blocks = fences(guide);
const scss = blocks.filter((b) => b.lang === 'scss');
const css = blocks.filter((b) => b.lang === 'css');

describe('install.md structure', () => {
    it('has the five required sections, each with a "How to check it works" part', () => {
        const h2 = guide.split('\n').filter((l) => l.startsWith('## ')).map((l) => l.slice(3).trim());
        expect(h2).toEqual(HEADINGS);
        const parts = guide.split(/^## /m).slice(1);
        for (const p of parts) expect(p).toMatch(/^### How to check it works$/m);
    });
    it('has scss and css examples to verify', () => {
        expect(scss.length).toBeGreaterThan(2);
        expect(css.length).toBeGreaterThan(2);
        expect(blocks.filter((b) => b.fragment).every((b) => b.lang === 'scss')).toBe(true);
    });
    it('never points at a CDN', () => {
        for (const [name, text] of [['install.md', guide], ['readme.md', readme], ['api.html', apiHtml]]) {
            for (const host of ['cdn.jsdelivr', 'unpkg.com', 'cdnjs']) expect(text, `${name} mentions ${host}`).not.toContain(host);
        }
    });
});

describe('install.md examples', () => {
    scss.forEach((b, i) => {
        const first = b.code.split('\n').find((l) => l.trim()) || '';
        if (b.fragment) {
            it(`scss fragment #${i + 1} has balanced braces (${first.slice(0, 40)})`, () => {
                expect(balanced(b.code)).toBe(true);
            });
        } else {
            it(`scss block #${i + 1} compiles (${first.slice(0, 40)})`, () => {
                const { css: out } = sass.compileString(b.code, { loadPaths: [resolve(ROOT, 'node_modules')], silenceDeprecations: [] });
                expect(out.length).toBeGreaterThan(0);
            });
        }
    });
    css.forEach((b, i) => {
        it(`css block #${i + 1} parses (balanced, only known at-rules)`, () => {
            expect(balanced(b.code)).toBe(true);
            const atRules = [...b.code.matchAll(/@([a-z-]+)/g)].map((m) => m[1]);
            for (const a of atRules) expect(['media', 'supports', 'import', 'layer']).toContain(a);
            const { css: out } = sass.compileString(b.code); // plain CSS is valid SCSS: a syntax check
            expect(out.length).toBeGreaterThan(0);
        });
    });
    it('every block uses the 3.0 names: scrollbar / scrollbar__content markup, $scrollbar-* variables, no 2.0 name', () => {
        const all = blocks.map((b) => b.code).join('\n');
        expect(all).not.toMatch(/c--scrollbar-a(__|--)|data-scrollbar-(axis|style)|baseClass|activeClass|draggingClass|base-class|sb\.(thin|rail)\b|'(pill|thin|rail)'/);
        expect(all).not.toMatch(/\$(width|theme|radius|thumb|thumb-hover|track|track-rail)\b(?!-)/);
        const markup = blocks.filter((b) => b.lang === 'html' && b.code.includes('__content'));
        expect(markup.length).toBeGreaterThan(1);
        for (const b of markup) {
            expect(b.code).toMatch(/<div class="scrollbar"/);
            expect(b.code).toContain('<div class="scrollbar__content">');
        }
        expect(all).toContain('$scrollbar-theme: neon');
    });
    it('every scss and css block appears verbatim in readme.md', () => {
        for (const b of [...scss, ...css]) expect(readme, b.code.slice(0, 60)).toContain('```' + b.lang + '\n' + b.code + '\n```');
    });
});

describe('Copy the minimum', () => {
    const data = buildBlocks();
    const minimum = (format) => assemble({ selected: [], theme: null, format, data }).text;
    it('shows exactly what the Styling panel generates for the minimum selection (nested SCSS, then CSS variables)', () => {
        const nested = scss.find((b) => b.code.startsWith('// Configuration'));
        const vars = css.find((b) => b.code.startsWith('/* Variables read'));
        expect(nested?.code).toBe(minimum('scss-nested'));
        expect(vars?.code).toBe(minimum('css-vars'));
        expect(guide.indexOf(nested.code)).toBeLessThan(guide.indexOf(vars.code));
    });
});

describe('no-bundler example', () => {
    it('imports the module by relative path and links ./style.css', () => {
        const html = blocks.find((b) => b.lang === 'html' && b.code.includes('<script type="module">'));
        expect(html).toBeTruthy();
        expect(html.code).toContain("import Scrollbar from './Scrollbar.es.js';");
        expect(html.code).toContain('<link rel="stylesheet" href="./style.css" />');
        expect(html.code).not.toMatch(/from '@andresclua/);
    });
    it('says a bare specifier needs a bundler', () => {
        expect(guide).toMatch(/bare `@andresclua\/scrollbar` import only works with a bundler/);
    });
});

describe('parseGuide', () => {
    it('returns the title and the five sections with blocks', () => {
        const g = parseGuide(guide);
        expect(typeof g.title).toBe('string');
        expect(g.sections.map((s) => s.heading)).toEqual(HEADINGS);
        for (const s of g.sections) expect(s.blocks.length).toBeGreaterThan(2);
        const types = new Set(g.sections.flatMap((s) => s.blocks.map((b) => b.type)));
        for (const t of ['p', 'code']) expect(types.has(t)).toBe(true);
    });
    it('keeps fenced code verbatim and drops html comments', () => {
        const g = parseGuide('# T\n\n## A\n\n<!-- verify:fragment -->\n```scss\n.a { b: c }\n```\n');
        expect(g.sections[0].blocks).toEqual([{ type: 'code', lang: 'scss', code: '.a { b: c }' }]);
    });
    it('parses lists, tables and inline code, bold and links', () => {
        const g = parseGuide('# T\n\n## A\n\n1. one `x`\n2. **two**\n\n- [a](https://x.test)\n\n| h1 | h2 |\n| -- | -- |\n| c1 | `c2` |\n');
        const [ol, ul, table] = g.sections[0].blocks;
        expect(ol).toMatchObject({ type: 'ol' });
        expect(ol.items[0]).toEqual([{ type: 'text', text: 'one ' }, { type: 'code', text: 'x' }]);
        expect(ol.items[1]).toEqual([{ type: 'strong', text: 'two' }]);
        expect(ul.items[0]).toEqual([{ type: 'link', text: 'a', href: 'https://x.test' }]);
        expect(table.head).toHaveLength(2);
        expect(table.rows[0][1]).toEqual([{ type: 'code', text: 'c2' }]);
    });
});

describe('mountInstallGuide', () => {
    let root;
    let stop;
    afterEach(() => {
        stop?.();
        root?.remove();
    });
    const mount = (md = guide) => {
        root = document.createElement('div');
        document.body.append(root);
        stop = mountInstallGuide(root, md);
        return root;
    };
    const key = (el, k) => el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
    const state = () => {
        const tabs = [...root.querySelectorAll('[role=tab]')];
        const panels = [...root.querySelectorAll('[role=tabpanel]')];
        return { tabs, panels, sel: tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true'), shown: panels.map((p) => !p.hidden) };
    };

    it('renders a tablist with five tabs and five labelled panels, first selected', () => {
        mount();
        const { tabs, panels, sel, shown } = state();
        expect(root.querySelector('[role=tablist]')).not.toBeNull();
        expect(tabs.map((t) => t.textContent)).toEqual(HEADINGS);
        expect(panels).toHaveLength(5);
        expect(sel).toBe(0);
        expect(shown).toEqual([true, false, false, false, false]);
        tabs.forEach((t, i) => {
            expect(t.getAttribute('aria-controls')).toBe(panels[i].id);
            expect(panels[i].getAttribute('aria-labelledby')).toBe(t.id);
            expect(t.tabIndex).toBe(i === 0 ? 0 : -1);
        });
    });
    it('renders code blocks through renderSnippet (copy buttons)', () => {
        mount();
        expect(root.querySelectorAll('.c--code-a__copy').length).toBeGreaterThan(5);
        expect(root.querySelector('.c--code-a__code').textContent).toContain('@andresclua/scrollbar');
    });
    it('switches with ArrowRight, ArrowLeft (wrapping), End and Home, moving focus', () => {
        mount();
        const { tabs } = state();
        tabs[0].focus();
        key(tabs[0], 'ArrowRight');
        expect(state().sel).toBe(1);
        expect(document.activeElement).toBe(tabs[1]);
        expect(state().shown).toEqual([false, true, false, false, false]);
        key(tabs[1], 'ArrowLeft');
        key(tabs[0], 'ArrowLeft');
        expect(state().sel).toBe(4);
        key(tabs[4], 'Home');
        expect(state().sel).toBe(0);
        key(tabs[0], 'End');
        expect(state().sel).toBe(4);
        expect(tabs.map((t) => t.tabIndex)).toEqual([-1, -1, -1, -1, 0]);
    });
    it('switches on click', () => {
        mount();
        state().tabs[2].click();
        expect(state().sel).toBe(2);
        expect(state().shown).toEqual([false, false, true, false, false]);
    });
    it('builds prose with DOM nodes, never as markup', () => {
        mount('# T\n\n## A\n\nhello <img src=x onerror=alert(1)> [bad](javascript:alert(1)) `<b>`\n');
        expect(root.querySelector('img')).toBeNull();
        expect(root.querySelector('a')).toBeNull();
        expect(root.textContent).toContain('<img src=x onerror=alert(1)>');
    });
    it('teardown removes listeners and the markup', () => {
        mount();
        const { tabs } = state();
        stop();
        stop = null;
        key(tabs[0], 'ArrowRight');
        tabs[2].click();
        expect(tabs[0].getAttribute('aria-selected')).toBe('true');
        expect(root.querySelector('[role=tablist]')).toBeNull();
    });
});
