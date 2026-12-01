import Scrollbar from '../../core/Scrollbar.js';
import { defineExample } from './registry.js';
import { shouldStick, nextFollowing, unreadLabel, afterTrim } from './support/chat-thread.js';
import { PEOPLE, HISTORY, INCOMING } from './support/chat-script.js';

const CODE = `import Scrollbar from '@andresclua/scrollbar';
import '@andresclua/scrollbar/style.css';

const thread = document.querySelector('.thread'); // .c--scrollbar-a
const list = thread.querySelector('.c--scrollbar-a__content');
const jump = document.querySelector('.jump'); // <button hidden>
const status = document.querySelector('.unread'); // role="status"
let following = true;
let lastY = 0;
let unread = 0;

// Near the bottom means "following": a pixel tolerance, or progressY when the distance is unknown.
const shouldStick = ({ progressY, remaining, tolerance }) =>
  Number.isFinite(remaining) ? remaining <= tolerance : progressY >= 0.98;

const scrollbar = new Scrollbar({
  element: thread,
  style: 'pill',
  autoHide: true,
  onScroll: ({ y, progressY }) => {
    const remaining = list.scrollHeight - list.clientHeight - y;
    const atBottom = shouldStick({ progressY, remaining, tolerance: 24 });
    if (atBottom) following = true;
    else if (y < lastY - 1) following = false; // the reader scrolled up
    lastY = y;
    if (atBottom) setUnread(0);
  },
});

function setUnread(n) {
  unread = n;
  jump.hidden = n === 0;
  jump.textContent = status.textContent = n ? \`\${n} new message\${n === 1 ? '' : 's'}\` : '';
}

function addMessage(node) {
  list.append(node);
  if (following) scrollbar.scrollTo({ y: list.scrollHeight }, true);
  else setUnread(unread + 1);
}

jump.addEventListener('click', () => {
  following = true;
  setUnread(0);
  scrollbar.scrollTo({ y: list.scrollHeight }, true);
});`;

const MAX_MESSAGES = 200;
const GAP = 3400; // ms between incoming messages
const TYPING = 1500; // ms the typing indicator shows before a message lands
const TOLERANCE = 24;

const ICON_DOWN = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false"><path d="M8 3v10M3.5 8.5 8 13l4.5-4.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const ICON_PAUSE = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false"><path class="c--chat-x__i-pause" d="M5.5 3.5v9M10.5 3.5v9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path class="c--chat-x__i-play" d="M5 3.2v9.6L12.5 8z" fill="currentColor"/></svg>';

const clock = (minutes) => {
    const m = ((minutes % 1440) + 1440) % 1440;
    return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

const node = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
};

// One message. Built with textContent: composer input is never parsed as HTML.
function messageNode(who, minutes, text, previous) {
    const p = PEOPLE[who];
    const cont = previous && previous.who === who && minutes - previous.minutes <= 5;
    const li = node('li', `c--chat-x__msg${who === 'you' ? ' c--chat-x__msg--own' : ''}${cont ? ' c--chat-x__msg--cont' : ''}`);
    const avatar = node('span', 'c--chat-x__avatar', p.initials);
    avatar.dataset.tone = p.tone;
    avatar.setAttribute('aria-hidden', 'true');
    const bubble = node('div', 'c--chat-x__bubble');
    const meta = node('p', `c--chat-x__meta${cont ? ' u--visually-hidden' : ''}`);
    const time = node('time', 'c--chat-x__time', clock(minutes));
    time.dateTime = clock(minutes);
    meta.append(node('b', 'c--chat-x__name', p.name), ' ', time);
    bubble.append(meta, node('p', 'c--chat-x__text', text));
    li.append(avatar, bubble);
    return li;
}

