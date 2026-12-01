// Tiny code block: light syntax emphasis (no dependency) and a keyboard-accessible Copy button.
const TOKEN = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->)|('(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`)|\b(import|from|const|let|new|export|default|function|return|true|false|null)\b|(\b\d+(?:\.\d+)?\b)/g;
const CLASS = ['c--code-a__comment', 'c--code-a__string', 'c--code-a__keyword', 'c--code-a__number'];

function highlight(code, lang) {
    const frag = document.createDocumentFragment();
    if (lang === 'sh') {
        frag.append(code);
        return frag;
    }
    let last = 0;
    for (const m of code.matchAll(TOKEN)) {
        if (m.index > last) frag.append(code.slice(last, m.index));
        const i = m.slice(1).findIndex((g) => g !== undefined);
        const span = document.createElement('span');
        span.className = CLASS[i];
        span.textContent = m[0];
        frag.append(span);
        last = m.index + m[0].length;
    }
    if (last < code.length) frag.append(code.slice(last));
    return frag;
}

function selectText(node) {
    try {
        const range = document.createRange();
        range.selectNodeContents(node);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
    } catch (e) {
        /* selection unsupported: nothing more to do */
    }
}

export function renderSnippet(el, code, { lang = 'js' } = {}) {
    if (!el) return;
    el.textContent = '';
    el.classList.add('c--code-a');

    const pre = document.createElement('pre');
    pre.className = 'c--code-a__pre';
    const codeEl = document.createElement('code');
    codeEl.className = 'c--code-a__code';
    codeEl.append(highlight(code, lang));
    pre.append(codeEl);
    // Scrollable region must be focusable so keyboard users can reach long lines.
    pre.tabIndex = 0;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'c--code-a__copy';
    btn.textContent = 'Copy';
    let timer;
    const flash = (label) => {
        btn.textContent = label;
        clearTimeout(timer);
        timer = setTimeout(() => { btn.textContent = 'Copy'; }, 1600);
    };
    btn.addEventListener('click', () => {
        const fallback = () => {
            selectText(codeEl);
            flash('Press Ctrl+C');
        };
        try {
            Promise.resolve(navigator.clipboard.writeText(code)).then(() => flash('Copied'), fallback);
        } catch (e) {
            fallback();
        }
    });

    const live = document.createElement('span');
    live.className = 'c--code-a__status';
    live.setAttribute('role', 'status');
    // Mirror the button label for screen readers.
    new MutationObserver(() => { live.textContent = btn.textContent === 'Copy' ? '' : btn.textContent; })
        .observe(btn, { childList: true, characterData: true, subtree: true });

    el.append(pre, btn, live);
}
