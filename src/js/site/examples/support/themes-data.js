// Five product worlds for the themes example. A theme is only CSS custom properties on the demo root,
// plus the two options that are not colors (style, width). Colors stay null: the variables decide.

export const REQUIRED_VARS = [
    '--t-backdrop',
    '--t-panel',
    '--t-panel-border',
    '--t-blur',
    '--t-shadow',
    '--t-texture',
    '--t-radius',
    '--t-font',
    '--t-ink',
    '--t-ink-2',
    '--t-accent',
    '--t-line',
    '--t-glow',
    '--t-thumb-glow',
    '--scrollbar-thumb',
    '--scrollbar-thumb-hover',
    '--scrollbar-track',
    '--scrollbar-track-rail',
];

const SANS = "'Instrument Sans', ui-sans-serif, system-ui, sans-serif";
const MONO = "'JetBrains Mono', ui-monospace, Menlo, monospace";
const SERIF = "'Iowan Old Style', 'Palatino Linotype', Palatino, 'Book Antiqua', Georgia, serif";
const GRAIN =
    "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .32 0 0 0 0 .22 0 0 0 0 .1 0 0 0 .22 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

export const THEMES = [
    {
        id: 'light',
        label: 'Light',
        product: 'Ledger',
        style: 'primary',
        width: 8,
        vars: {
            '--t-backdrop': 'radial-gradient(#c3c9d3 1px, transparent 1.2px) 0 0 / 18px 18px, #eceff3',
            '--t-panel': '#ffffff',
            '--t-panel-border': '#d5dae2',
            '--t-blur': 'none',
            '--t-shadow': '0 1px 2px rgb(16 24 40 / 0.06), 0 18px 40px -18px rgb(16 24 40 / 0.28)',
            '--t-texture': 'none',
            '--t-radius': '12px',
            '--t-font': SANS,
            '--t-ink': '#101828',
            '--t-ink-2': '#4a5568',
            '--t-accent': '#2449c9',
            '--t-line': '#eaedf1',
            '--t-glow': 'none',
            '--t-thumb-glow': 'none',
            '--scrollbar-thumb': 'rgb(16 24 40 / 0.3)',
            '--scrollbar-thumb-hover': 'rgb(16 24 40 / 0.55)',
            '--scrollbar-track': 'transparent',
            '--scrollbar-track-rail': 'rgb(16 24 40 / 0.06)',
        },
    },
    {
        id: 'dark',
        label: 'Dark',
        product: 'Graphite',
        style: 'primary',
        width: 10,
        vars: {
            '--t-backdrop': 'linear-gradient(160deg, #1b1d21 0%, #0a0b0d 70%)',
            '--t-panel': '#16181b',
            '--t-panel-border': '#2b2e34',
            '--t-blur': 'none',
            '--t-shadow': '0 30px 60px -28px #000, inset 0 1px 0 rgb(255 255 255 / 0.04)',
            '--t-texture': 'none',
            '--t-radius': '10px',
            '--t-font': SANS,
            '--t-ink': '#ebe8e1',
            '--t-ink-2': '#a3a097',
            '--t-accent': '#f2a93b',
            '--t-line': '#24272c',
            '--t-glow': 'none',
            '--t-thumb-glow': 'none',
            '--scrollbar-thumb': 'rgb(242 169 59 / 0.5)',
            '--scrollbar-thumb-hover': 'rgb(242 169 59 / 0.85)',
            '--scrollbar-track': 'transparent',
            '--scrollbar-track-rail': 'rgb(255 255 255 / 0.05)',
        },
    },
    {
        id: 'neon',
        label: 'Neon',
        product: 'NIGHTSHIFT//OS',
        style: 'tertiary',
        width: 6,
        vars: {
            '--t-backdrop':
                'linear-gradient(rgb(255 47 178 / 0.09) 1px, transparent 1px) 0 0 / 100% 22px, linear-gradient(90deg, rgb(255 47 178 / 0.06) 1px, transparent 1px) 0 0 / 22px 100%, radial-gradient(ellipse at 50% 130%, #4a0d73 0%, #07030f 62%)',
            '--t-panel': 'rgb(9 4 20 / 0.92)',
            '--t-panel-border': 'rgb(255 47 178 / 0.7)',
            '--t-blur': 'none',
            '--t-shadow': '0 0 0 1px rgb(255 47 178 / 0.2), 0 0 46px -8px rgb(255 47 178 / 0.6)',
            '--t-texture': 'repeating-linear-gradient(0deg, rgb(255 255 255 / 0.025) 0 1px, transparent 1px 3px)',
            '--t-radius': '4px',
            '--t-font': MONO,
            '--t-ink': '#f7ecff',
            '--t-ink-2': '#bea6dc',
            '--t-accent': '#2ef2ff',
            '--t-line': 'rgb(255 47 178 / 0.2)',
            '--t-glow': '0 0 10px rgb(46 242 255 / 0.7)',
            '--t-thumb-glow': '0 0 10px #2ef2ff, 0 0 2px #ffffff',
            '--scrollbar-thumb': '#2ef2ff',
            '--scrollbar-thumb-hover': '#a6fbff',
            '--scrollbar-track': 'rgb(255 47 178 / 0.28)', // rail theme: --scrollbar-track wins over --scrollbar-track-rail
            '--scrollbar-track-rail': 'rgb(255 47 178 / 0.28)',
        },
    },
    {
        id: 'paper',
        label: 'Paper',
        product: 'The Weekly Gazette',
        style: 'secondary',
        width: 10,
        vars: {
            '--t-backdrop': 'repeating-linear-gradient(92deg, rgb(70 45 20 / 0.05) 0 2px, transparent 2px 9px), #b9a382',
            '--t-panel': '#f3ecdc',
            '--t-panel-border': '#cdbf9f',
            '--t-blur': 'none',
            '--t-shadow': '0 1px 0 #fffaf0 inset, 2px 3px 0 rgb(60 40 10 / 0.12), 0 24px 34px -22px rgb(60 40 10 / 0.6)',
            '--t-texture': GRAIN,
            '--t-radius': '2px',
            '--t-font': SERIF,
            '--t-ink': '#2a2017',
            '--t-ink-2': '#5f4f3c',
            '--t-accent': '#9c2f1b',
            '--t-line': '#d8c9a8',
            '--t-glow': 'none',
            '--t-thumb-glow': 'none',
            '--scrollbar-thumb': 'rgb(42 32 23 / 0.6)',
            '--scrollbar-thumb-hover': 'rgb(42 32 23 / 0.85)',
            '--scrollbar-track': 'rgb(42 32 23 / 0.08)',
            '--scrollbar-track-rail': 'rgb(42 32 23 / 0.12)',
        },
    },
    {
        id: 'glass',
        label: 'Glass',
        product: 'Aurora',
        style: 'primary',
        width: 12,
        vars: {
            '--t-backdrop':
                'radial-gradient(circle at 16% 24%, #ff7a59 0, transparent 34%), radial-gradient(circle at 84% 22%, #8a5cff 0, transparent 40%), radial-gradient(circle at 62% 100%, #00c2a8 0, transparent 42%), radial-gradient(circle at 8% 96%, #ffcf4a 0, transparent 26%), #1c1446',
            '--t-panel': 'rgb(24 16 70 / 0.34)',
            '--t-panel-border': 'rgb(255 255 255 / 0.32)',
            '--t-blur': 'blur(22px) saturate(150%)',
            '--t-shadow': 'inset 0 1px 0 rgb(255 255 255 / 0.35), 0 30px 60px -26px rgb(10 5 40 / 0.7)',
            '--t-texture': 'linear-gradient(135deg, rgb(255 255 255 / 0.14), transparent 45%)',
            '--t-radius': '22px',
            '--t-font': SANS,
            '--t-ink': '#ffffff',
            '--t-ink-2': 'rgb(255 255 255 / 0.8)',
            '--t-accent': '#ffe08a',
            '--t-line': 'rgb(255 255 255 / 0.16)',
            '--t-glow': 'none',
            '--t-thumb-glow': '0 0 0 1px rgb(255 255 255 / 0.25)',
            '--scrollbar-thumb': 'rgb(255 255 255 / 0.6)',
            '--scrollbar-thumb-hover': 'rgb(255 255 255 / 0.9)',
            '--scrollbar-track': 'rgb(255 255 255 / 0.12)',
            '--scrollbar-track-rail': 'rgb(255 255 255 / 0.12)',
        },
    },
];

/** Options for scrollbar.update(): the non-color part of a theme. Colors null = the CSS variables decide. */
export const themeOptions = (theme) => ({ style: theme.style, width: theme.width, thumbColor: null, trackColor: null });

/** Writes the theme's custom properties on the demo root. */
export function applyTheme(root, theme) {
    Object.entries(theme.vars).forEach(([k, v]) => root.style.setProperty(k, v));
    root.dataset.theme = theme.id;
}
