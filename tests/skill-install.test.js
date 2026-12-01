// @vitest-environment node
// Runs the exact install command the Skill page and the readme show, in a scratch project, twice.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { execSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { INSTALL_CMD } from '../src/js/site/skill.js';

const ROOT = resolve(__dirname, '..');
let tmp;
beforeAll(() => {
    tmp = mkdtempSync(join(tmpdir(), 'skill-install-'));
    const skill = join(tmp, 'node_modules/@andresclua/scrollbar/skill');
    mkdirSync(join(skill, 'references'), { recursive: true });
    writeFileSync(join(skill, 'SKILL.md'), 'skill v1');
    writeFileSync(join(skill, 'references/install.md'), 'install v1');
});
afterAll(() => rmSync(tmp, { recursive: true, force: true }));

const run = () => execSync(INSTALL_CMD, { cwd: tmp, shell: '/bin/sh', stdio: 'pipe' });
const walk = (dir) => readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? [n + '/', ...walk(join(dir, n)).map((c) => n + '/' + c)] : [n]));

describe('skill install command', () => {
    it('works in a project without .claude/skills and again when re-run, without nesting', () => {
        run();
        const dest = join(tmp, '.claude/skills/scrollbar');
        expect(existsSync(join(dest, 'SKILL.md'))).toBe(true);
        expect(readFileSync(join(dest, 'references/install.md'), 'utf8')).toBe('install v1');
        writeFileSync(join(tmp, 'node_modules/@andresclua/scrollbar/skill/SKILL.md'), 'skill v2');
        run();
        expect(readFileSync(join(dest, 'SKILL.md'), 'utf8')).toBe('skill v2');
        expect(existsSync(join(dest, 'skill'))).toBe(false);
        expect(walk(dest).sort()).toEqual(['SKILL.md', 'references/', 'references/install.md']);
    });
    it('does not use rm', () => {
        expect(INSTALL_CMD).not.toMatch(/\brm\b/);
    });
    it('is the same string in the readme and says re-running updates in place', () => {
        const readme = readFileSync(resolve(ROOT, 'readme.md'), 'utf8');
        expect(readme).toContain('```bash\n' + INSTALL_CMD + '\n```');
        expect(readme).toMatch(/re-running (it )?updates the files in place/i);
        expect(readme).toMatch(/delete the folder first/i);
    });
});
