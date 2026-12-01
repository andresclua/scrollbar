import { describe, it, expect, vi, afterEach } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'fs';
import { join, relative, resolve } from 'path';
import { unzipSync, strFromU8 } from 'fflate';
import { buildSkillZip, SKILL_FILES } from '../../src/js/site/skill-zip.js';
import { mountSkillPage, GITHUB_SKILL_URL } from '../../src/js/site/skill.js';

const ROOT = resolve(__dirname, '../..');
const SKILL_DIR = join(ROOT, 'skill');

function walk(dir) {
    return readdirSync(dir).flatMap((n) => {
        const p = join(dir, n);
        return statSync(p).isDirectory() ? walk(p) : [p];
    });
}

describe('buildSkillZip', () => {
    it('prefixes entries with scrollbar/ and keeps text identical (UTF-8)', () => {
        const zip = buildSkillZip({ 'SKILL.md': 'a — é ñ 日本', 'references/x.md': 'b' });
        expect(zip).toBeInstanceOf(Uint8Array);
        const out = unzipSync(zip);
        expect(Object.keys(out).sort()).toEqual(['scrollbar/SKILL.md', 'scrollbar/references/x.md']);
        expect(strFromU8(out['scrollbar/SKILL.md'])).toBe('a — é ñ 日本');
        expect(strFromU8(out['scrollbar/references/x.md'])).toBe('b');
    });
});

describe('SKILL_FILES', () => {
    it('has exactly the .md files under skill/, with identical content', () => {
        const disk = walk(SKILL_DIR).filter((p) => p.endsWith('.md')).map((p) => relative(SKILL_DIR, p).split('\\').join('/'));
        expect(Object.keys(SKILL_FILES).sort()).toEqual(disk.sort());
        expect(disk).toContain('SKILL.md');
        for (const k of disk) expect(SKILL_FILES[k]).toBe(readFileSync(join(SKILL_DIR, k), 'utf8'));
    });
});

describe('site wiring', () => {
    it('nav has a Skill link and the Vite config has the input', () => {
        const nav = readFileSync(join(ROOT, 'src/partials/nav.html'), 'utf8');
        expect(nav).toMatch(/href="\.\/skill\.html"[^>]*data-nav="skill"[^>]*>Skill</);
        expect(readFileSync(join(ROOT, 'vite.config.site.js'), 'utf8')).toMatch(/skill: resolve\(__dirname, 'src\/skill\.html'\)/);
    });
});

describe('mountSkillPage', () => {
    afterEach(() => vi.restoreAllMocks());
    const setup = () => {
        const root = document.createElement('div');
        document.body.append(root);
        const teardown = mountSkillPage(root);
        return { root, teardown };
    };
    const button = (root) => [...root.querySelectorAll('button')].find((b) => b.textContent === 'Download skill (.zip)');

    it('renders the button, the file list, the install command and the steps', () => {
        const { root } = setup();
        expect(button(root).type).toBe('button');
        const items = [...root.querySelectorAll('[data-skill-files] li')].map((li) => li.textContent);
        for (const k of Object.keys(SKILL_FILES)) expect(items.some((t) => t.includes(k))).toBe(true);
        expect(items.every((t) => /\d/.test(t) && /(B|KB)/.test(t))).toBe(true);
        expect(root.textContent).toContain('cp -r node_modules/@andresclua/scrollbar/skill .claude/skills/scrollbar');
        const steps = [...root.querySelectorAll('[data-skill-steps] li')].map((li) => li.textContent);
        expect(steps.length).toBeGreaterThanOrEqual(5);
        for (const s of steps) expect(SKILL_FILES['SKILL.md']).toContain(s.replace(/^\d+\.\s*/, '').split(' ')[0]);
        expect(root.querySelector('[data-skill-status][role="status"][aria-live="polite"]')).not.toBeNull();
    });

    it('does not put text into innerHTML (script text stays text)', () => {
        const { root } = setup();
        expect(root.querySelector('script')).toBeNull();
        expect(root.querySelectorAll('a[href]:not([href^="http"])').length).toBe(0);
    });

    it('downloads scrollbar-skill.zip through a Blob URL and revokes it', () => {
        const create = vi.fn(() => 'blob:fake');
        const revoke = vi.fn();
        URL.createObjectURL = create;
        URL.revokeObjectURL = revoke;
        let anchor;
        const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function () { anchor = this; });
        const { root } = setup();
        button(root).click();
        expect(create).toHaveBeenCalledTimes(1);
        expect(create.mock.calls[0][0]).toBeInstanceOf(Blob);
        expect(click).toHaveBeenCalledTimes(1);
        expect(anchor.download).toBe('scrollbar-skill.zip');
        expect(anchor.getAttribute('href')).toBe('blob:fake');
        expect(revoke).toHaveBeenCalledWith('blob:fake');
        expect(root.querySelector('[data-skill-status]').textContent).toContain('Downloaded scrollbar-skill.zip');
        expect(document.querySelector('a[download]')).toBeNull();
    });

    it('shows a message and the GitHub fallback when the download fails', () => {
        URL.createObjectURL = () => { throw new Error('nope'); };
        URL.revokeObjectURL = vi.fn();
        const { root } = setup();
        expect(() => button(root).click()).not.toThrow();
        const err = root.querySelector('[data-skill-error]');
        expect(err.hidden).toBe(false);
        expect(err.textContent).toMatch(/could not/i);
        const a = err.querySelector('a');
        expect(a.href).toBe(GITHUB_SKILL_URL);
        expect(a.target).toBe('_blank');
        expect(a.rel).toContain('noopener');
        expect(root.querySelector('[data-skill-status]').textContent).not.toContain('Downloaded');
    });

    it('teardown removes listeners and is idempotent', () => {
        const create = vi.fn(() => 'blob:fake');
        URL.createObjectURL = create;
        URL.revokeObjectURL = vi.fn();
        vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
        const { root, teardown } = setup();
        const b = button(root);
        teardown();
        expect(() => teardown()).not.toThrow();
        b.click();
        expect(create).not.toHaveBeenCalled();
    });
});
