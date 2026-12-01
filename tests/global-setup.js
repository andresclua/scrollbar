import { execSync } from 'node:child_process';

// Runs the library build. Quiet on success; on failure the build's own stdout and stderr are in the thrown message.
export function runBuild(cwd = process.cwd()) {
    try {
        execSync('npm run build', { cwd, stdio: 'pipe' });
    } catch (e) {
        const out = [e.stdout, e.stderr].map((b) => (b ? b.toString() : '')).filter(Boolean).join('\n');
        throw new Error(`Global setup: "npm run build" failed (exit ${e.status ?? 'unknown'}).\n${out}`);
    }
}

// Builds the library once for every test that reads dist/ (themes build check, consumer test).
export default function setup() {
    runBuild();
}
