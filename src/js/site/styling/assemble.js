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
        const themeVars = theme ? data.themes.find((t) => t.name === theme)?.vars : null;
        text = [
            '/* Needs --scrollbar-thumb, --scrollbar-thumb-hover, --scrollbar-radius and --scrollbar-width defined (style.css or a theme). */',
            blocks.map((b) => b.cssVars).join('\n\n'),
            ...(themeVars ? ['', themeVars] : []),
        ].join('\n');
    }
    return { text, lines: countLines(text) };
}
