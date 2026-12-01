import { renderSnippet } from '../code.js';

const examples = [];

export function defineExample(def) {
    if (examples.some((e) => e.id === def.id)) throw new Error(`defineExample: duplicate id "${def.id}"`);
    examples.push(def);
    return def;
}

const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
};

// Renders one block per example in definition order and mounts each live demo. Returns destroyAll().
export function mountExamples(container) {
    const teardowns = [];
    if (container) {
        for (const ex of examples) {
            const block = el('article', 'c--example-a');
            block.id = `example-${ex.id}`;
            block.setAttribute('aria-labelledby', `example-${ex.id}-title`);

            const head = el('header', 'c--example-a__header');
            const title = el('h2', 'c--example-a__title', ex.title);
            title.id = `example-${ex.id}-title`;
            head.append(el('p', 'c--example-a__kicker', ex.kicker), title, el('p', 'c--example-a__description', ex.description));

            const demo = el('div', 'c--example-a__demo');
            const tags = el('ul', 'c--example-a__tags');
            tags.setAttribute('aria-label', 'Options used');
            for (const t of ex.options || []) {
                const li = el('li');
                li.append(el('code', 'c--example-a__tag', t));
                tags.append(li);
            }
            const snippet = el('div');
            renderSnippet(snippet, ex.code);

            block.append(head, demo, tags, snippet);
            container.append(block);

            try {
                const teardown = ex.mount(demo);
                if (typeof teardown === 'function') teardowns.push(teardown);
            } catch (err) {
                console.error(`Example "${ex.id}" failed to mount`, err);
            }
        }
    }
    return () => {
        while (teardowns.length) {
            try { teardowns.pop()(); } catch (err) { console.error(err); }
        }
    };
}
