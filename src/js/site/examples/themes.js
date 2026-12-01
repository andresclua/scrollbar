import Scrollbar from '../../core/Scrollbar.js';
import { defineExample } from './registry.js';
import { THEMES, themeOptions, applyTheme } from './support/themes-data.js';

const CODE = `import Scrollbar from '@andresclua/scrollbar';
import '@andresclua/scrollbar/style.css';

// A theme is CSS variables on the demo root, plus the two non-color options.
const themes = {
  neon: { style: 'rail', width: 6, vars: { '--panel': '#09041a', '--scrollbar-thumb': '#2ef2ff', '--scrollbar-track-rail': 'rgb(255 47 178 / .28)' } },
  paper: { style: 'thin', width: 10, vars: { '--panel': '#f3ecdc', '--scrollbar-thumb': 'rgb(42 32 23 / .6)', '--scrollbar-track': 'rgb(42 32 23 / .08)' } },
};

const demo = document.querySelector('.demo');
const scrollbar = new Scrollbar({
  element: demo.querySelector('.c--scrollbar-a'),
  thumbColor: null, // null: the CSS variables decide the colors
  trackColor: null,
});

function setTheme(name) {
  const { style, width, vars } = themes[name];
  Object.entries(vars).forEach(([k, v]) => demo.style.setProperty(k, v));
  scrollbar.update({ style, width }); // --scrollbar-width is set inline by JS, so width goes through the option
}

document.querySelectorAll('input[name="theme"]').forEach((input) => {
  input.addEventListener('change', () => setTheme(input.value));
});
setTheme('neon');`;

// A believable changelog, newest first.
const LOG = [
    ['4.12.0', 'Nov 24', 'Added', 'Offline drafts sync when the connection returns, oldest first.'],
    ['4.12.0', 'Nov 24', 'Fixed', 'Pasting a table from a spreadsheet no longer drops the last column.'],
    ['4.11.2', 'Nov 10', 'Fixed', 'Search results kept the old title after a rename until reload.'],
    ['4.11.1', 'Nov 03', 'Changed', 'Shared links now expire after 30 days unless pinned.'],
    ['4.11.0', 'Oct 27', 'Added', 'Keyboard shortcut sheet: press ? anywhere.'],
    ['4.11.0', 'Oct 27', 'Added', 'Export a folder as one Markdown file with relative links.'],
    ['4.10.3', 'Oct 14', 'Fixed', 'Two-finger scroll on the timeline jumped a day on some trackpads.'],
    ['4.10.2', 'Oct 06', 'Security', 'Session tokens rotate on password change across all devices.'],
    ['4.10.0', 'Sep 29', 'Added', 'Reminders can repeat on the last weekday of the month.'],
    ['4.10.0', 'Sep 29', 'Changed', 'Sidebar remembers collapsed sections per workspace.'],
    ['4.9.4', 'Sep 15', 'Fixed', 'Dark mode images lost their transparent background in exports.'],
    ['4.9.2', 'Sep 02', 'Fixed', 'Undo after a drag between columns restored the wrong order.'],
    ['4.9.0', 'Aug 25', 'Added', 'Templates gallery with twelve starter layouts.'],
    ['4.9.0', 'Aug 25', 'Removed', 'The legacy sync engine, retired after two release cycles.'],
    ['4.8.1', 'Aug 11', 'Fixed', 'Mentions autocomplete ignored accented names.'],
    ['4.8.0', 'Jul 28', 'Changed', 'Faster cold start: 38% less work before the first paint.'],
    ['4.7.3', 'Jul 14', 'Fixed', 'Printing a long note cut the final page in half.'],
    ['4.7.0', 'Jun 30', 'Added', 'Read-only guests can comment on a highlighted passage.'],
    ['4.6.2', 'Jun 16', 'Security', 'Attachments are scanned before they are shared publicly.'],
    ['4.6.0', 'Jun 02', 'Added', 'Calendar view for any list with a date field.'],
    ['4.5.1', 'May 19', 'Fixed', 'Time zones east of UTC+12 showed reminders a day late.'],
    ['4.5.0', 'May 05', 'Changed', 'New icon set, drawn on a 20px grid.'],
    ['4.4.0', 'Apr 21', 'Added', 'Archive instead of delete, with a 90-day restore window.'],
    ['4.3.2', 'Apr 07', 'Fixed', 'The editor lost focus after closing the emoji picker.'],
    ['4.3.0', 'Mar 24', 'Added', 'Split view: two notes side by side.'],
    ['4.2.0', 'Mar 10', 'Changed', 'Workspace switcher moved to the top of the sidebar.'],
];

