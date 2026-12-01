import { test, expect } from 'vitest';
import Scrollbar from '../src/js/core/Scrollbar.js';

test('exporta una clase', () => expect(typeof Scrollbar).toBe('function'));
