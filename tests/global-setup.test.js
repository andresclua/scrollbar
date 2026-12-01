// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runBuild } from './global-setup.js';

describe('global setup', () => {
    it('shows the build output when the build fails', () => {
        const dir = mkdtempSync(join(tmpdir(), 'setup-fail-'));
        try {
            writeFileSync(join(dir, 'package.json'), JSON.stringify({ scripts: { build: 'echo BUILD-STDOUT-MARK && echo BUILD-STDERR-MARK 1>&2 && exit 3' } }));
            expect(() => runBuild(dir)).toThrow(/BUILD-STDOUT-MARK[\s\S]*BUILD-STDERR-MARK/);
            expect(() => runBuild(dir)).toThrow(/exit 1|exit 3/);
        } finally {
            rmSync(dir, { recursive: true, force: true });
        }
    });
});
