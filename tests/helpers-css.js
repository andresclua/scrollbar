// Minimal flat-CSS parser for tests: understands rules and one level of at-rule nesting.
function parse(css) {
    const src = css.replace(/\/\*[\s\S]*?\*\//g, '');
    const out = [];
    const stack = [];
    let buf = '';
    const declsOf = (body) =>
        body
            .split(';')
            .map((d) => d.trim().replace(/\s+/g, ' '))
            .filter(Boolean)
            .sort()
            .join('; ');
    for (let i = 0; i < src.length; i++) {
        const ch = src[i];
        if (ch === '{') {
            stack.push({ head: buf.trim().replace(/\s+/g, ' '), body: '', nested: false });
            if (stack.length > 1) stack[stack.length - 2].nested = true;
            buf = '';
        } else if (ch === '}') {
            const top = stack.pop();
            const body = (top.body + buf).trim();
            buf = '';
            if (!top.nested) {
                const ctx = stack.map((s) => s.head).join(' > ');
                out.push(`${ctx}|${top.head}|${declsOf(body)}`);
            }
        } else {
            buf += ch;
        }
    }
    return out;
}

// Rules in emission order, each as "<at-rule context>|<selector>|<declarations sorted>".
export const ruleList = (css) => parse(css);

// The same entries, sorted.
export const ruleSet = (css) => parse(css).sort();

// The 1.x -> 2.0 class mapping applied to selector text (used on the 1.0.0 fixture by the rename-equivalence tests).
// The source tokens are distinct (none is a substring of another), so the replacement order does not matter.
export const renameFromV1 = (css) =>
    css
        .replaceAll('__track--y', '__overlay[data-scrollbar-axis=y]')
        .replaceAll('__track--x', '__overlay[data-scrollbar-axis=x]')
        .replaceAll('__track--page', '__overlay[data-scrollbar-page]')
        .replaceAll('__thumb', '__overlay__item')
        .replaceAll('--is-dragging', '--second');

// The 2.0 -> 3.0 selector mapping (used on the 2.0.0 fixture by the rename-equivalence tests). Order matters:
// the longer __overlay forms go before the bare __overlay, and the old scrolling state (--is-active) is renamed to
// --is-scrolling before the old dragging state (--second) takes the name --is-active. Quoted and unquoted attribute
// values are both accepted.
export const renameFromV2 = (css) =>
    css
        .replaceAll('c--scrollbar-a__overlay__item', 'scrollbar__item')
        .replace(/c--scrollbar-a__overlay\[data-scrollbar-axis=(['"]?)([yx])\1\]/g, 'scrollbar__wrapper--$2')
        .replaceAll('c--scrollbar-a__overlay[data-scrollbar-page]', 'scrollbar__wrapper--page')
        .replaceAll('c--scrollbar-a__overlay', 'scrollbar__wrapper')
        .replaceAll('c--scrollbar-a--is-active', 'scrollbar--is-scrolling')
        .replaceAll('c--scrollbar-a--second', 'scrollbar--is-active')
        .replace(/\[data-scrollbar-style=(['"]?)thin\1\]/g, '.scrollbar--secondary')
        .replace(/\[data-scrollbar-style=(['"]?)rail\1\]/g, '.scrollbar--tertiary')
        .replaceAll('c--scrollbar-a', 'scrollbar');

// Specificity [a, b, c] of a selector (ids, classes/attributes/pseudo-classes, types). :is()/:not() count as their most
// specific argument, :where() as zero. Combinators and descendant relations just add up.
export const cmp = (p, q) => p[0] - q[0] || p[1] - q[1] || p[2] - q[2];
const maxSp = (list) => list.reduce((m, x) => (cmp(x, m) > 0 ? x : m));
export function specificity(sel) {
    const add = [0, 0, 0];
    let t = sel.replace(/:where\([^()]*\)/g, '');
    t = t.replace(/:(is|not)\(([^()]*)\)/g, (_, _fn, args) => {
        const sp = maxSp(args.split(',').map((a) => specificity(a.trim())));
        sp.forEach((n, i) => { add[i] += n; });
        return '';
    });
    t = t.replace(/\[[^\]]*\]/g, '.a').replace(/::?[\w-]+/g, (m) => (m === ':root' ? '.r' : m.startsWith('::') ? '*' : '.p'));
    const own = [(t.match(/#[\w-]+/g) || []).length, (t.match(/\.[\w-]+/g) || []).length, (t.match(/(^|[\s>+~])[a-z][\w-]*/gi) || []).length + (t.match(/\*/g) || []).length];
    return own.map((n, i) => n + add[i]);
}
