// Skill page: what the skill does, its files (sizes computed from the bundled text), the install command and a zip download.
// All text goes in through textContent; nothing is parsed as markup.
import { renderSnippet } from './code.js';
import { SKILL_FILES, buildSkillZip } from './skill-zip.js';

export const GITHUB_SKILL_URL = 'https://github.com/andresclua/scrollbar/tree/main/skill';
export const ZIP_NAME = 'scrollbar-skill.zip';
export const INSTALL_CMD = 'mkdir -p .claude/skills/scrollbar && cp -R node_modules/@andresclua/scrollbar/skill/. .claude/skills/scrollbar/';

const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
};

// The workflow steps are the "### N. Title" headings of SKILL.md, so the page cannot drift from the skill.
export function workflowSteps(skillMd) {
    return [...String(skillMd).matchAll(/^###\s+(\d+)\.\s+(.+?)\s*$/gm)].map((m) => m[2]);
}

const formatSize = (bytes) => (bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`);
const byteLength = (text) => new TextEncoder().encode(text).length;

function section(title, id) {
    const s = el('section', 'c--section-a');
    s.setAttribute('aria-labelledby', id);
    const h = el('h2', 'c--section-a__title', title);
    h.id = id;
    s.append(h);
    return s;
}

export const REVOKE_DELAY = 4000;

export function mountSkillPage(root, files = SKILL_FILES) {
    if (!root) return () => {};
    root.textContent = '';
    const frag = document.createDocumentFragment();

    const what = section('What it does', 'skill-what-title');
    what.append(
        el('p', 'c--section-a__text', 'A skill for Claude Code. It sets up @andresclua/scrollbar in your project by asking you a few questions, one at a time, instead of guessing. It shows you the full proposal first and writes nothing until you approve it.')
    );
    const steps = el('ol', 'c--skill-a__steps');
    steps.dataset.skillSteps = '';
    const stepNames = workflowSteps(files['SKILL.md'] || '');
    stepNames.forEach((s, i) => steps.append(el('li', '', `${i + 1}. ${s}`)));
    if (stepNames.length) what.append(steps);
    else {
        const fb = el('p', 'c--section-a__text c--skill-a__steps-fallback', 'The workflow steps are described in ');
        fb.dataset.skillStepsFallback = '';
        const link = el('a', '', 'skill/SKILL.md on GitHub');
        link.href = `${GITHUB_SKILL_URL}/SKILL.md`.replace('/tree/', '/blob/');
        link.target = '_blank';
        link.rel = 'noopener';
        fb.append(link, '.');
        what.append(fb);
    }
    what.append(
        el('p', 'c--section-a__text', 'It reads the installed library version (dist/index.d.ts) before proposing anything, so the options it suggests match the version you have.')
    );
    frag.append(what);

    const filesSec = section('Files', 'skill-files-title');
    const list = el('ul', 'c--skill-a__files');
    list.dataset.skillFiles = '';
    for (const key of Object.keys(files).sort((a, b) => (a === 'SKILL.md' ? -1 : b === 'SKILL.md' ? 1 : a.localeCompare(b)))) {
        const li = el('li', 'c--skill-a__file');
        li.append(el('code', '', key), el('span', 'c--skill-a__size', formatSize(byteLength(files[key]))));
        list.append(li);
    }
    filesSec.append(list);
    frag.append(filesSec);

    const install = section('Install', 'skill-install-title');
    install.append(el('p', 'c--section-a__text', 'Copy the folder from the installed package into your project:'));
    const snippet = el('div', 'c--skill-a__snippet');
    renderSnippet(snippet, INSTALL_CMD, { lang: 'sh' });
    install.append(snippet);
    install.append(el('p', 'c--section-a__text', 'Re-running it updates the files in place. When you upgrade from an older version, delete the folder first if you want files that were removed to go away too.'));
    install.append(el('p', 'c--section-a__text', 'Or download the zip and unzip it inside .claude/skills/, which gives .claude/skills/scrollbar/SKILL.md.'));

    const button = el('button', 'c--btn-a c--skill-a__download', 'Download skill (.zip)');
    button.type = 'button';
    const status = el('p', 'c--skill-a__status');
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    const error = el('p', 'c--skill-a__error');
    error.dataset.skillError = '';
    error.hidden = true;
    status.dataset.skillStatus = '';
    const actions = el('div', 'c--skill-a__actions');
    actions.append(button);
    install.append(actions, status, error);
    frag.append(install);

    root.append(frag);

    const pending = new Set();
    const revokeNow = (u) => {
        if (!pending.delete(u)) return;
        try { URL.revokeObjectURL(u); } catch (e) { /* nothing to free */ }
    };
    const onClick = () => {
        error.hidden = true;
        error.textContent = '';
        status.textContent = '';
        let url;
        try {
            const blob = new Blob([buildSkillZip(files)], { type: 'application/zip' });
            url = URL.createObjectURL(blob);
            const u = url;
            pending.add(u);
            setTimeout(() => revokeNow(u), REVOKE_DELAY);
            const a = document.createElement('a');
            a.href = url;
            a.download = ZIP_NAME;
            a.hidden = true;
            document.body.append(a);
            try {
                a.click();
            } finally {
                a.remove();
            }
            status.textContent = `Download started: ${ZIP_NAME}`;
        } catch (e) {
            error.append('Could not build the zip in this browser. ');
            const link = el('a', '', 'Get the skill folder on GitHub');
            link.href = GITHUB_SKILL_URL;
            link.target = '_blank';
            link.rel = 'noopener';
            error.append(link, '.');
            error.hidden = false;
            if (url) revokeNow(url);
        }
    };
    button.addEventListener('click', onClick);

    let mounted = true;
    return () => {
        if (!mounted) return;
        mounted = false;
        button.removeEventListener('click', onClick);
        [...pending].forEach(revokeNow);
    };
}
