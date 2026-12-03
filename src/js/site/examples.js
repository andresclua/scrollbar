import Scrollbar from '../core/Scrollbar.js';
import { mountExamples } from './examples/index.js';

new Scrollbar({ element: 'body', mode: 'native', style: 'secondary', autoHide: true });
mountExamples(document.querySelector('[data-examples]'));
