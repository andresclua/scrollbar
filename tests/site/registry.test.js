import { describe, it, expect, vi, beforeEach } from 'vitest';

let reg;
beforeEach(async () => {
    vi.resetModules();
    reg = await import('../../src/js/site/examples/registry.js');
});

const make = (id, extra = {}) => ({
    id, title: `T ${id}`, kicker: `K ${id}`, description: `D ${id}`,
    options: ['mode: native', 'axis: y'], code: `code ${id}`, mount: vi.fn(), ...extra,
});

describe('examples registry', () => {
    it('renders nothing and does not throw when empty', () => {
        const c = document.createElement('div');
        let destroy;
        expect(() => { destroy = reg.mountExamples(c); }).not.toThrow();
        expect(c.children.length).toBe(0);
        expect(() => destroy()).not.toThrow();
    });

    it('tolerates a null container', () => {
        reg.defineExample(make('a'));
        const destroy = reg.mountExamples(null);
        expect(() => destroy()).not.toThrow();
    });

    it('renders blocks in definition order with header, tags and snippet', () => {
        reg.defineExample(make('a'));
        reg.defineExample(make('b'));
        const c = document.createElement('div');
        reg.mountExamples(c);
        const blocks = c.querySelectorAll('.c--example-a');
        expect([...blocks].map((b) => b.id)).toEqual(['example-a', 'example-b']);
        const first = blocks[0];
        expect(first.querySelector('h2').textContent).toBe('T a');
        expect(first.textContent).toContain('K a');
        expect(first.textContent).toContain('D a');
        expect([...first.querySelectorAll('.c--example-a__tag')].map((t) => t.textContent)).toEqual(['mode: native', 'axis: y']);
        expect(first.querySelector('pre code').textContent).toBe('code a');
    });

    it('calls mount with the demo root and destroyAll runs teardowns', () => {
        const teardown = vi.fn();
        const a = make('a', { mount: vi.fn(() => teardown) });
        const b = make('b');
        reg.defineExample(a);
        reg.defineExample(b);
        const c = document.createElement('div');
        const destroyAll = reg.mountExamples(c);
        const root = c.querySelector('#example-a .c--example-a__demo');
        expect(a.mount).toHaveBeenCalledWith(root);
        expect(b.mount).toHaveBeenCalledTimes(1);
        destroyAll();
        expect(teardown).toHaveBeenCalledTimes(1);
    });

    it('one failing mount does not stop the others', () => {
        const err = vi.spyOn(console, 'error').mockImplementation(() => {});
        const b = make('b');
        reg.defineExample(make('a', { mount: () => { throw new Error('x'); } }));
        reg.defineExample(b);
        const c = document.createElement('div');
        reg.mountExamples(c);
        expect(b.mount).toHaveBeenCalled();
        expect(err).toHaveBeenCalled();
    });

    it('throws on a duplicate id', () => {
        reg.defineExample(make('a'));
        expect(() => reg.defineExample(make('a'))).toThrow('defineExample: duplicate id "a"');
    });

    it('runs teardowns LIFO and a throwing teardown does not block the others', () => {
        const err = vi.spyOn(console, 'error').mockImplementation(() => {});
        const order = [];
        reg.defineExample(make('a', { mount: () => () => order.push('a') }));
        reg.defineExample(make('b', { mount: () => () => { order.push('b'); throw new Error('boom'); } }));
        reg.defineExample(make('c', { mount: () => () => order.push('c') }));
        const destroyAll = reg.mountExamples(document.createElement('div'));
        expect(() => destroyAll()).not.toThrow();
        expect(order).toEqual(['c', 'b', 'a']);
        expect(err).toHaveBeenCalled();
    });

    it('renders title, description and code as text, never as markup', () => {
        const evil = '<script>alert(1)</script>';
        reg.defineExample(make('x', { title: evil, description: evil, kicker: evil, code: evil, options: [evil] }));
        const c = document.createElement('div');
        reg.mountExamples(c);
        expect(c.querySelector('script')).toBeNull();
        expect(c.querySelector('h2').textContent).toBe(evil);
        expect(c.querySelector('pre code').textContent).toBe(evil);
    });
});
