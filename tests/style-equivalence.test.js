import { describe, it, expect } from 'vitest';
import * as sass from 'sass';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ruleSet, ruleList } from './helpers-css.js';

// src/scss/style.scss (built on the scss/ partial) must compile to the same CSS as 1.0.0,
// including the :root block, as a set AND in cascade order.
const ROOT = resolve(__dirname, '..');
const fixture = () => readFileSync(resolve(ROOT, 'tests/fixtures/style-1.0.0.css'), 'utf8');
const compiled = () => sass.compile(resolve(ROOT, 'src/scss/style.scss')).css;

describe('style.scss equivalence with 1.0.0', () => {
    it('has the same rule set', () => {
        expect(ruleSet(compiled())).toEqual(ruleSet(fixture()));
    });
    it('keeps the exact rule order', () => {
        expect(ruleList(compiled())).toEqual(ruleList(fixture()));
    });
});