function markup(ids) {
    const faces = ['ines', 'tomas', 'mai', 'kofi']
        .map((k) => `<span class="c--chat-x__avatar c--chat-x__avatar--sm" data-tone="${PEOPLE[k].tone}" title="${PEOPLE[k].name}, ${PEOPLE[k].role}">${PEOPLE[k].initials}</span>`)
        .join('');
    return `
        <div class="c--chat-x__app">
            <header class="c--chat-x__head">
                <div class="c--chat-x__mark" aria-hidden="true">S</div>
                <div class="c--chat-x__channel">
                    <p class="c--chat-x__workspace">Saltmarsh Roasters</p>
                    <h3 class="c--chat-x__name-ch" id="${ids.title}"><span aria-hidden="true">#</span>roast-floor</h3>
                </div>
                <div class="c--chat-x__faces" role="img" aria-label="Members: Inés, Tomás, Mai, Kofi and you">${faces}</div>
                <button type="button" class="c--chat-x__pause" aria-pressed="false" data-pause>${ICON_PAUSE}<span>Pause incoming</span></button>
            </header>
            <div class="c--chat-x__main">
            <div class="c--chat-x__body">
                <div class="c--scrollbar-a c--chat-x__thread">
                    <div class="c--scrollbar-a__content c--chat-x__content" tabindex="0" role="region" aria-labelledby="${ids.title}" aria-describedby="${ids.hint}">
                        <p class="c--chat-x__day"><span>Today</span></p>
                        <ol class="c--chat-x__list" data-list></ol>
                    </div>
                </div>
                <button type="button" class="c--chat-x__jump" data-jump hidden>${ICON_DOWN}<span data-jump-label></span></button>
            </div>
            <p class="c--chat-x__typing" aria-hidden="true" data-typing><span class="c--chat-x__dots"><i></i><i></i><i></i></span> <span data-typing-who></span></p>
            <form class="c--chat-x__composer" data-composer>
                <label class="u--visually-hidden" for="${ids.input}">Message #roast-floor</label>
                <input class="c--chat-x__input" id="${ids.input}" type="text" autocomplete="off" maxlength="280" placeholder="Message #roast-floor" />
                <button type="submit" class="c--chat-x__send">Send</button>
            </form>
            </div>
            <aside class="c--chat-x__aside" aria-label="Pinned in #roast-floor">
                <p class="c--chat-x__aside-title">Pinned</p>
                <h4 class="c--chat-x__aside-head">Roast plan · Tue</h4>
                <ul class="c--chat-x__plan">
                    <li><span>Huila, washed</span><b>1 / 3</b></li>
                    <li><span>Guji, natural</span><b>0 / 2</b></li>
                    <li><span>House blend</span><b>0 / 6</b></li>
                    <li><span>Decaf, Swiss Water</span><b>bag</b></li>
                </ul>
                <h4 class="c--chat-x__aside-head">Vans</h4>
                <ul class="c--chat-x__plan">
                    <li><span>10:00 · café, north</span><b>Van 2</b></li>
                    <li><span>12:30 · café, retail</span><b>Van 1</b></li>
                    <li><span>15:00 · wholesale</span><b>Van 2</b></li>
                </ul>
            </aside>
            <p class="u--visually-hidden" role="status" data-status></p>
            <p class="u--visually-hidden" id="${ids.hint}">Messages keep arriving. Scrolled to the bottom, the thread follows them; scrolled up, it stays put and a button counts the new ones.</p>
        </div>`;
}

