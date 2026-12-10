import type { Direction, EnemyBoss, GamePuzzle, Position } from '../types';
import { getDirection, getPositionDelta, validateNextStep } from './generator';

const directionNames: Record<Direction, string> = { UP: '上', RIGHT: '右', DOWN: '下', LEFT: '左' };
export const WEAK_ENTRY_BONUS = 1.25;

export function describeWeakEntry(direction: Direction) {
  return `從 Boss 的${directionNames[direction]}側畫入，傷害增加 25%。`;
}

export function hitsWeakEntry(puzzle: GamePuzzle, path: Position[]) {
  const previous = path.at(-2);
  const end = path.at(-1);
  return !!puzzle.weakEntry && !!previous && !!end &&
    end.r === puzzle.endPoint.r && end.c === puzzle.endPoint.c &&
    getDirection(end, previous) === puzzle.weakEntry;
}

function findEntryRoutes(puzzle: GamePuzzle, living: ReadonlySet<number>, firstOnly = false) {
  const routes = new Map<Direction, Position[]>();
  const directions = Object.keys(directionNames) as Direction[];
  const search = (path: Position[]) => {
    const tip = path[path.length - 1];
    if (puzzle.grid[tip.r][tip.c].isEnd) {
      const side = getDirection(tip, path[path.length - 2]);
      if (side && !routes.has(side)) routes.set(side, path);
      return;
    }
    for (const direction of directions) {
      if (firstOnly ? routes.size > 0 : routes.size === directions.length) break;
      const { dr, dc } = getPositionDelta(direction);
      const next = { r: tip.r + dr, c: tip.c + dc };
      if (path.some(p => p.r === next.r && p.c === next.c) ||
        !validateNextStep(tip, next, path, puzzle).valid) continue;
      search([...path, next]);
    }
  };
  for (const cell of puzzle.grid.flat()) {
    if (firstOnly && routes.size > 0) break;
    if (cell.isEnd || cell.frozen || cell.isObstacle || cell.heroId === undefined || !living.has(cell.heroId)) continue;
    search([cell]);
  }
  return routes;
}

export function prepareBossBoard(puzzle: GamePuzzle, boss: EnemyBoss, livingIds: number[], seal = false, frozenId?: number): GamePuzzle {
  if (!seal && frozenId === undefined && !boss.directionalWeakness) return puzzle;
  const living = new Set(livingIds);
  const grid = puzzle.grid.map(row => row.map(cell => ({
    ...cell, frozen: frozenId !== undefined && cell.heroId === frozenId,
  })));
  const board = { ...puzzle, grid, weakEntry: undefined };
  const candidates = seal ? grid.flat().filter(cell => !cell.isEnd && !cell.isObstacle && cell.heroId === undefined) : [];
  while (candidates.length) {
    const [cell] = candidates.splice(Math.floor(Math.random() * candidates.length), 1);
    cell.sealed = cell.isObstacle = true;
    if (findEntryRoutes(board, living, true).size) break;
    cell.sealed = cell.isObstacle = false;
  }
  let entries = findEntryRoutes(board, living, !boss.directionalWeakness);
  if (!entries.size) {
    for (const cell of grid.flat()) cell.frozen = false;
    entries = findEntryRoutes(board, living, !boss.directionalWeakness);
  }
  const sides = [...entries.keys()];
  const weakEntry = boss.directionalWeakness ? sides[Math.floor(Math.random() * sides.length)] : undefined;
  const first = board.solution[0];
  const start = first && grid[first.r][first.c];
  const validSolution = start?.heroId !== undefined && living.has(start.heroId) && !start.frozen &&
    board.solution.every((point, i, path) => i === 0 || validateNextStep(path[i - 1], point, path.slice(0, i), board).valid);
  return { ...board, weakEntry, solution: !validSolution && entries.size ? [...entries.values()][0] : board.solution };
}
