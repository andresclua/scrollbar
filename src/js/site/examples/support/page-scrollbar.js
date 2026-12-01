// The style each theme recommends (applied from JS with update({ style })). Mirrors the 'style' key of scss/_theme-data.scss;
// tests/site/page-scrollbar.test.js compiles that map and fails if this table drifts.
export const THEME_STYLES = {
    light: 'pill',
    dark: 'pill',
    neon: 'rail',
    paper: 'thin',
    glass: 'pill',
};

/** 'pill' | 'thin' | 'rail' for a known theme name, null for no theme or an unknown one. */
export function recommendedStyle(themeName) {
    return typeof themeName === 'string' && Object.hasOwn(THEME_STYLES, themeName) ? THEME_STYLES[themeName] : null;
}
