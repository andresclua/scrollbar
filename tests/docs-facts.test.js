// @vitest-environment node
// Pins the facts the 3.0.0 docs state about specificity, the variant modifier, the --is-active meaning flip, the Terra
// sibling class and the migration, in every place that carries them. Each fact was checked against the code (the
// injected style text, the Sass compile and the class-names tests) before it was written.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as sass from 'sass';
import { specificity } from './helpers-css.js';

const ROOT = resolve(__dirname, '..');
const read = (p) => readFileSync(resolve(ROOT, p), 'utf8');
const readme = read('readme.md');
const changelog = read('CHANGELOG.md');
const entry = changelog.match(/^## \[3\.0\.0\][\s\S]*?(?=^## \[)/m)?.[0] ?? '';
const migration = read('skill/references/migration.md');
const skillMd = read('skill/SKILL.md');
const pitfalls = read('skill/references/pitfalls.md');
const scssBlocks = read('skill/references/scss-blocks.md');
const install = read('skill/references/install.md');
const options = read('skill/references/options.md');
const integration = read('skill/references/integration.md');
const apiHtml = read('src/api.html');
const flat = (s) => s.replace(/\s+/g, ' ');
const section = (md, heading) => {
    const i = md.indexOf(heading);
    if (i < 0) return '';
    const rest = md.slice(i + heading.length);
    const next = rest.search(/^## /m);
    return next < 0 ? rest : rest.slice(0, next);
};
const readmeMigration = section(readme, '## Migrating to 3.0');

describe('F1: the modifier form beats the base rules and ties with the rest', () => {
    const S =
        'The modifier form `.my-list > .scrollbar__wrapper--y` (0,2,0) beats the base bar rules (0,1,0) but only ties with the secondary, tertiary, theme and corner-inset rules (all (0,2,0)). Against the secondary, tertiary and theme rules, loading your rule after the library styles is enough. The corner inset (the `bottom` of the y bar and the `right` of the x bar while both bars show) is injected at runtime, appended to the end of `<head>` after your stylesheets, so load order cannot beat it and only a stronger selector wins: in a container add the block class, `.my-list.scrollbar > .scrollbar__wrapper--y` (0,3,0); in page mode key on the body, `body[data-scrollbar-both] > .scrollbar__wrapper--y` (0,2,1).';
    const files = { 'readme.md': readme, 'CHANGELOG.md': entry, 'migration.md': migration, 'pitfalls.md': pitfalls, 'scss-blocks.md': scssBlocks, 'install.md': install };
    it('every file that gives the advice carries the one accurate sentence', () => {
        for (const [n, t] of Object.entries(files)) expect(flat(t), n).toContain(S);
    });
    it('the numbers in the sentence are the real ones', () => {
        expect(specificity('.my-list > .scrollbar__wrapper--y')).toEqual([0, 2, 0]);
        expect(specificity('.my-list.scrollbar > .scrollbar__wrapper--y')).toEqual([0, 3, 0]);
        const css = sass.compile(resolve(ROOT, 'src/scss/style.scss')).css + sass.compileString("@use 'index' as sb; @include sb.themes;", { loadPaths: [resolve(ROOT, 'scss')] }).css;
        const sel = (s) => css.includes(s) && specificity(s);
        expect(sel('.scrollbar__wrapper--y')).toEqual([0, 1, 0]); // base
        expect(sel('.scrollbar--secondary > .scrollbar__wrapper--y')).toEqual([0, 2, 0]);
        expect(sel('.scrollbar--tertiary > .scrollbar__wrapper--y')).toEqual([0, 2, 0]);
        expect(sel("[data-scrollbar-theme=neon] .scrollbar__wrapper--y")).toEqual([0, 2, 0]);
        expect(specificity('[data-scrollbar-both]>.scrollbar__wrapper--y')).toEqual([0, 2, 0]); // injected corner inset
        expect(specificity('body[data-scrollbar-both] > .scrollbar__wrapper--y')).toEqual([0, 2, 1]); // page-mode form beats it
    });
    it('no file still gives the 2.0 numbers or the attribute form as the advice', () => {
        for (const [n, t] of Object.entries({ 'pitfalls.md': pitfalls, 'scss-blocks.md': scssBlocks, 'install.md': install, 'api.html': apiHtml, 'options.md': options })) {
            expect(flat(t), n).not.toContain('(0,4,0)');
            expect(flat(t), n).not.toMatch(/attribute form/i);
        }
        expect(flat(readme.replace(readmeMigration, ''))).not.toMatch(/attribute form/i);
    });
});

describe('F2: the --is-active meaning flip is stated plainly', () => {
    const W =
        '`--is-active` changed meaning: `c--scrollbar-a--is-active` was the scrolling state, `scrollbar--is-active` is the dragging state (scrolling is now `scrollbar--is-scrolling`).';
    it('readme, CHANGELOG and migration.md carry the warning', () => {
        for (const [n, t] of [['readme.md', readmeMigration], ['CHANGELOG.md', entry], ['migration.md', migration]]) expect(flat(t), n).toContain(W);
    });
    it('SKILL.md warns about it in the version check', () => {
        expect(flat(skillMd)).toMatch(/`--is-active` changed meaning/);
    });
    it('no doc outside the migration notes uses --is-active for scrolling', () => {
        const docs = { 'readme.md': readme.replace(readmeMigration, ''), 'options.md': options, 'pitfalls.md': pitfalls, 'integration.md': integration, 'install.md': install, 'api.html': apiHtml };
        for (const [n, t] of Object.entries(docs)) {
            for (const m of flat(t).matchAll(/`'?[\w-]*--is-active'?`[^`;]{0,60}/g)) expect(m[0], `${n}: ${m[0]}`).not.toMatch(/while scrolling|scrolling state|added while scroll|while you scroll/i);
        }
    });
});

describe('F3: the style option owns the variant modifier', () => {
    const V =
        'The `style` option owns the variant modifier: a `scrollbar--secondary` or `scrollbar--tertiary` written in the markup is replaced on init by the one `style` sets (none for `primary`) and removed on `disable()` and `destroy()`.';
    it('readme, options.md and SKILL.md say so', () => {
        for (const [n, t] of [['readme.md', readme], ['options.md', options], ['SKILL.md', skillMd]]) expect(flat(t), n).toContain(V);
    });
});

describe('F4: a project rule on one modifier class now ties instead of losing', () => {
    const T =
        "In 3.0 the library's wrapper rules are one class level lower than in 2.0: a project rule like `.scrollbar__wrapper--y { ... }` (0,1,0) now ties with the library's base rule and load order decides, where in 2.0 the equivalent `.c--scrollbar-a__overlay` (0,1,0) lost to `.c--scrollbar-a__overlay[data-scrollbar-axis='y']` (0,2,0).";
    it('the migration notes carry it (readme, CHANGELOG, migration.md)', () => {
        for (const [n, t] of [['readme.md', readmeMigration], ['CHANGELOG.md', entry], ['migration.md', migration]]) expect(flat(t), n).toContain(T);
    });
});

describe('F5: Terra projects use a sibling class and flexible.mjs', () => {
    const LINE = "return ['content', 'table', 'slider', 'scrollbar'];";
    const terra = section(readme, '## Using it in a Terra project');
    it('the readme has the section with the sibling class, a _c--scrollbar-a.scss example and the flexible.mjs line', () => {
        expect(terra.length).toBeGreaterThan(200);
        expect(terra).toContain('class="c--scrollbar-a scrollbar"');
        expect(terra).toContain('_c--scrollbar-a.scss');
        expect(terra).toContain('flexible.mjs');
        expect(terra).toContain(LINE);
    });
    it('the Terra SCSS example compiles and only styles library names under the sibling class', () => {
        const block = terra.match(/```scss\n([\s\S]*?)\n```/)?.[1];
        expect(block).toBeTruthy();
        const css = sass.compileString(block).css;
        expect(css).toContain('.c--scrollbar-a');
        expect(css).toMatch(/\.scrollbar__wrapper--y|\.scrollbar__item/);
        expect(css).not.toMatch(/c--scrollbar-a(__|--)/);
    });
});

describe('F6: the foreign .scrollbar limitation', () => {
    it('the readme names it in Known behaviors', () => {
        const kb = section(readme, '## Known behaviors');
        expect(flat(kb)).toMatch(/\*\*Known limitation: a `\.scrollbar` class that is not this library's\.\*\*/);
        expect(flat(kb)).toContain(':where(.scrollbar)');
    });
});

describe('F7: the CHANGELOG 3.0.0 entry', () => {
    it('has BREAKING, Fixed (the unreleased edbed76 fix, superseded) and Migration with both tables', () => {
        expect(entry).toMatch(/^### BREAKING$/m);
        expect(entry).toMatch(/^### Fixed$/m);
        const fixed = section(entry.replace(/^### /gm, '## '), '## Fixed');
        expect(flat(fixed)).toMatch(/never released/i);
        expect(flat(fixed)).toMatch(/superseded/i);
        expect(entry).toMatch(/^#### 2\.0 to 3\.0$/m);
        expect(entry).toMatch(/^#### 1\.x to 3\.0$/m);
        expect(changelog).not.toMatch(/^## \[2\.0\.1\]/m);
    });
});

describe('upgrade notes', () => {
    it('the upgrade symptom is stated plainly (readme, CHANGELOG, migration.md)', () => {
        for (const [n, t] of [['readme.md', readmeMigration], ['CHANGELOG.md', entry], ['migration.md', migration]]) {
            expect(flat(t), n).toMatch(/no bar shows while the native bar stays hidden/i);
            expect(flat(t), n).toMatch(/querying the old names gets `null`/i);
            expect(flat(t), n).toMatch(/markup must add `scrollbar`/i);
        }
    });
    it('readme and migration.md say the <style data-scrollbar-page> marker stays and the track hook is the page modifier', () => {
        for (const [n, t] of [['readme.md', readmeMigration], ['migration.md', migration]]) {
            expect(flat(t), n).toMatch(/`<style data-scrollbar-page>`/);
            expect(flat(t), n).toContain('.scrollbar__wrapper--page');
        }
    });
    it('api.html lists no removed option and the 3.0 style values', () => {
        for (const k of ['baseClass', 'activeClass', 'draggingClass']) expect(apiHtml).not.toContain(k);
        expect(apiHtml).toContain("<code>'primary'</code>");
    });
});
