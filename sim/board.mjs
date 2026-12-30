// Clockwise, viewed from above. The local forward edge is Y (blank on DISPLAY16).
const directions = ['N','E','S','W'];
const delta = [[0,-1],[1,0],[0,1],[-1,0]];
// Clockwise from the forward edge. LEFT and RIGHT describe travel into the bend.
const portsByKind = new Map([
  ['CONST8', ['Y']],
  ['ADD8', ['Y', null, 'A', 'B']],
  ['MUL8', ['Y', null, 'A', 'B']],
  ['SPLIT', ['Y1', null, 'A', 'Y2']],
  ['WIRE', ['Y', null, 'A']],
  ['LEFT', ['Y', null, null, 'A']],
  ['RIGHT', ['Y', 'A']],
  ['DISPLAY16', [null, null, 'A']]
]);

function neighbor(pos, side) {
  const [dx, dy] = delta[side];
  return String.fromCharCode(pos.charCodeAt(0) + dx) + (Number(pos[1]) + dy);
}

export function connect(board) {
  return trace(board).rows;
}

export function trace(board) {
  if (!Array.isArray(board?.tiles) || Object.keys(board).length !== 1) throw new Error('expected tiles');
  const edges = new Map();
  for (const tile of board.tiles) {
    if (!Array.isArray(tile) || !portsByKind.has(tile[1]) ||
        tile.length !== (tile[1] === 'CONST8' ? 4 : 3)) throw new Error('bad tile');
    const [pos, kind, dir] = tile;
    if (typeof pos !== 'string' || !/^[A-D][1-3]$/.test(pos)) throw new Error('bad position');
    if (edges.has(pos)) throw new Error('occupied: ' + pos);
    const forward = directions.indexOf(dir);
    if (forward < 0) throw new Error('bad direction at ' + pos);
    const ports = Array(4).fill(null);
    portsByKind.get(kind).forEach((port, offset) => {
      ports[(forward + offset) % 4] = port;
    });
    edges.set(pos, ports);
  }
  const links = [];
  const rows = board.tiles.map(([pos, kind, , value]) => {
    const inputs = {};
    edges.get(pos).forEach((port, side) => {
      if (!port) return;
      const other = neighbor(pos, side);
      const opposite = (side + 2) % 4;
      const peer = edges.get(other)?.[opposite];
      if (!peer || peer.startsWith('Y') === port.startsWith('Y')) {
        throw new Error(pos + ' ' + directions[side] + ' ' + port + '-' + (peer ?? 'open') + ' at ' + other);
      }
      if (port.startsWith('Y')) {
        links.push(`${pos}.${directions[side]}.${port} -> ${other}.${directions[opposite]}.${peer}`);
      } else {
        inputs[port] = other;
      }
    });
    if (kind === 'CONST8') return [kind, pos, value];
    return inputs.B ? [kind, pos, inputs.A, inputs.B] : [kind, pos, inputs.A];
  });
  return { rows, links };
}

export function layout({ tiles }) {
  const grid = new Map(tiles.map(([pos, kind, dir, value]) => {
    const symbol = kind === 'CONST8' ? String(value) : kind === 'DISPLAY16' ? 'OUT' : kind;
    return [pos, symbol + ' ' + '^>v<'[directions.indexOf(dir)]];
  }));
  const columns = [...'ABCD'];
  const row = values => values.map(v => v.padStart(7)).join(' ');
  return [' ' + row(columns), ...[1,2,3].map(i =>
    i + row(columns.map(col => grid.get(col + i) ?? '.')))].join('\n');
}