function markup() {
    const radios = THEMES.map((t, i) => `
        <label class="c--themes-x__option">
            <input type="radio" name="themes-x-theme" value="${t.id}"${i === 0 ? ' checked' : ''} />
            <span class="c--themes-x__swatch" style="background:${t.vars['--t-panel']};border-color:${t.vars['--t-accent']}" aria-hidden="true"><i style="background:${t.vars['--scrollbar-thumb']}"></i></span>
            <span>${t.label}</span>
        </label>`).join('');
    const rows = LOG.map(([v, date, kind, text]) => `
        <li class="c--themes-x__entry">
            <span class="c--themes-x__version">v${v}</span>
            <span class="c--themes-x__date">${date}</span>
            <span class="c--themes-x__kind" data-kind="${kind.toLowerCase()}">${kind}</span>
            <span class="c--themes-x__text">${text}</span>
        </li>`).join('');
    return `
        <fieldset class="c--themes-x__picker">
            <legend class="c--themes-x__legend">Theme</legend>
            <div class="c--themes-x__options">${radios}</div>
        </fieldset>
        <div class="c--themes-x__world">
            <section class="c--themes-x__panel" aria-labelledby="themes-x-product">
                <header class="c--themes-x__bar">
                    <span class="c--themes-x__dot" aria-hidden="true"></span>
                    <h3 class="c--themes-x__product" id="themes-x-product" data-product></h3>
                    <span class="c--themes-x__section">Changelog</span>
                </header>
                <div class="c--scrollbar-a c--themes-x__list">
                    <div class="c--scrollbar-a__content" tabindex="0" role="region" aria-label="Changelog entries">
                        <ol class="c--themes-x__entries">${rows}</ol>
                    </div>
                </div>
                <footer class="c--themes-x__readout"><code data-readout></code></footer>
            </section>
        </div>`;
}

defineExample({
    id: 'themes',
    kicker: 'Theming · CSS variables',
    title: 'Five themes',
    description:
        'One changelog, five product worlds. Switching theme only rewrites CSS custom properties on the demo root, including --scrollbar-thumb and --scrollbar-track, so thumbColor and trackColor stay null. update() changes the two things that are not colors: style and width.',
    options: ['thumbColor: null', 'trackColor: null', "update({ style, width })", '--scrollbar-thumb', '--scrollbar-track'],
    code: CODE,
    mount(root) {
        root.classList.add('c--themes-x');
        root.innerHTML = markup();
        const list = root.querySelector('.c--themes-x__list');
        const product = root.querySelector('[data-product]');
        const readout = root.querySelector('[data-readout]');
        const inputs = [...root.querySelectorAll('input[name="themes-x-theme"]')];

        const first = THEMES[0];
        const scrollbar = new Scrollbar({ element: list, ...themeOptions(first) });

        const set = (theme) => {
            applyTheme(root, theme);
            scrollbar.update(themeOptions(theme));
            product.textContent = theme.product;
            readout.textContent = `style: '${theme.style}' · width: ${theme.width} · thumbColor: null · trackColor: null`;
        };
        const onChange = (e) => set(THEMES.find((t) => t.id === e.target.value));
        inputs.forEach((i) => i.addEventListener('change', onChange));
        set(first);

        return () => {
            inputs.forEach((i) => i.removeEventListener('change', onChange));
            scrollbar.destroy();
            root.classList.remove('c--themes-x');
            root.removeAttribute('style');
            delete root.dataset.theme;
            root.textContent = '';
        };
    },
});
