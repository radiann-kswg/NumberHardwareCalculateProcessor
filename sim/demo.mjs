import { readFileSync } from 'node:fs';
import { run, decode } from './patch.mjs';
import { connect, layout } from './board.mjs';

const paths = process.argv.slice(2);
if (!paths.length) paths.push(...['add', 'board-left', 'board-right', 'recover', 'board-pair'].map(
  name => new URL('../examples/' + name + '.json', import.meta.url)));
const bit = flag => flag === undefined ? '-' : Number(flag);
for (const path of paths) {
  try {
    const spec = JSON.parse(readFileSync(path, 'utf8'));
    const rows = Array.isArray(spec) ? spec : connect(spec);
    const signals = run(rows);
    console.log('\n' + (path.pathname ?? path).split(/[\\/]/).pop());
    if (!Array.isArray(spec)) {
      console.log(layout(spec));
      for (const [kind, id, a, b] of rows) {
        if (kind === 'ADD8') console.log(id + ' = ' + a + ' + ' + b);
        if (kind === 'MUL8') console.log(id + ' = ' + a + ' * ' + b);
        if (kind === 'SPLIT') console.log(id + ' <- ' + a + ' (two outputs)');
        if (kind === 'DISPLAY16') console.log(id + ' <- ' + a);
      }
    }
    console.log('ID          Module     INT8  D[15:0]  C Z N OV pathOV');
    for (const [kind, id] of rows) {
      const { word, c, z, n, ov, pathOV, full } = signals.get(id);
      const hex = word.toString(16).toUpperCase().padStart(4, '0');
      console.log(id.padEnd(11), kind.padEnd(10), String(decode(word)).padStart(4),
        ' 0x' + hex + '  ', bit(c), bit(z), bit(n), bit(ov), '  ', bit(pathOV),
        full === undefined ? '' : 'full=0x' + full.toString(16).toUpperCase().padStart(4, '0'));
    }
  } catch (error) {
    console.error(String(path), 'ERR', error.message);
    process.exitCode = 1;
  }
}
