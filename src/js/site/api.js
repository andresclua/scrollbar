import Scrollbar from '../core/Scrollbar.js';
import { renderSnippet } from './code.js';
import { MARKUP, QUICKSTART } from './snippets.js';
import { mountPlayground } from './examples/playground.js';
import stylingData from 'virtual:scrollbar-styling';
import { mountStylingPanel } from './styling/panel.js';
import { mountInstallGuide } from './install-guide.js';
import installGuide from '../../../skill/references/install.md?raw';

const SNIPPETS = { markup: MARKUP, quickstart: QUICKSTART };
document.querySelectorAll('[data-snippet]').forEach((el) => {
  renderSnippet(el, SNIPPETS[el.dataset.snippet], { lang: el.dataset.lang || 'js' });
});

new Scrollbar({ element: 'body', mode: 'native', style: 'secondary', autoHide: true });
mountPlayground(document.querySelector('[data-playground-mount]'));
mountStylingPanel(document.querySelector('[data-styling-mount]'), stylingData);
mountInstallGuide(document.querySelector('[data-install-mount]'), installGuide);
