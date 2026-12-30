// Player settings, remembered in this browser.
const KEY = 'field-settings';
/** footFirst, rideFirst: whether the player looks through the character's eyes on foot, and with a cart, on a horse or in a vehicle. firstPerson: which of the two views is on now. */
export const settings = { sensitivity: 1, invert: false, sound: true, footFirst: true, rideFirst: false, firstPerson: true };

try {
  const s = JSON.parse(localStorage.getItem(KEY)) || {};
  if (s.sensitivity >= 0.1 && s.sensitivity <= 3) settings.sensitivity = s.sensitivity;
  settings.invert = s.invert === true; settings.sound = s.sound !== false; settings.footFirst = s.footFirst !== false; settings.rideFirst = s.rideFirst === true;
} catch { /* storage can be unavailable: use the defaults */ }

export function saveSettings() { try { localStorage.setItem(KEY, JSON.stringify({ ...settings, firstPerson: undefined })); } catch { /* same */ } }

export function bindSettings(touch) {
  const $ = id => document.getElementById(id), sens = $('sens'), invert = $('invert'), sound = $('sound');
  const show = () => { $('sensout').textContent = settings.sensitivity.toFixed(2); };
  if (touch) $('senslabel').textContent = 'Look sensitivity';
  sens.value = settings.sensitivity; invert.checked = settings.invert; sound.checked = settings.sound; show();
  sens.addEventListener('input', () => { settings.sensitivity = +sens.value; show(); saveSettings(); });
  sound.addEventListener('change', () => { settings.sound = sound.checked; saveSettings(); });
  invert.addEventListener('change', () => { settings.invert = invert.checked; saveSettings(); });
}
