import { describe, it, expect } from 'vitest';
import { COLUMNS, ledgerRows, checkDigit, formatCell } from '../../src/js/site/examples/support/ledger.js';

describe('checkDigit (ISO 6346)', () => {
    it('matches known container numbers', () => {
        expect(checkDigit('CSQU305438')).toBe(3);
    });
});

describe('ledgerRows', () => {
    it('is deterministic and sized', () => {
        const a = ledgerRows(48, 60);
        expect(a).toHaveLength(60);
        expect(ledgerRows(48, 60)).toEqual(a);
        expect(ledgerRows(49, 60)).not.toEqual(a);
    });

    it('fills every column, with valid container numbers', () => {
        expect(COLUMNS).toHaveLength(12);
        for (const row of ledgerRows(48, 60)) {
            for (const c of COLUMNS) expect(row[c.key]).not.toBeUndefined();
            const [owner, serial, digit] = row.container.split(' ');
            expect(owner).toMatch(/^[A-Z]{3}U$/);
            expect(serial).toMatch(/^\d{6}$/);
            expect(Number(digit)).toBe(checkDigit(owner + serial));
        }
    });
});

describe('formatCell', () => {
    it('groups thousands and fixes decimals per column', () => {
        expect(formatCell('value', 1234567)).toBe('1,234,567');
        expect(formatCell('weight', 21.5)).toBe('21.5');
        expect(formatCell('duty', 4)).toBe('4.0');
        expect(formatCell('vessel', 'Nordic Wren')).toBe('Nordic Wren');
    });
});
