// The game's own foley, rendered to sfx/<name>_<variant>.f32 for the mixer (run from the work folder).
import { render, SR } from '../../src/foley.js';
import fs from 'fs';
fs.mkdirSync('sfx', { recursive: true });
const names = ['ui_click', 'ui_close', 'ui_open', 'coin', 'note', 'chord', 'hit', 'hit_heavy', 'swing', 'whoosh', 'boss_roar', 'fire', 'cold', 'holy', 'shadow', 'explode', 'thunder', 'crit', 'bell', 'levelup', 'mob_die', 'loot', 'loot_rare', 'heal', 'arcane_full', 'portal', 'thud', 'gate', 'block', 'critping', 'summon'];
for (const n of names) for (let v = 0; v < 2; v++) {
  const x = render(n, v); if (!x) { console.log('none', n); continue; }
  fs.writeFileSync(`sfx/${n}_${v}.f32`, Buffer.from(x.buffer, x.byteOffset, x.byteLength));
}
console.log('SR', SR);
