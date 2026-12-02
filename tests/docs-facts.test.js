// @vitest-environment node
// Pins the facts the 2.0.0 docs state about migration, specificity and baseClass, in every place that carries them.
// Each fact was verified against the code (Sass compile and a real browser) before it was written; see the wave report.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const ROOT = resolve(__dirname, '..');
const read = (p) => readFileSync(resolve(ROOT, p), 'utf8');
const readme = read('readme.md');
const changelog = read('CHANGELOG.md');
const entry = changelog.match(/^## \[2\.0\.0\][\s\S]*?(?=^## \[)/m)[0];
const migration = read('skill/references/migration.md');
const skillMd = read('skill/SKILL.md');
const pitfalls = read('skill/references/pitfalls.md');
const scssBlocks = read('skill/references/scss-blocks.md');
const install = read('skill/references/install.md');
const options = read('skill/references/options.md');
const apiHtml = read('src/api.html');
const flat = (s) => s.replace(/\s+/g, ' ');

describe('I1: a custom draggingClass is NOT unaffected', () => {
    const FACT = 'key on `<base>--second`';
    it('readme, CHANGELOG and migration.md say the stylesheet and partial key on <base>--second and what to change', () => {
        for (const [n, t] of [['readme.md', readme], ['CHANGELOG.md', entry], ['migration.md', migration]]) {
            const f = flat(t);
            expect(f, n).toContain(FACT);
            expect(f, `${n} says to rename a passed <base>--is-dragging`).toMatch(/passed `<base>--is-dragging`[\s\S]{0,200}?must change it to `<base>--second`/i);
            expect(f, `${n} offers keeping own dragging rules`).toMatch(/keep your own dragging rules/i);
        }
    });
    it('the old claim is gone', () => {
        for (const t of [readme, entry, migration]) {
            expect(t).not.toMatch(/nothing changes for you/i);
            expect(t).not.toMatch(/is not affected/i);
            expect(t).not.toMatch(/nothing to do; if it styled/i);
        }
    });
});

describe('I2: the skill targets 2.x', () => {
    it('every 1.1.0 in SKILL.md is the "partial and themes were added in 1.1.0" fact', () => {
        for (const l of skillMd.split('\n').filter((x) => x.includes('1.1.0'))) expect(l, l.slice(0, 80)).toMatch(/added in 1\.1\.0/);
    });
    it('the unverified-proposal statement and its example name 2.x', () => {
        expect(flat(skillMd)).toContain('the proposal follows the references for 2.0.0 and is unverified');
        expect(flat(skillMd)).toMatch(/upgrade to 2\.x first/);
    });
    it('the worked example reads the installed version and states the 1.x branch', () => {
        const ex = skillMd.slice(skillMd.indexOf('## Example: the shape of a proposal'));
        expect(ex).toContain('already installed (2.0.0)');
        expect(ex).toMatch(/Version check[^\n]*`node_modules\/@andresclua\/scrollbar\/package\.json`[^\n]*2\.0\.0/);
        expect(ex).toMatch(/1\.x[^\n]*class names differ[^\n]*upgrade/i);
    });
});

describe('I3: the attribute form ties, it does not always win', () => {
    const S = "The attribute form (0,3,0) beats the base bar rules (0,2,0) but only ties with the thin, rail, theme and corner-inset rules (all (0,3,0)): load your rule after the library styles, or add the host attribute, for example `.my-list[data-scrollbar-style] > .c--scrollbar-a__overlay[data-scrollbar-axis='y']` (0,4,0).";
    const files = { 'readme.md': readme, 'CHANGELOG.md': entry, 'migration.md': migration, 'pitfalls.md': pitfalls, 'scss-blocks.md': scssBlocks, 'install.md': install };
    it('every file that gives the advice carries the one accurate sentence', () => {
        for (const [n, t] of Object.entries(files)) expect(flat(t), n).toContain(S);
    });
    it('no file says the attribute form wins', () => {
        for (const [n, t] of Object.entries({ ...files, 'api.html': apiHtml })) {
            expect(flat(t), n).not.toMatch(/attribute form[^.]{0,40}\bwins?\b/i);
            expect(flat(t), n).not.toMatch(/\(0,3,0\) wins/);
        }
    });
    it('api.html does not call the plain class "too weak" without the tie caveat', () => {
        expect(flat(apiHtml)).toContain('only ties with the thin, rail, theme and corner-inset rules');
    });
});

describe('I4: baseClass needs a dedicated block', () => {
    const NOTE = 'dedicated block';
    it('readme, SKILL.md, pitfalls.md, options.md and install.md say so, and mention the --second strip on drag end', () => {
        for (const [n, t] of Object.entries({ 'readme.md': readme, 'SKILL.md': skillMd, 'pitfalls.md': pitfalls, 'options.md': options, 'install.md': install })) {
            const f = flat(t);
            expect(f, n).toContain(NOTE);
            expect(f, n).toMatch(/already (?:has|have|uses?)[^.]*`__overlay`/);
            expect(f, n).toMatch(/`--second`[^.]*(?:removed|strip)[^.]*drag/i);
        }
    });
});

describe('included minors', () => {
    it('migration.md 1.x example uses a child combinator', () => {
        expect(migration).toContain('> .c--scrollbar-a__track--y { top: 48px; }');
        expect(migration).not.toContain('&.c--scrollbar-a__track--y');
    });
    it('the upgrade symptom is stated plainly (readme, CHANGELOG, migration.md)', () => {
        for (const [n, t] of [['readme.md', readme], ['CHANGELOG.md', entry], ['migration.md', migration]]) {
            expect(flat(t), n).toMatch(/no bar shows while the native bar stays hidden/i);
            expect(flat(t), n).toMatch(/querying the old names gets `null`/i);
        }
    });
    it('CHANGELOG: themes.css has no class names, and the renamed rules live in the injected base style', () => {
        expect(flat(entry)).toMatch(/`dist\/themes\.css`[^.]*(?:no class names|variables only)[^.]*unaffected/i);
        expect(flat(entry)).toMatch(/injected base style/i);
        expect(flat(entry)).not.toMatch(/injected layout style/i);
    });
    it('readme and migration.md say to query the overlay when using data-scrollbar-page as a hook', () => {
        for (const [n, t] of [['readme.md', readme], ['migration.md', migration]]) {
            expect(flat(t), n).toMatch(/`<style data-scrollbar-page>`/);
            expect(flat(t), n).toContain('.c--scrollbar-a__overlay[data-scrollbar-page]');
        }
    });
});
