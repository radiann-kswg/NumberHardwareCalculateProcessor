import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { run } from './patch.mjs';
import './verify_board.mjs';
import './verify_faults.mjs';

const example = name => JSON.parse(readFileSync(new URL('../examples/' + name + '.json', import.meta.url)));
const simple = example('add');
assert.deepEqual(run(simple).get('out'), { word: 8, pathOV: false });

assert.deepEqual(run([...simple].reverse()).get('out'), { word: 8, pathOV: false });
const [a,b,add,out] = simple;
assert.throws(() => run([a, a, b, add, out]), /duplicate/);
assert.throws(() => run([a, add, out]), /missing/);
assert.throws(() => run([['ADD8','x','x','a'], a, ['DISPLAY16','d','x']]), /cycle/);
assert.throws(() => run([a, ['ADD8','x','a','a'], ['DISPLAY16','d','x']]), /fan-out/);
assert.throws(() => run([a, ['DISPLAY16','d','a'], ['DISPLAY16','e','d']]), /output/);
assert.throws(() => run([a,b,add]), /display/);
assert.throws(() => run([...simple, ['CONST8','spare',7]]), /unused/);
assert.throws(() => run([['CONST16','a',0x3c00], b, add, out]), /module/);
assert.throws(() => run([a, b, ['ADD8','sum','a'], out]), /ports/);
assert.throws(() => run([a, b, ['ADD8','sum','a','b','a'], out]), /ports/);
assert.throws(() => run([['CONST8','a',128], b, add, out]), RangeError);
assert.throws(() => run([a, b, ['ADD8','sum','a',null], out]), /missing/);
assert.throws(() => run([a, ['DISPLAY16','d','a'], ['ADD8','x','y','z'], ['ADD8','y','x','w'],
  ['CONST8','z',1], ['CONST8','w',2]]), /cycle/);

const left = run(example('left')), right = run(example('right'));
assert.equal(left.get('first').word, 0xff80);
assert.equal(right.get('first').word, 0);
assert.deepEqual(left.get('out'), { word: 127, pathOV: true });
assert.deepEqual(right.get('out'), { word: 127, pathOV: false });
const recovered = run(example('recover'));
assert.equal(recovered.get('last').ov, false);
assert.deepEqual(recovered.get('out'), { word: 0xff97, pathOV: true });

for (let x = -128; x <= 127; x++) {
  for (let y = -128; y <= 127; y++) {
    const sum = x + y;
    const result = run([['CONST8','a',x], ['CONST8','b',y], add, out]).get('out');
    assert.deepEqual(result, { word: ((sum + 384) % 256 - 128 + 65536) % 65536,
      pathOV: sum < -128 || sum > 127 });
  }
}
console.log('PASS: 65536 ADD8 paths, patch errors and two-stage examples');
