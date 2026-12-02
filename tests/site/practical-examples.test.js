import { describe, it, expect, vi, afterEach } from 'vitest';
import '../../src/js/site/examples/chat.js';
import '../../src/js/site/examples/table.js';
import '../../src/js/site/examples/code-panel.js';
import { mountExamples } from '../../src/js/site/examples/registry.js';

afterEach(() => {
    vi.useRealTimers();
    document.body.textContent = '';
});

describe('chat, table and code-panel examples', () => {
    it('mount the library markup contract and tear down completely, twice without error', () => {
        vi.useFakeTimers();
        const host = document.createElement('div');
        document.body.append(host);
        const destroyAll = mountExamples(host);

        for (const id of ['chat', 'table', 'code-panel']) {
            const demo = host.querySelector(`#example-${id} .c--example-a__demo`);
            const bar = demo.querySelector('.c--scrollbar-a');
            expect(bar.querySelector(':scope > .c--scrollbar-a__content')).not.toBeNull();
            expect(bar.querySelector(':scope > .c--scrollbar-a__overlay[data-scrollbar-axis="y"]')).not.toBeNull();
        }
        expect(host.querySelectorAll('.c--scrollbar-a__overlay[data-scrollbar-axis="x"]')).toHaveLength(2); // table + code panel
        expect(vi.getTimerCount()).toBeGreaterThan(0); // the chat's incoming-message timer

        destroyAll();
        expect(host.querySelectorAll('.c--scrollbar-a, [class*="__overlay"]')).toHaveLength(0);
        expect(vi.getTimerCount()).toBe(0);
        expect(() => destroyAll()).not.toThrow();
    });
});
