import assert from 'node:assert/strict';
import test from 'node:test';
import { displayPreferencesFromFormData } from '../src/display-settings.js';

test('display preferences are saved as booleans from checked form inputs', () => {
  const formData = new FormData();
  formData.set('highContrast', 'on');
  formData.set('largeText', 'on');

  assert.deepEqual(displayPreferencesFromFormData(formData), {
    highContrast: true,
    reducedMotion: false,
    largeText: true
  });
});