defineExample({
    id: 'chat',
    kicker: 'Live content · scrollTo',
    title: 'Chat with auto-scroll',
    description:
        'A team thread where messages keep landing. At the bottom, each one eases into view with scrollTo({ y }, true). Scroll up to read and the thread stays put; a button counts what arrived and takes you back down. onScroll decides which of the two is happening.',
    options: ["style: 'pill'", 'autoHide: true', 'onScroll', 'scrollTo({ y }, true)'],
    code: CODE,
    mount(root) {
        root.classList.add('c--chat-x');
        root.innerHTML = markup({ title: 'chat-x-title', input: 'chat-x-input', hint: 'chat-x-hint' });
        const thread = root.querySelector('.c--chat-x__thread');
        const content = root.querySelector('.c--chat-x__content');
        const list = root.querySelector('[data-list]');
        const jump = root.querySelector('[data-jump]');
        const jumpLabel = root.querySelector('[data-jump-label]');
        const status = root.querySelector('[data-status]');
        const typing = root.querySelector('[data-typing]');
        const typingWho = root.querySelector('[data-typing-who]');
        const pause = root.querySelector('[data-pause]');
        const composer = root.querySelector('[data-composer]');
        const input = composer.querySelector('input');

        let last = null; // { who, minutes } of the newest message, for grouping
        let minutes = 7 * 60;
        for (const [who, m, text] of HISTORY) {
            minutes = 7 * 60 + m;
            list.append(messageNode(who, minutes, text, last));
            last = { who, minutes };
        }

        let following = true;
        let lastY = 0;
        let unread = 0;
        let paused = false;
        let visible = false;
        let cursor = 0;
        let timer = null;

        const remaining = () => content.scrollHeight - content.clientHeight - content.scrollTop;

        const setUnread = (n) => {
            unread = n;
            const label = unreadLabel(n);
            jump.hidden = n === 0;
            jumpLabel.textContent = label;
            status.textContent = label;
        };

        const onPosition = ({ y, progressY }) => {
            const atBottom = shouldStick({ progressY, remaining: remaining(), tolerance: TOLERANCE });
            following = nextFollowing({ following, atBottom, y, lastY });
            lastY = y;
            if (atBottom && unread) setUnread(0);
        };

        const scrollbar = new Scrollbar({ element: thread, style: 'pill', autoHide: true, onScroll: onPosition });
        // Inert on touch (no onScroll, no scrollTo): read the native scroll and scroll natively instead.
        const fallback = scrollbar.active ? null : () => onPosition({ y: content.scrollTop, progressY: 0 });
        if (fallback) content.addEventListener('scroll', fallback, { passive: true });

        const toBottom = (smooth) => {
            if (scrollbar.active) scrollbar.scrollTo({ y: content.scrollHeight }, smooth);
            else content.scrollTop = content.scrollHeight;
        };

        // Keep the thread bounded. Removing old messages must not move what is on screen, nor read as scrolling up.
        const trim = () => {
            const extra = list.children.length - MAX_MESSAGES;
            if (extra <= 0) return;
            const before = content.scrollHeight;
            const y = content.scrollTop; // read before the removal: the browser may clamp it
            for (let i = 0; i < extra; i++) list.firstElementChild.remove();
            const next = afterTrim({ following, removedHeight: before - content.scrollHeight, y, lastY });
            // An instant scrollTo also ends an ease in flight cleanly; post() then eases on to the new bottom from here.
            if (scrollbar.active) scrollbar.scrollTo({ y: next.y }, false);
            else content.scrollTop = next.y;
            lastY = next.lastY;
        };

        const post = (who, text) => {
            minutes += who === 'you' ? 1 : 1 + (cursor % 3);
            const li = messageNode(who, minutes, text, last);
            last = { who, minutes };
            list.append(li);
            trim();
            if (who === 'you') following = true;
            if (following) toBottom(true);
            else setUnread(unread + 1);
        };

        const stop = () => {
            clearTimeout(timer);
            timer = null;
            typing.classList.remove('c--chat-x__typing--on');
        };

        // Typing indicator, then the message, then wait. Runs only while visible and not paused.
        const schedule = () => {
            stop();
            if (paused || !visible) return;
            timer = setTimeout(() => {
                const [who, text] = INCOMING[cursor % INCOMING.length];
                typingWho.textContent = `${PEOPLE[who].name.split(' ')[0]} is typing`;
                typing.classList.add('c--chat-x__typing--on');
                timer = setTimeout(() => {
                    typing.classList.remove('c--chat-x__typing--on');
                    cursor++;
                    post(who, text);
                    schedule();
                }, TYPING);
            }, GAP - TYPING);
        };

        const onPause = () => {
            paused = !paused;
            pause.setAttribute('aria-pressed', String(paused));
            schedule();
        };

        const onJump = () => {
            following = true;
            setUnread(0);
            toBottom(true);
            // The button hides itself: keep focus in the thread rather than dropping it to the page.
            content.focus({ preventScroll: true });
        };

        const onSubmit = (e) => {
            e.preventDefault();
            const text = input.value.trim();
            if (!text) return;
            input.value = '';
            post('you', text);
        };

        const io = typeof IntersectionObserver !== 'undefined'
            ? new IntersectionObserver(([entry]) => {
                visible = entry.isIntersecting;
                schedule();
            })
            : null;
        if (io) io.observe(root);
        else {
            visible = true;
            schedule();
        }

        pause.addEventListener('click', onPause);
        jump.addEventListener('click', onJump);
        composer.addEventListener('submit', onSubmit);

        content.scrollTop = content.scrollHeight;
        lastY = content.scrollTop;

        let done = false;
        return () => {
            if (done) return;
            done = true;
            stop();
            if (io) io.disconnect();
            if (fallback) content.removeEventListener('scroll', fallback);
            pause.removeEventListener('click', onPause);
            jump.removeEventListener('click', onJump);
            composer.removeEventListener('submit', onSubmit);
            scrollbar.destroy();
            root.classList.remove('c--chat-x');
            root.textContent = '';
        };
    },
});
