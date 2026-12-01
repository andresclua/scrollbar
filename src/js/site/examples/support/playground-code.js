// Pure: the constructor call for a set of options, listing only what differs from the library defaults.
import defaults from '../../../core/defaults.js';

const ORDER = Object.keys(defaults);

const literal = (v) => {
    if (v === null) return 'null';
    if (typeof v === 'string') return `'${v.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
    return String(v);
};

// Options that only matter alongside another one.
const irrelevant = (key, o) =>
    (key === 'lerp' && o.mode !== 'simulated') || (key === 'autoHideDelay' && o.autoHide !== true);

/**
 * Snippet for `new Scrollbar({...})`: element first, then changed options in defaults.js order, then unknown keys
 * alphabetically. Defaults, undefined values, callbacks and options that have no effect with the rest are left out.
 */
export function buildCode(options = {}) {
    const o = options || {};
    const element = typeof o.element === 'string' ? o.element : '.preview';
    const extra = Object.keys(o).filter((k) => k !== 'element' && !ORDER.includes(k)).sort();
    const lines = [`element: ${literal(element)}`];
    for (const key of [...ORDER, ...extra]) {
        const v = o[key];
        if (v === undefined || typeof v === 'function') continue;
        if (key in defaults && Object.is(v, defaults[key])) continue;
        if (irrelevant(key, o)) continue;
        lines.push(`${key}: ${literal(v)}`);
    }
    return [
        "import Scrollbar from '@andresclua/scrollbar';",
        "import '@andresclua/scrollbar/style.css';",
        '',
        'const scrollbar = new Scrollbar({',
        ...lines.map((l) => `  ${l},`),
        '});',
        '',
        '// Later changes go through scrollbar.update({ ... }) on this same instance.',
    ].join('\n');
}
