// Pure: turns the selection (blocks, theme, format) into the text the Styling panel shows.
const countLines = (text) => text.split('\n').filter((l) => l.trim()).length;

export const FORMATS = [
    ['scss-partial', 'SCSS partial', '@use and @include, one line per block'],
    ['scss-nested', 'Nested SCSS', 'Standalone nested BEM source, no import'],
    ['css-vars', 'CSS variables', 'Compiled CSS driven by --scrollbar-* variables'],
];

const VAR_KEYS = ['base-class', 'width', 'radius', 'thumb', 'thumb-hover', 'track', 'track-rail'];

function config(data, theme) {
    const values = { ...data.defaults, ...(theme ? data.themes.find((t) => t.name === theme)?.values : {}) };
    // Keep the class name quoted: the default comes back from Sass without quotes.
    return VAR_KEYS.map((k) => (k === 'base-class' ? `$${k}: '${values[k]}';` : `$${k}: ${values[k]};`));
}

export const themeHint = (name) => `Set data-scrollbar-theme="${name}" on <html> (page mode) or on the container or an ancestor to apply the theme.`;

export function assemble({ selected, theme = null, format, data }) {
    const blocks = data.blocks.filter((b) => b.required || selected.includes(b.id));
    let text;
    if (format === 'scss-partial') {
        const w = theme ? ` with ($theme: ${theme})` : '';
        text = [`@use '@andresclua/scrollbar/scss' as sb${w};`, '', ...blocks.map((b) => b.call)].join('\n');
    } else if (format === 'scss-nested') {
        const vars = config(data, theme);
        // Blocks that take the $fixed argument read it as a plain variable in the standalone text.
        if (blocks.some((b) => /\$fixed\b/.test(b.source))) {
            vars.push('$fixed: false; // true: apply without the [data-scrollbar-style] attribute');
        }
        text = [`// Configuration${theme ? ` (theme: ${theme})` : ''}`, ...vars, ...blocks.flatMap((b) => ['', `// ${b.label}`, b.source])].join('\n');
    } else {
        const t = theme ? data.themes.find((x) => x.name === theme) : null;
        const body = blocks.map((b) => b.cssVars).join('\n\n');
        // Theme width and radius: themes-vars only carries colors, so they get their own rule with the same selectors.
        const themeSize = t
            ? `:root[data-scrollbar-theme=${t.name}],\n[data-scrollbar-theme=${t.name}] {\n  --scrollbar-width: ${t.values.width};\n  --scrollbar-radius: ${t.values.radius};\n}`
            : null;
        const out = [data.rootVars, body, ...(t ? [t.vars, themeSize] : [])].join('\n\n');
        // Hint lines are derived from the text itself: which variables the rules read and which of them have no default.
        const used = [...new Set([...body.matchAll(/var\((--scrollbar-[\w-]+)/g)].map((m) => m[1]))];
        const rootDefined = new Set([...data.rootVars.matchAll(/(--scrollbar-[\w-]+):/g)].map((m) => m[1]));
        const fallback = used.filter((v) => !rootDefined.has(v));
        const hints = [`/* Variables read: ${used.join(', ')}.${fallback.length ? ` Without a default, with a fallback inside the rules: ${fallback.join(', ')}.` : ''} */`];
        if (used.includes('--scrollbar-width')) hints.push('/* The JS writes --scrollbar-width inline unless you pass width: null, so a CSS width only applies with width: null. */');
        // A theme in this format only sets variables under [data-scrollbar-theme]: it does nothing until the attribute is set.
        if (t) hints.push(`/* ${themeHint(t.name)} */`);
        text = [...hints, out].join('\n');
    }
    return { text, lines: countLines(text) };
}
