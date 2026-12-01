import Scrollbar from '../../core/Scrollbar.js';
import { defineExample } from './registry.js';
import { mountHud } from '../hud.js';
import { MAP, renderSurvey, gridRef } from './support/survey-map.js';

const CODE = `import Scrollbar from '@andresclua/scrollbar';
import '@andresclua/scrollbar/style.css';

// <div class="map c--scrollbar-a">
//   <div class="c--scrollbar-a__content" tabindex="0">
//     <canvas width="2200" height="1500"></canvas>
//   </div>
// </div>
const readout = document.querySelector('.readout');

new Scrollbar({
  element: '.map',
  axis: 'both',
  style: 'pill',
  autoHide: true,
  onScroll: ({ x, y, progressX, progressY }) => {
    readout.textContent = \`x \${Math.round(x)} · y \${Math.round(y)} · \${Math.round(progressX * 100)}% / \${Math.round(progressY * 100)}%\`;
  },
});`;

defineExample({
    id: 'canvas-both',
    kicker: 'Two axes · axis both',
    title: 'Large canvas',
    description:
        'A 2200 × 1500 survey sheet drawn from a seeded generator, panned in both directions. Two tracks that never meet in the corner, hidden until you scroll or hover. Drag either thumb, use the wheel (shift or a trackpad for sideways) or focus the map and use the arrow keys.',
    options: ["axis: 'both'", 'autoHide: true', "style: 'pill'", 'onScroll'],
    code: CODE,
    mount(root) {
        root.classList.add('c--canvas-x');
        root.innerHTML = `
            <div class="c--canvas-x__frame">
                <div class="c--scrollbar-a c--canvas-x__viewport">
                    <div class="c--scrollbar-a__content c--canvas-x__content" tabindex="0" role="region" aria-label="Survey map of the Isles of Vell, ${MAP.width} by ${MAP.height} pixels. Use the arrow keys to pan.">
                        <div class="c--canvas-x__sheet"></div>
                    </div>
                </div>
            </div>
            <div class="c--canvas-x__bar">
                <p class="c--canvas-x__ref"><span>View centre</span> <b data-ref>A1</b></p>
                <div class="c--canvas-x__hud" data-hud></div>
            </div>`;
        const viewport = root.querySelector('.c--canvas-x__viewport');
        const content = root.querySelector('.c--canvas-x__content');
        const ref = root.querySelector('[data-ref]');
        const updateHud = mountHud(root.querySelector('[data-hud]'));
        const survey = renderSurvey(root.querySelector('.c--canvas-x__sheet'));
        root.dataset.canvasScale = survey.scale.toFixed(2);

        const show = (pos) => {
            updateHud(pos);
            ref.textContent = gridRef(pos.x + content.clientWidth / 2, pos.y + content.clientHeight / 2);
        };
        const read = () => {
            const mx = content.scrollWidth - content.clientWidth;
            const my = content.scrollHeight - content.clientHeight;
            show({
                x: content.scrollLeft, y: content.scrollTop,
                progressX: mx > 0 ? content.scrollLeft / mx : 0, progressY: my > 0 ? content.scrollTop / my : 0,
            });
        };

        const scrollbar = new Scrollbar({ element: viewport, axis: 'both', style: 'pill', autoHide: true, onScroll: show });
        // Inert on touch (no onScroll): feed the readout from the native scroll instead.
        const fallback = scrollbar.active ? null : read;
        if (fallback) content.addEventListener('scroll', fallback, { passive: true });

        // Open on the main island rather than the empty north-west corner.
        content.scrollLeft = 520;
        content.scrollTop = 300;
        read();

        return () => {
            if (fallback) content.removeEventListener('scroll', fallback);
            scrollbar.destroy();
            root.classList.remove('c--canvas-x');
            delete root.dataset.canvasScale;
            root.textContent = '';
        };
    },
});
