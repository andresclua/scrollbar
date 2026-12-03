import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import * as sass from 'sass';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, readFileSync, readdirSync, existsSync, statSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, relative } from 'node:path';
import { SKILL_FILES } from '../src/js/site/skill-zip.js';

// Packs the package as npm would publish it (dist is built once by tests/global-setup.js),
// extracts it into a throwaway node_modules and uses it the way a consumer does.
const ROOT = resolve(__dirname, '..');
const PKG = '@andresclua/scrollbar';

const walk = (dir, base = dir) =>
    readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? walk(join(dir, e.name), base) : [relative(base, join(dir, e.name)).split('\\').join('/')]);

// The non-fragment scss blocks of the install guide.
function guideScssBlocks() {
    const lines = readFileSync(resolve(ROOT, 'skill/references/install.md'), 'utf8').split('\n');
    const out = [];
    for (let i = 0; i < lines.length; i++) {
        if (!/^```scss\s*$/.test(lines[i])) continue;
        const fragment = lines[i - 1]?.trim() === '<!-- verify:fragment -->';
        const body = [];
        for (i++; i < lines.length && !/^```\s*$/.test(lines[i]); i++) body.push(lines[i]);
        if (!fragment) out.push(body.join('\n'));
    }
    return out;
}

let tmp, nm, pkgDir, files, pkgJson;

beforeAll(() => {
    tmp = mkdtempSync(join(tmpdir(), 'scrollbar-consumer-'));
    // npm_config_dry_run is inherited when this runs inside `npm publish --dry-run` (prepublishOnly) and would make pack write no tarball.
    execFileSync('npm', ['pack', '--pack-destination', tmp, '--silent'], { cwd: ROOT, stdio: 'pipe', env: { ...process.env, npm_config_dry_run: 'false' } });
    const tarball = readdirSync(tmp).find((f) => f.endsWith('.tgz'));
    nm = join(tmp, 'node_modules');
    pkgDir = join(nm, PKG);
    mkdirSync(pkgDir, { recursive: true });
    execFileSync('tar', ['-xzf', join(tmp, tarball), '-C', pkgDir, '--strip-components=1']);
    files = walk(pkgDir);
    pkgJson = JSON.parse(readFileSync(join(pkgDir, 'package.json'), 'utf8'));
}, 120000);

afterAll(() => {
    if (tmp) rmSync(tmp, { recursive: true, force: true });
});

describe('packed package', () => {
    it('is version 3.0.0', () => {
        expect(pkgJson.version).toBe('3.0.0');
    });

    it('contains the build, the partial, the skill and the project files', () => {
        for (const f of ['dist/Scrollbar.es.js', 'dist/Scrollbar.umd.cjs', 'dist/style.css', 'dist/themes.css', 'dist/index.d.ts', 'LICENSE', 'package.json', 'readme.md']) {
            expect(files, f).toContain(f);
        }
        const scssOnDisk = readdirSync(resolve(ROOT, 'scss')).filter((f) => f.endsWith('.scss')).map((f) => `scss/${f}`);
        expect(scssOnDisk.length).toBeGreaterThan(0);
        for (const f of scssOnDisk) expect(files, f).toContain(f);
    });

    it('ships exactly the skill files, the same set the site zips', () => {
        const packed = files.filter((f) => f.startsWith('skill/')).sort();
        const onDisk = walk(resolve(ROOT, 'skill')).map((f) => `skill/${f}`).sort();
        expect(packed).toEqual(onDisk);
        expect(packed).toEqual(Object.keys(SKILL_FILES).map((k) => `skill/${k}`).sort());
    });

    it('packs only the allowlisted top-level entries, and scss/ and skill/ equal the disk', () => {
        const top = [...new Set(files.map((f) => f.split('/')[0]))].sort();
        expect(top).toEqual(['LICENSE', 'dist', 'package.json', 'readme.md', 'scss', 'skill']);
        const scssPacked = files.filter((f) => f.startsWith('scss/')).sort();
        expect(scssPacked).toEqual(walk(resolve(ROOT, 'scss')).map((f) => `scss/${f}`).sort());
        const skillPacked = files.filter((f) => f.startsWith('skill/')).sort();
        expect(skillPacked).toEqual(walk(resolve(ROOT, 'skill')).map((f) => `skill/${f}`).sort());
    });

    it('has a prepublishOnly script that builds and tests, and no prepack', () => {
        expect(pkgJson.scripts.prepublishOnly).toBe('npm run build && npm test');
        expect(pkgJson.scripts.prepack).toBeUndefined();
    });

    it('has every exports target in the tarball', () => {
        const targets = [];
        const collect = (v) => (typeof v === 'string' ? targets.push(v) : Object.values(v).forEach(collect));
        collect(pkgJson.exports);
        for (const t of [pkgJson.main, pkgJson.module, pkgJson.types]) targets.push(t);
        expect(targets.length).toBeGreaterThan(5);
        for (const t of targets) {
            if (t.includes('*')) {
                // './scss/*' -> every packed file under that folder is reachable
                const prefix = t.slice(2, t.indexOf('*'));
                expect(files.some((f) => f.startsWith(prefix)), t).toBe(true);
            } else {
                expect(existsSync(join(pkgDir, t)) && statSync(join(pkgDir, t)).isFile(), t).toBe(true);
            }
        }
        expect(Object.keys(pkgJson.exports['.'])[0]).toBe('types');
    });
});

