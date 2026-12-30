// Player settings, remembered in this browser.
const KEY = 'field-settings';
/** volume: from 0, which is off, to 1. footFirst, rideFirst: whether the player looks through the character's eyes on foot, and with a cart, on a horse or in a vehicle. firstPerson: which of the two views is on now. */
export const settings = { sensitivity: 1, invert: false, volume: 1, footFirst: true, rideFirst: false, firstPerson: true };

try {
  const s = JSON.parse(localStorage.getItem(KEY)) || {};
  if (s.sensitivity >= 0.1 && s.sensitivity <= 3) settings.sensitivity = s.sensitivity;
  settings.invert = s.invert === true; settings.volume = s.volume >= 0 && s.volume <= 1 ? s.volume : s.sound === false ? 0 : 1;      // sound: it could only be switched off before
  settings.footFirst = s.footFirst !== false; settings.rideFirst = s.rideFirst === true;
} catch { /* storage can be unavailable: use the defaults */ }

export function saveSettings() { try { localStorage.setItem(KEY, JSON.stringify({ ...settings, firstPerson: undefined })); } catch { /* same */ } }

/** tune(sample): the volume was changed, sample when the player let go of the slider. */
export function bindSettings(touch, tune) {
  const $ = id => document.getElementById(id), sens = $('sens'), invert = $('invert'), volume = $('volume');
  const show = () => { $('sensout').textContent = settings.sensitivity.toFixed(2); $('volumeout').textContent = settings.volume ? `${Math.round(settings.volume * 100)}%` : 'Off'; };
  if (touch) $('senslabel').textContent = 'Look sensitivity';
  sens.value = settings.sensitivity; invert.checked = settings.invert; volume.value = settings.volume; show();
  sens.addEventListener('input', () => { settings.sensitivity = +sens.value; show(); saveSettings(); });
  volume.addEventListener('input', () => { settings.volume = +volume.value; show(); saveSettings(); tune(false); });
  volume.addEventListener('change', () => tune(true));
  invert.addEventListener('change', () => { settings.invert = invert.checked; saveSettings(); });
}
