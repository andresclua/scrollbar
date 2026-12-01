import { describe, it, expect, vi, afterEach } from 'vitest';
import { renderSnippet } from '../../src/js/site/code.js';

afterEach(() => {
    vi.restoreAllMocks();
    delete navigator.clipboard;
});

const flush = () => new Promise((r) => setTimeout(r, 0));

describe('renderSnippet', () => {
    it('renders pre/code with the exact text and a copy button', () => {
        const el = document.createElement('div');
        renderSnippet(el, 'const a = 1; // hi');
        expect(el.querySelector('pre code').textContent).toBe('const a = 1; // hi');
        expect(el.querySelector('button').textContent).toBe('Copy');
    });

    it('copies and shows feedback', async () => {
        const writeText = vi.fn().mockResolvedValue();
        Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
        const el = document.createElement('div');
        renderSnippet(el, 'x');
        const btn = el.querySelector('button');
        btn.click();
        await flush();
        expect(writeText).toHaveBeenCalledWith('x');
        expect(btn.textContent).toBe('Copied');
    });

    it('does not throw when the clipboard write rejects', async () => {
        const writeText = vi.fn().mockRejectedValue(new Error('denied'));
        Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
        const el = document.createElement('div');
        renderSnippet(el, 'x');
        const btn = el.querySelector('button');
        expect(() => btn.click()).not.toThrow();
        await flush();
        expect(btn.textContent).toBe('Press Ctrl+C');
    });

    it('does not throw when the clipboard API is missing', () => {
        const el = document.createElement('div');
        renderSnippet(el, 'x');
        expect(() => el.querySelector('button').click()).not.toThrow();
    });

    it('is a no-op for a null element', () => {
        expect(() => renderSnippet(null, 'x')).not.toThrow();
    });
});
