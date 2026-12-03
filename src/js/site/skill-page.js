import Scrollbar from '../core/Scrollbar.js';
import { mountSkillPage } from './skill.js';

new Scrollbar({ element: 'body', mode: 'native', style: 'secondary', autoHide: true });
mountSkillPage(document.querySelector('[data-skill-mount]'));
