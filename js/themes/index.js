// Theme registry. To add a theme: write js/themes/<id>.js with the same
// mount / update / tick / unmount shape as turntable.js, add its CSS file,
// and list it here.
import turntable from './turntable.js';

export const THEMES = [
  { id: 'turntable', label: 'เครื่องเล่นแผ่นเสียง', hint: 'Turntable', css: 'css/themes/turntable.css', load: () => turntable },
  { id: 'cassette', label: 'เทปคาสเซ็ตต์', hint: 'Cassette', css: null, load: null, comingSoon: true },
];

export const DEFAULT_THEME = 'turntable';
