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
