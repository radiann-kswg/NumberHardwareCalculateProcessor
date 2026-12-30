import { readFileSync } from 'node:fs';
import { run, decode } from './patch.mjs';
import { trace, layout } from './board.mjs';

const paths = process.argv.slice(2);
const receiver = paths[0] === '--window' ? 'window' : 'pull';
if (receiver === 'window') paths.shift();
let open;
if (paths[0] === '--open') {
  if (paths.length !== 4) {
    console.error('Usage: node sim/demo.mjs [--window] --open B2.A D0 examples/board-add.json');
    process.exit(1);
  }
  paths.shift();
  open = { at: paths.shift(), line: paths.shift() };
}
if (!paths.length) paths.push(...['board-add', 'board-left', 'board-right', 'recover', 'board-pair', 'board-route'].map(
  name => new URL('../examples/' + name + '.json', import.meta.url)));
const bit = flag => flag === undefined ? '-' : Number(flag);
for (const path of paths) {
  try {
    const spec = JSON.parse(readFileSync(path, 'utf8'));
    const { rows, links } = Array.isArray(spec) ? { rows: spec } : trace(spec);
    const signals = run(rows, open, receiver);
    console.log('\n' + (path.pathname ?? path).split(/[\\/]/).pop());
    if (receiver === 'window') console.log('RX window (settled)');
    if (open) console.log('OPEN', open.at, open.line);
    if (links) {
      console.log(layout(spec));
      console.log(links.join('\n'));
      for (const [kind, id, a, b] of rows) {
        if (kind === 'ADD8' || kind === 'MUL8') {
          console.log(id, '=', a, kind === 'ADD8' ? '+' : '*', b);
        }
      }
    }
    console.log('ID          Module     INT8  D[15:0]  C Z N OV pathOV');
    for (const [kind, id] of rows) {
      if (signals.get(id).err) {
        console.log(id.padEnd(11), kind.padEnd(10), ' ERR   (blank)');
        process.exitCode = 2;
        continue;
      }
      const { word, c, z, n, ov, pathOV, full } = signals.get(id);
      const hex = word.toString(16).toUpperCase().padStart(4, '0');
      const panel = kind === 'DISPLAY16'
        ? 'DEC ' + decode(word) + ' HEX ' + hex.slice(-2) + (pathOV ? ' OV' : ' OK') : '';
      console.log(id.padEnd(11), kind.padEnd(10), String(decode(word)).padStart(4),
        ' 0x' + hex + '  ', bit(c), bit(z), bit(n), bit(ov), '  ', bit(pathOV),
        full === undefined ? panel : 'full=0x' + full.toString(16).toUpperCase().padStart(4, '0'));
    }
  } catch (error) {
    console.error(String(path), 'ERR', error.message);
    process.exitCode = 1;
  }
}
