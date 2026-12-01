// The file shown in the code panel: a deploy-log viewer built on the library. Real, runnable usage.
export const FILE = 'src/deploy/log-viewer.js';

export const SOURCE = `import Scrollbar from '@andresclua/scrollbar';
import '@andresclua/scrollbar/style.css';

// A live deploy log: new lines stream in at the bottom, the reader can scroll back through history.
// Markup: <div class="log c--scrollbar-a"><pre class="c--scrollbar-a__content" tabindex="0"></pre></div>

const MAX_LINES = 2000;
const LINE_HEIGHT = 20;
const TOLERANCE = 2 * LINE_HEIGHT;

export function createLogViewer(element, { onLine } = {}) {
  const pre = element.querySelector('.c--scrollbar-a__content');
  let following = true;
  let lastY = 0;

  const scrollbar = new Scrollbar({
    element,
    axis: 'both', // long stack traces scroll sideways instead of wrapping
    style: 'rail',
    width: 6,
    autoHide: false,
    onScroll: ({ y }) => {
      const remaining = pre.scrollHeight - pre.clientHeight - y;
      if (remaining <= TOLERANCE) following = true;
      else if (y < lastY - 1) following = false;
      lastY = y;
      onLine?.(Math.floor(y / LINE_HEIGHT) + 1);
    },
  });

  function append(text, level = 'info') {
    const line = document.createElement('span');
    line.className = \`log__line log__line--\${level}\`;
    line.textContent = \`\${new Date().toISOString().slice(11, 19)}  \${level.toUpperCase().padEnd(5)}  \${text}\\n\`;
    pre.append(line);

    // Keep the DOM bounded: drop the oldest lines, and keep the reader's place if they are scrolled up.
    if (pre.childElementCount > MAX_LINES) {
      const before = pre.scrollHeight;
      pre.firstElementChild.remove();
      if (!following) pre.scrollTop -= before - pre.scrollHeight;
    }

    if (following) scrollbar.scrollTo({ y: pre.scrollHeight }, true);
  }

  function jumpTo(lineNumber) {
    following = false;
    scrollbar.scrollTo({ y: (lineNumber - 1) * LINE_HEIGHT, x: 0 }, true);
  }

  function follow() {
    following = true;
    scrollbar.scrollTo({ y: pre.scrollHeight }, true);
  }

  return {
    append,
    jumpTo,
    follow,
    clear() {
      pre.textContent = '';
      scrollbar.update(); // re-measure: the content just shrank to nothing
    },
    destroy() {
      scrollbar.destroy();
    },
  };
}

// Usage
const viewer = createLogViewer(document.querySelector('.log'), {
  onLine: (n) => { document.querySelector('.status__line').textContent = \`Ln \${n}\`; },
});

const source = new EventSource('/deploys/4821/stream');
source.addEventListener('message', (e) => {
  const { level, text } = JSON.parse(e.data);
  viewer.append(text, level);
});
source.addEventListener('error', () => {
  viewer.append('Stream closed by the server. Reload to reconnect, or open the full log in a new tab: /deploys/4821/log.txt', 'warn');
  source.close();
});

document.querySelector('.follow').addEventListener('click', () => viewer.follow());
document.querySelector('.top').addEventListener('click', () => viewer.jumpTo(1));
`;