describe('packed package used as a consumer', () => {
    const entry = "@use '@andresclua/scrollbar/scss' as sb with ($scrollbar-theme: neon);\n@include sb.all;\n@include sb.themes;\n";

    it('compiles through loadPaths', () => {
        const { css } = sass.compileString(entry, { loadPaths: [nm] });
        expect(css).toContain('#2ef2ff');
        expect(css).toContain('[data-scrollbar-theme=paper]');
    });

    it('pkg: resolves only with NodePackageImporter (JS API) or --pkg-importer=node (CLI), never by default', () => {
        const { css } = sass.compileString(entry.replace("'@andresclua", "'pkg:@andresclua"), {
            importers: [new sass.NodePackageImporter(tmp)],
        });
        expect(css).toContain('#2ef2ff');
        // Without the importer the pkg: URL is not found (what Vite does by default).
        expect(() => sass.compileString(entry.replace("'@andresclua", "'pkg:@andresclua"), {})).toThrow(/find stylesheet/i);
        // Plain package names are not resolved without a load path either.
        expect(() => sass.compileString(entry, {})).toThrow(/find stylesheet/i);
    });

    it('compiles every non-fragment scss block of install.md against the packed package', () => {
        const blocks = guideScssBlocks();
        expect(blocks.length).toBeGreaterThan(2);
        for (const code of blocks) {
            expect(sass.compileString(code, { loadPaths: [nm] }).css.length, code.slice(0, 50)).toBeGreaterThan(0);
        }
    });

    it('resolves every public entry through the package exports from the consumer folder', () => {
        const run = (code, type) => execFileSync(process.execPath, type ? ['--input-type=module', '-e', code] : ['-e', code], { cwd: tmp }).toString().trim();
        const esm = run("const m = await import('@andresclua/scrollbar'); console.log(typeof m.default);", true);
        expect(esm).toBe('function');
        const cjs = run("const m = require('@andresclua/scrollbar'); console.log(typeof (m.default || m));");
        expect(cjs).toBe('function');
        const resolved = JSON.parse(run(`console.log(JSON.stringify(['style.css', 'themes.css', 'scss', 'package.json'].map((p) => require.resolve('@andresclua/scrollbar/' + p))))`));
        const real = realpathSync(pkgDir);
        const rel = resolved.map((p) => relative(real, realpathSync(p)).split('\\').join('/'));
        expect(rel).toEqual(['dist/style.css', 'dist/themes.css', 'scss/_index.scss', 'package.json']);
        const { css } = sass.compileString("@use '@andresclua/scrollbar/scss/themes';", { loadPaths: [nm] });
        expect(css).toContain('[data-scrollbar-theme=neon]');
    });

    it('imports the ES build in plain Node (SSR-safe) and requires the UMD build', () => {
        const es = join(pkgDir, 'dist/Scrollbar.es.js');
        const out = execFileSync(process.execPath, ['--input-type=module', '-e',
            `const m = await import(${JSON.stringify(es)}); console.log(typeof m.default, typeof window, typeof document);`], { cwd: tmp }).toString().trim();
        expect(out).toBe('function undefined undefined');
        const umd = execFileSync(process.execPath, ['-e',
            `const m = require(${JSON.stringify(join(pkgDir, 'dist/Scrollbar.umd.cjs'))}); console.log(typeof (m.default || m));`], { cwd: tmp }).toString().trim();
        expect(umd).toBe('function');
    });
});
