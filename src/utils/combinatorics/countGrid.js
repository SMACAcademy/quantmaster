/**
 * Checks for the `countgrid` figure type (drawn by components/countGridFigure.js),
 * run by scripts/validate-data.js on every hand-written and generated figure.
 *
 *   { type: 'countgrid', cols, rows,
 *     style?: 'board' | 'streets',          board: a grid of squares (default);
 *                                            streets: a street map, a dot at every crossing
 *     checker?: true,                        shade alternate squares like a chessboard
 *     labels?: true,                         number the columns and rows (1 = left, 1 = top)
 *     rects?: [{ x, y, w, h, tone? }],       highlighted rectangles; x, y the lower-left
 *                                            corner; tone 'outline' (default) or 'shade'
 *     path?: [[x, y], …],                    a route along the lines, one unit right or up a step
 *     points?: [{ x, y, label, mark }] }     mark 'start' | 'end' | 'via' | 'blocked'
 *
 * Coordinates are crossings of the lines: x from 0 (left) to cols, y from 0
 * (bottom) to rows, so a street map's A is usually (0, 0) and B (cols, rows).
 */

export const COUNTGRID_MAX = 10;
const MARKS = ['start', 'end', 'via', 'blocked'];
const whole = (v) => Number.isInteger(v);

export function countGridProblems(figure) {
  const out = [];
  const { cols, rows } = figure;
  if (!whole(cols) || !whole(rows) || cols < 1 || rows < 1 || cols > COUNTGRID_MAX || rows > COUNTGRID_MAX) {
    return [`a countgrid needs whole cols and rows from 1 to ${COUNTGRID_MAX}`];
  }
  if (figure.style !== undefined && !['board', 'streets'].includes(figure.style)) out.push('countgrid style must be board or streets');
  if (figure.checker && figure.style === 'streets') out.push('a street map cannot be shaded like a chessboard');
  const inside = (x, y) => whole(x) && whole(y) && x >= 0 && y >= 0 && x <= cols && y <= rows;
  for (const [i, r] of (figure.rects || []).entries()) {
    if (![r.x, r.y, r.w, r.h].every(whole) || r.w < 1 || r.h < 1 || !inside(r.x, r.y) || !inside(r.x + r.w, r.y + r.h)) {
      out.push(`countgrid rectangle ${i + 1} must be whole squares inside the grid`);
    }
    if (r.tone !== undefined && !['outline', 'shade'].includes(r.tone)) out.push(`countgrid rectangle ${i + 1} tone must be outline or shade`);
  }
  const blocked = new Set((figure.points || []).filter((p) => p.mark === 'blocked').map((p) => `${p.x},${p.y}`));
  if (figure.path) {
    const path = figure.path;
    if (!Array.isArray(path) || path.length < 2 || !path.every((p) => Array.isArray(p) && p.length === 2 && inside(p[0], p[1]))) {
      out.push('a countgrid path needs at least two crossings inside the grid');
    } else {
      for (let i = 1; i < path.length; i++) {
        const dx = path[i][0] - path[i - 1][0];
        const dy = path[i][1] - path[i - 1][1];
        if (!((dx === 1 && dy === 0) || (dx === 0 && dy === 1))) {
          out.push('each step of a countgrid path goes one unit right or up');
          break;
        }
      }
      if (path.some(([x, y]) => blocked.has(`${x},${y}`))) out.push('the countgrid path runs through a blocked point');
    }
  }
  const seen = new Set();
  for (const p of figure.points || []) {
    if (!inside(p.x, p.y)) out.push(`countgrid point ${p.label || ''} must be a crossing inside the grid`.replace('  ', ' '));
    if (!MARKS.includes(p.mark)) out.push(`countgrid point mark must be one of ${MARKS.join(', ')}`);
    if (typeof p.label !== 'string' || p.label.length < 1 || p.label.length > 3) out.push('each countgrid point needs a short label (1 to 3 characters)');
    const key = `${p.x},${p.y}`;
    if (seen.has(key)) out.push('two countgrid points share a crossing');
    seen.add(key);
  }
  return out;
}
