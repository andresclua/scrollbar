// Pure helpers for the code panel: the status-bar line counter and a one-line JS tokenizer. No DOM access.

/** First (partly) visible line, 1-based, for a scroll offset `y` and a fixed `lineHeight`, clamped to 1..total. */
export function firstVisibleLine(y, lineHeight, total) {
    if (!(lineHeight > 0) || !(total > 0) || !Number.isFinite(y)) return 1;
    return Math.min(total, Math.max(1, Math.floor(y / lineHeight) + 1));
}

const KEYWORDS = new Set([
    'import', 'from', 'export', 'default', 'const', 'let', 'new', 'function', 'return', 'if', 'else',
    'for', 'of', 'true', 'false', 'null', 'undefined', 'this', 'typeof', 'await', 'async',
]);

// Order matters: comments and strings first so nothing inside them is highlighted.
const TOKEN = /(\/\/.*$)|('(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`|"(?:[^"\\]|\\.)*")|(\b\d+(?:\.\d+)?\b)|([A-Za-z_$][\w$]*)/g;

/** Splits one source line into [{ type, text }]. Types: comment, string, number, keyword, fn, prop, class, plain. */
export function tokenizeLine(line) {
    const out = [];
    let last = 0;
    const push = (type, text) => {
        if (!text) return;
        const prev = out[out.length - 1];
        if (prev && prev.type === type && type === 'plain') prev.text += text;
        else out.push({ type, text });
    };
    for (const m of line.matchAll(TOKEN)) {
        push('plain', line.slice(last, m.index));
        const [text, comment, string, number, word] = m;
        let type = 'plain';
        if (comment) type = 'comment';
        else if (string) type = 'string';
        else if (number) type = 'number';
        else if (word) {
            const before = line.slice(0, m.index);
            const after = line.slice(m.index + text.length);
            if (KEYWORDS.has(word)) type = 'keyword';
            else if (/^\s*\(/.test(after)) type = 'fn';
            else if (/\.\s*$/.test(before)) type = 'prop';
            else if (/^[A-Z]/.test(word)) type = 'class';
        }
        push(type, text);
        last = m.index + text.length;
    }
    push('plain', line.slice(last));
    return out;
}
