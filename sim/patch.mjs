import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { existsSync } from 'node:fs';

const local = process.env.BLUEPRINT_STRUCTURE_DIR;
const model = local ? pathToFileURL(resolve(local, 'model/gates.mjs')) :
  new URL('../structure/model/gates.mjs', import.meta.url);
if (local) console.error('Local Structure:', model.href);
if (!existsSync(model)) {
  throw new Error('Missing model/gates.mjs. Run git submodule update --init -- structure or check BLUEPRINT_STRUCTURE_DIR (README.md).');
}
const { encode, add8, mul8, decode } = await import(model);
const { lines, transmit, openLines, receive } = await import(new URL('link.mjs', model));
const { receiveWindow } = await import(new URL('window.mjs', model));
export { decode };

export function run(rows, open, receiver = 'pull') {
  if (receiver !== 'pull' && receiver !== 'window') throw new Error('unknown receiver');
  const ports = new Map([['CONST8', 3], ['ADD8', 4], ['MUL8', 4], ['SPLIT', 3],
    ['DISPLAY16', 3], ['WIRE', 3], ['LEFT', 3], ['RIGHT', 3]]);
  const nodes = new Map(), used = new Map(), visiting = new Set();
  if (!Array.isArray(rows)) throw new Error('expected module list');
  for (const row of rows) {
    if (!Array.isArray(row) || !ports.has(row[0])) throw new Error('unsupported module');
    const [kind, id] = row;
    if (row.length !== ports.get(kind)) throw new Error('wrong ports on ' + id);
    if (typeof id !== 'string' || !/^[A-Za-z][A-Za-z0-9_]*$/.test(id)) throw new Error('invalid ID');
    if (nodes.has(id)) throw new Error('duplicate ID: ' + id);
    nodes.set(id, row);
  }
  if (!rows.some(([kind]) => kind === 'DISPLAY16')) throw new Error('no display');
  for (const row of rows) {
    if (row[0] === 'CONST8') continue;
    for (const src of row.slice(2)) {
      if (!nodes.has(src)) throw new Error('missing input on ' + row[1]);
      if (nodes.get(src)[0] === 'DISPLAY16') throw new Error('display has no output');
      used.set(src, (used.get(src) ?? 0) + 1);
    }
  }

  const signals = new Map();
  const pin = open === undefined ? -1 : lines.indexOf(open?.line);
  if (open !== undefined && pin < 0) throw new Error('unknown open line');
  let injected = false;
  function input(src, at) {
    const frame = transmit(evaluate(src));
    const mask = at === open?.at ? 2 ** pin : 0;
    if (mask) injected = true;
    return receiver === 'window' ? receiveWindow(frame, mask) : receive(openLines(frame, mask));
  }

  function evaluate(id) {
    if (visiting.has(id)) throw new Error('cycle at ' + id);
    if (signals.has(id)) return signals.get(id);
    visiting.add(id);
    const [kind, , a, b] = nodes.get(id);
    if (kind === 'CONST8') {
      signals.set(id, { word: encode(a), pathOV: false });
    } else if (kind === 'ADD8' || kind === 'MUL8') {
      const x = input(a, id + '.A'), y = input(b, id + '.B');
      if (x.err || y.err) signals.set(id, { err: true });
      else {
        const result = (kind === 'ADD8' ? add8 : mul8)(x.word, y.word);
        signals.set(id, { ...result, pathOV: x.pathOV || y.pathOV || result.ov });
      }
    } else {
      signals.set(id, input(a, id + '.A'));
    }
    visiting.delete(id);
    return signals.get(id);
  }
  for (const id of nodes.keys()) evaluate(id);
  if (open !== undefined && !injected) throw new Error('unknown open input');
  for (const [kind, id] of rows) {
    if (kind === 'DISPLAY16') continue;
    if (!used.has(id)) throw new Error('unused output: ' + id);
    if (used.get(id) !== (kind === 'SPLIT' ? 2 : 1)) throw new Error('invalid fan-out: ' + id);
  }
  return signals;
}
