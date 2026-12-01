// Install guide: parses skill/references/install.md (the single source) and renders it as accessible tabs.
// Supported markdown subset: "# title", "## section", "### subheading", paragraphs, ordered and unordered lists (one level),
// tables, fenced code blocks, single-line HTML comments (dropped) and inline `code`, **bold** and [links](href).
// Prose is turned into DOM nodes (textContent only), never into markup.
import { renderSnippet } from './code.js';

const INLINE = /`([^`]+)`|\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
const SAFE_HREF = /^(https?:\/\/|mailto:|#|\/|\.\.?\/)/i;

export function parseInline(text) {
    const out = [];
    let last = 0;
    for (const m of text.matchAll(INLINE)) {
        if (m.index > last) out.push({ type: 'text', text: text.slice(last, m.index) });
        if (m[1] !== undefined) out.push({ type: 'code', text: m[1] });
        else if (m[2] !== undefined) out.push({ type: 'strong', text: m[2] });
        else if (SAFE_HREF.test(m[4])) out.push({ type: 'link', text: m[3], href: m[4] });
        else out.push({ type: 'text', text: m[3] });
        last = m.index + m[0].length;
    }
    if (last < text.length) out.push({ type: 'text', text: text.slice(last) });
    return out;
}

const cells = (line) => line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
const isSeparator = (line) => /^\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/.test(line) && line.includes('-');
const isTableRow = (line) => line.trim().startsWith('|');
const LIST = /^(\s*)(?:([-*])|(\d+)\.)\s+(.*)$/;

export function parseGuide(markdown) {
    const lines = String(markdown).replace(/\r\n?/g, '\n').split('\n');
    const guide = { title: '', sections: [] };
    let section = null;
    let i = 0;
    const push = (block) => section && section.blocks.push(block);

    while (i < lines.length) {
        const line = lines[i];
        const fence = line.match(/^```(\w*)\s*$/);
        if (fence) {
            const body = [];
            for (i++; i < lines.length && !/^```\s*$/.test(lines[i]); i++) body.push(lines[i]);
            i++;
            push({ type: 'code', lang: fence[1], code: body.join('\n') });
        } else if (/^#\s/.test(line)) {
            guide.title = line.slice(2).trim();
            i++;
        } else if (/^##\s/.test(line)) {
            section = { heading: line.slice(3).trim(), blocks: [] };
            guide.sections.push(section);
            i++;
        } else if (/^###\s/.test(line)) {
            push({ type: 'h3', text: line.slice(4).trim() });
            i++;
        } else if (!line.trim() || /^<!--.*-->\s*$/.test(line.trim())) {
            i++;
        } else if (isTableRow(line) && i + 1 < lines.length && isSeparator(lines[i + 1])) {
            const head = cells(line).map(parseInline);
            const rows = [];
            for (i += 2; i < lines.length && isTableRow(lines[i]); i++) rows.push(cells(lines[i]).map(parseInline));
            push({ type: 'table', head, rows });
        } else if (LIST.test(line)) {
            const ordered = Boolean(line.match(LIST)[3]);
            const items = [];
            for (; i < lines.length; i++) {
                const m = lines[i].match(LIST);
                if (m && Boolean(m[3]) === ordered) items.push(parseInline(m[4]));
                else if (/^\s+\S/.test(lines[i]) && items.length) items[items.length - 1].push(...parseInline(' ' + lines[i].trim()));
                else break;
            }
            push({ type: ordered ? 'ol' : 'ul', items });
        } else {
            const text = [];
            for (; i < lines.length && lines[i].trim() && !/^(```|#|<!--)/.test(lines[i]) && !LIST.test(lines[i]); i++) text.push(lines[i].trim());
            push({ type: 'p', inlines: parseInline(text.join(' ')) });
        }
    }
    return guide;
}

const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
};

function appendInlines(parent, inlines) {
    for (const n of inlines) {
        if (n.type === 'text') parent.append(document.createTextNode(n.text));
        else if (n.type === 'code') parent.append(el('code', '', n.text));
        else if (n.type === 'strong') parent.append(el('strong', '', n.text));
        else {
            const a = el('a', '', n.text);
            a.href = n.href;
            parent.append(a);
        }
    }
}

