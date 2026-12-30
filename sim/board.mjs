// Clockwise, viewed from above. The local forward edge is Y (blank on DISPLAY16).
const directions = ['N','E','S','W'];
const delta = [[0,-1],[1,0],[0,1],[-1,0]];
const cells = new Map([['CONST8',4], ['ADD8',3], ['MUL8',3], ['SPLIT',3], ['DISPLAY16',3]]);

function neighbor(pos, side) {
  const [dx, dy] = delta[side];
  return String.fromCharCode(pos.charCodeAt(0) + dx) + (Number(pos[1]) + dy);
}

export function connect(board) {
  if (!Array.isArray(board?.tiles) || Object.keys(board).length !== 1) throw new Error('expected tiles');
  const edges = new Map();
  for (const tile of board.tiles) {
    if (!Array.isArray(tile) || cells.get(tile[1]) !== tile.length) throw new Error('bad tile');
    const [pos, kind, dir] = tile;
    if (typeof pos !== 'string' || !/^[A-D][1-3]$/.test(pos)) throw new Error('bad position');
    if (edges.has(pos)) throw new Error('occupied: ' + pos);
    const forward = directions.indexOf(dir);
    if (forward < 0) throw new Error('bad direction at ' + pos);
    const ports = Array(4).fill(null);
    if (kind !== 'DISPLAY16') ports[forward] = 'Y';
    if (kind !== 'CONST8') ports[(forward + 2) % 4] = 'A';
    if (kind === 'ADD8' || kind === 'MUL8') ports[(forward + 3) % 4] = 'B';
    if (kind === 'SPLIT') ports[(forward + 3) % 4] = 'Y';
    edges.set(pos, ports);
  }
  return board.tiles.map(([pos, kind, , value]) => {
    const inputs = {};
    edges.get(pos).forEach((port, side) => {
      if (!port) return;
      const other = neighbor(pos, side);
      const peer = edges.get(other)?.[(side + 2) % 4];
      if (!peer || (peer === 'Y') === (port === 'Y')) {
        throw new Error(pos + ' ' + directions[side] + ' ' + port + '-' + (peer ?? 'open') + ' at ' + other);
      }
      if (port !== 'Y') inputs[port] = other;
    });
    if (kind === 'CONST8') return [kind, pos, value];
    return inputs.B ? [kind, pos, inputs.A, inputs.B] : [kind, pos, inputs.A];
  });
}

export function layout({ tiles }) {
  const grid = new Map(tiles.map(([pos, kind, dir, value]) => {
    const symbol = kind === 'CONST8' ? String(value) : kind.slice(0, 3);
    return [pos, symbol + ' ' + '^>v<'[directions.indexOf(dir)]];
  }));
  const columns = [...'ABCD'];
  const row = values => values.map(v => v.padStart(7)).join(' ');
  return [' ' + row(columns), ...[1,2,3].map(i =>
    i + row(columns.map(col => grid.get(col + i) ?? '.')))].join('\n');
}
