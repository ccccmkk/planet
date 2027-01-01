// 바이옴마다 [땅, 바위]. 경계와 무늬는 look.js가 점마다 고른다
import { cfg } from './places.js';
export const COL = [['#7f964a', '#a3917c'], ['#87843f', '#9a8874'], ['#cf9a62', '#b87650'], ['#e6eaf0', '#8f9ab0'], ['#7d5a62', '#6a4a5a'], ['#e6c078', '#cf9a5a'], ['#8ea556', '#ab978c'], ['#6f8f5a', '#6a7a62'], ['#8f86b8', '#7a6aa8'],
  ['#c3c5d2', '#9698ae'], ['#9b9db2', '#7e8098'], ['#93c65e', '#d8a878'], ['#66505c', '#4a3a48'], ['#b05a4a', '#7e3c44'], ['#7a68b0', '#5c4a90'], ['#4aa59a', '#5a6aa8']];
export function colorOf(b, h, rock) { if (rock) return COL[b][1]; if (b >= 9) { if (cfg.sea === 'none') return COL[b][0]; if (cfg.sea === 'water') return h < -3.5 ? '#3f8f92' : h < -.2 ? '#c8cf9a' : h < 1.1 ? '#f2dca0' : COL[b][0]; if (cfg.sea === 'lava') return h < .5 ? '#3a2a34' : COL[b][0]; return h < .4 ? '#5a4478' : COL[b][0]; }
  if (h < -3.5) return '#3f8f92'; if (h < -.2) return b === 7 ? '#6f7a52' : '#b9b77c'; if (h < .4) return b === 7 ? '#7a7a4e' : '#eccd86'; return b === 4 && h > 16 && h < 26 ? '#8a4a44' : COL[b][0]; }
