import { execSync } from 'node:child_process';

// Builds the library once for every test that reads dist/ (themes build check, consumer test).
export default function setup() {
    execSync('npm run build', { stdio: 'pipe' });
}
