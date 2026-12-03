export const INSTALL = 'npm install @andresclua/scrollbar';

export const QUICKSTART = `import Scrollbar from '@andresclua/scrollbar';
import '@andresclua/scrollbar/style.css';

const scrollbar = new Scrollbar({
  element: '.js--scroll', // or 'body' for page mode
  mode: 'native',         // 'native' | 'css' | 'simulated'
  axis: 'y',
  style: 'secondary',
  autoHide: true,
  onScroll({ x, y, progressX, progressY }) {
    console.log(progressY);
  },
});`;

export const MARKUP = `<div class="js--scroll scrollbar" style="height: 320px">
  <div class="scrollbar__content">
    <!-- long content -->
  </div>
</div>`;
