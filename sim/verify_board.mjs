import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { run } from './patch.mjs';
import { connect, trace } from './board.mjs';

const load = name => JSON.parse(readFileSync(new URL('../examples/board-' + name + '.json', import.meta.url)));
const minimum = load('add');
assert.deepEqual(trace(minimum).links, ['A2.E.Y -> B2.W.A', 'B1.S.Y -> B2.N.B', 'B2.E.Y -> C2.W.A']);
for (const [a,b,word,ov,c] of [[3,5,8,false,false],[100,50,0xff96,true,false],[-1,1,0,false,true]]) {
  minimum.tiles[0][3] = a;
  minimum.tiles[1][3] = b;
  const values = run(connect(minimum));
  assert.deepEqual(values.get('C2'), { word, pathOV: ov });
  assert.equal(values.get('B2').c, c);
}
const route = load('route');
assert.deepEqual(run(connect(route)).get('D3'), { word: 0xff96, pathOV: true });
assert.equal(trace(route).links.length, 7);
route.tiles.find(row => row[0] === 'C2')[1] = 'LEFT';
assert.throws(() => connect(route), /open/);
// Independent geometry: enumerate the source and sink around a fixed center tile.
for (const [incoming, source, left, straight, right] of [
  ['N','B3','A2','B1','C2'], ['E','A2','B1','C2','B3'],
  ['S','B1','C2','B3','A2'], ['W','C2','B3','A2','B1']
]) {
  const facing = { A2: 'W', B1: 'N', C2: 'E', B3: 'S' };
  for (const [kind, sink] of [['LEFT',left], ['WIRE',straight], ['RIGHT',right]]) {
    const board = { tiles: [[source,'CONST8',incoming,-3], ['B2',kind,facing[sink]],
      [sink,'DISPLAY16',facing[sink]]] };
    assert.deepEqual(run(connect(board)).get(sink), { word: 0xfffd, pathOV: false });
    board.tiles[1][2] = facing[source];
    assert.throws(() => connect(board), /Y-Y/);
  }
}
const isolatedLoop = { tiles: [['A1','RIGHT','E'],['B1','RIGHT','S'],['B2','RIGHT','W'],
  ['A2','RIGHT','N'],['C3','CONST8','E',5],['D3','DISPLAY16','E']] };
assert.throws(() => run(connect(isolatedLoop)), /cycle/);
const left = load('left'), right = load('right');
assert.deepEqual(run(connect(left)).get('D3'), { word: 127, pathOV: true });
assert.deepEqual(run(connect(right)).get('C3'), { word: 127, pathOV: false });
assert.deepEqual(connect(right).find(row => row[1] === 'B2'), ['ADD8', 'B2', 'B1', 'C2']);
for (const [source, dir] of [['B1','S'], ['C2','W'], ['B3','N'], ['A2','E']]) {
  const board = { tiles: [[source,'CONST8',dir,-3], ['B2','DISPLAY16',dir]] };
  assert.equal(run(connect(board)).get('B2').word, 0xfffd);
}
assert.throws(() => connect({ tiles: [...left.tiles, left.tiles[0]] }), /occupied/);
assert.throws(() => connect({ tiles: left.tiles.slice(1) }), /B3/);
assert.throws(() => connect({ tiles: [['B2','CONST8','E',3], ['C2','CONST8','W',5]] }), /Y-Y/);
assert.throws(() => connect({ tiles: [['A1','CONST8','N',3]] }), /A1/);
assert.throws(() => connect({ tiles: [['E1','CONST8','S',3]] }), /position/);
assert.throws(() => connect({ tiles: [['A1','ADD8','NE']] }), /direction/);
assert.throws(() => connect({ tiles: [['B2','CONST8','E',1], ['C2','DISPLAY16','S']] }), /B2/);
assert.throws(() => connect({ tiles: [['B2','CONST8','E',1], ['C2','DISPLAY16','E','B2']] }), /tile/);
console.log('PASS: placement, rotation, missing or conflicting ports');
const pair = load('pair');
assert.deepEqual(trace(pair).links.filter(link => link.startsWith('C1.')).sort(),
  ['C1.S.Y2 -> C2.N.B', 'C1.W.Y1 -> B1.E.A']);
const both = run(connect(pair));
assert.deepEqual(both.get('A1'), { word: 8, pathOV: false });
assert.deepEqual(both.get('D2'), { word: 15, pathOV: false });
const links = connect(pair);
const sourceA = links.find(row => row[1] === 'A2');
const sourceB = links.find(row => row[1] === 'D1');
for (let a = -128; a < 128; a++) {
  for (let b = -128; b < 128; b++) {
    sourceA[2] = a;
    sourceB[2] = b;
    const signals = run(links);
    for (const [id, value] of [['A1', a + b], ['D2', a * b]]) {
      const wrapped = new Int8Array([value])[0];
      assert.deepEqual(signals.get(id), { word: wrapped & 65535, pathOV: value !== wrapped },
        id + ' for inputs ' + a + ', ' + b);
    }
  }
}
pair.tiles[0][3] = -1;
pair.tiles[1][3] = -128;
const boundary = run(connect(pair));
assert.deepEqual(boundary.get('D2'), { word: 0xff80, pathOV: true });
assert.equal(boundary.get('C2').full, 0x0080);
assert.deepEqual(boundary.get('A1'), { word: 127, pathOV: true });
const fork = run([['CONST8','a',100], ['CONST8','b',50], ['ADD8','sum','a','b'],
  ['SPLIT','s','sum'], ['DISPLAY16','d','s'], ['DISPLAY16','e','s']]);
for (const id of ['d','e']) assert.deepEqual(fork.get(id), { word: 0xff96, pathOV: true });
assert.throws(() => run([['CONST8','a',1],['SPLIT','s','a'],['DISPLAY16','d','s']]), /fan-out/);
console.log('PASS: 65536 simultaneous sum and product paths');
