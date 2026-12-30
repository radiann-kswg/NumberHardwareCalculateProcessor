import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { connect } from './board.mjs';
import { run } from './patch.mjs';

const board = name => connect(JSON.parse(readFileSync(
  new URL('../examples/board-' + name + '.json', import.meta.url))));
const add = board('add'), pair = board('pair');
const error = { err: true };
assert.deepEqual(run(add, { at: 'B2.A', line: 'D0' }).get('C2'), error);
assert.deepEqual(run(add, { at: 'B2.A', line: 'D2' }).get('C2'), { word: 8, pathOV: false });
assert.deepEqual(run(add, { at: 'B2.A', line: 'D2' }, 'window').get('C2'), error);
assert.throws(() => run(add, undefined, 'unknown'), /receiver/);
assert.deepEqual(run(add, { at: 'C2.A', line: 'D3' }).get('C2'), error);
assert.throws(() => run(add, { at: 'C2.B', line: 'D0' }), /input/);
assert.throws(() => run(add, { at: 'B2.A', line: 'D16' }), /line/);
const branch = run(pair, { at: 'B1.B', line: 'D0' });
assert.deepEqual(branch.get('A1'), error);
assert.deepEqual(branch.get('D2'), { word: 15, pathOV: false });
const common = run(pair, { at: 'B2.A', line: 'D0' });
for (const id of ['A1', 'D2']) assert.deepEqual(common.get(id), error);
assert.deepEqual(run(board('route'), { at: 'C2.A', line: 'OV' }).get('D3'), error);
assert.deepEqual(run(board('left'), { at: 'C3.A', line: 'OV' }).get('D3'), error);

// Independent oracle: any changed signal invalidates exactly the reachable nodes.
let total = 0, blocked = 0;
for (const name of ['add', 'pair', 'route', 'left', 'right']) {
  const rows = board(name);
  const normal = run(rows);
  assert.deepEqual(run(rows, undefined, 'window'), normal);
  for (const [kind, id, ...sources] of rows) {
    if (kind === 'CONST8') continue;
    const downstream = new Set([id]);
    for (let size = 0; size !== downstream.size;) {
      size = downstream.size;
      for (const [type, dest, ...inputs] of rows) {
        if (type !== 'CONST8' && inputs.some(src => downstream.has(src))) downstream.add(dest);
      }
    }
    for (const [index, src] of sources.entries()) {
      const at = id + (index ? '.B' : '.A');
      const { word, pathOV } = normal.get(src);
      const p = ((word & 255).toString(2).split('1').length - 1 + Number(pathOV)) % 2;
      const levels = [...word.toString(2).padStart(16, '0')].reverse().map(Number);
      levels.push(Number(pathOV), p, 1);
      for (const [i, level] of levels.entries()) {
        const line = i < 16 ? 'D' + i : ['OV', 'P', 'OK'][i - 16];
        const changed = level !== Number(i >= 8 && i < 16);
        const actual = run(rows, { at, line });
        const monitored = run(rows, { at, line }, 'window');
        for (const [target, signal] of normal) {
          assert.deepEqual(monitored.get(target), downstream.has(target) ? error : signal,
            ['window', name, at, line, target].join(' '));
          assert.deepEqual(actual.get(target), changed && downstream.has(target) ? error : signal,
            [name, at, line, target].join(' '));
        }
        blocked += changed;
        total++;
      }
    }
  }
}
assert.equal(total, (3 + 8 + 7 + 5 + 5) * 19);
assert.equal(blocked, 316);
console.log('PASS:', total, 'board opens, blocked: pull', blocked, 'window', total);