function renderBlock(block) {
    switch (block.type) {
        case 'h3':
            return el('h3', 'c--install-a__h3', block.text);
        case 'p': {
            const p = el('p', 'c--install-a__p');
            appendInlines(p, block.inlines);
            return p;
        }
        case 'ul':
        case 'ol': {
            const list = el(block.type, 'c--install-a__list');
            for (const item of block.items) {
                const li = el('li');
                appendInlines(li, item);
                list.append(li);
            }
            return list;
        }
        case 'table': {
            const wrap = el('div', 'c--install-a__table-wrap');
            // A scrollable region must be reachable by keyboard and named.
            wrap.tabIndex = 0;
            wrap.setAttribute('role', 'region');
            wrap.setAttribute('aria-label', `${block.head.map((h) => h.map((n) => n.text).join('')).join(', ')} table`);
            const table = el('table', 'c--install-a__table');
            const tr = el('tr');
            for (const h of block.head) {
                const th = el('th');
                th.scope = 'col';
                appendInlines(th, h);
                tr.append(th);
            }
            const thead = el('thead');
            thead.append(tr);
            table.append(thead);
            const tbody = el('tbody');
            for (const row of block.rows) {
                const r = el('tr');
                for (const c of row) {
                    const td = el('td');
                    appendInlines(td, c);
                    r.append(td);
                }
                tbody.append(r);
            }
            table.append(tbody);
            wrap.append(table);
            return wrap;
        }
        default: {
            const holder = el('div', 'c--install-a__code');
            renderSnippet(holder, block.code, { lang: block.lang === 'bash' ? 'sh' : block.lang || 'js' });
            return holder;
        }
    }
}

let uid = 0;

export function mountInstallGuide(root, markdown) {
    if (!root) return () => {};
    const guide = parseGuide(markdown);
    const id = `install-${++uid}`;
    root.textContent = '';
    root.classList.add('c--install-a');

    const tablist = el('div', 'c--install-a__tabs');
    tablist.setAttribute('role', 'tablist');
    tablist.setAttribute('aria-label', guide.title || 'Install');
    const tabs = [];
    const panels = [];

    guide.sections.forEach((s, i) => {
        const tab = el('button', 'c--install-a__tab', s.heading);
        tab.type = 'button';
        tab.id = `${id}-tab-${i}`;
        tab.setAttribute('role', 'tab');
        tab.setAttribute('aria-controls', `${id}-panel-${i}`);
        const panel = el('div', 'c--install-a__panel');
        panel.id = `${id}-panel-${i}`;
        panel.setAttribute('role', 'tabpanel');
        panel.setAttribute('aria-labelledby', tab.id);
        panel.tabIndex = 0;
        s.blocks.forEach((b) => panel.append(renderBlock(b)));
        tabs.push(tab);
        panels.push(panel);
    });
    tablist.append(...tabs);

    const select = (index, focus) => {
        tabs.forEach((t, i) => {
            const on = i === index;
            t.setAttribute('aria-selected', String(on));
            t.tabIndex = on ? 0 : -1;
            panels[i].hidden = !on;
        });
        if (focus) tabs[index].focus();
    };
    select(0, false);

    const onClick = (e) => {
        const i = tabs.indexOf(e.target.closest('[role=tab]'));
        if (i >= 0) select(i, false);
    };
    const onKeydown = (e) => {
        const from = tabs.indexOf(e.target.closest('[role=tab]'));
        if (from < 0) return;
        const last = tabs.length - 1;
        const next = { ArrowRight: from === last ? 0 : from + 1, ArrowLeft: from === 0 ? last : from - 1, Home: 0, End: last }[e.key];
        if (next === undefined) return;
        e.preventDefault();
        select(next, true);
    };
    tablist.addEventListener('click', onClick);
    tablist.addEventListener('keydown', onKeydown);

    root.append(tablist, ...panels);

    return () => {
        tablist.removeEventListener('click', onClick);
        tablist.removeEventListener('keydown', onKeydown);
        root.textContent = '';
        root.classList.remove('c--install-a');
    };
}
