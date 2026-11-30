const DISPLAY_PREFERENCE_KEYS = ['highContrast', 'reducedMotion', 'largeText'];

export function displayPreferencesFromFormData(formData) {
  return Object.fromEntries(DISPLAY_PREFERENCE_KEYS.map(key => [key, formData.get(key) === 'on']));
}
