/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Direction, Position, GridCell, Difficulty, GamePuzzle, Hero } from '../types';

function shuffle<T>(array: T[]): T[] {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function getDirection(from: Position, to: Position): Direction | null {
  const dr = to.r - from.r;
  const dc = to.c - from.c;
  if (dr === -1 && dc === 0) return 'UP';
  if (dr === 1 && dc === 0) return 'DOWN';
  if (dr === 0 && dc === -1) return 'LEFT';
  if (dr === 0 && dc === 1) return 'RIGHT';
  return null;
}

export function getPositionDelta(dir: Direction): { dr: number; dc: number } {
  switch (dir) {
    case 'UP': return { dr: -1, dc: 0 };
    case 'DOWN': return { dr: 1, dc: 0 };
    case 'LEFT': return { dr: 0, dc: -1 };
    case 'RIGHT': return { dr: 0, dc: 1 };
  }
}

function getNeighbors(pos: Position): Position[] {
  const neighbors: Position[] = [];
  const dirs = [
    { dr: -1, dc: 0 },
    { dr: 1, dc: 0 },
    { dr: 0, dc: -1 },
    { dr: 0, dc: 1 }
  ];
  for (const d of dirs) {
    const nr = pos.r + d.dr;
    const nc = pos.c + d.dc;
    if (nr >= 0 && nr < 4 && nc >= 0 && nc < 4) {
      neighbors.push({ r: nr, c: nc });
    }
  }
  return neighbors;
}

function solveDFS(
  curr: Position,
  visited: boolean[][],
  path: Position[],
  targetLen: number,
  limitAttempts: { count: number }
): Position[] | null {
  limitAttempts.count--;
  if (limitAttempts.count < 0) return null;

  if (path.length === targetLen) {
    return [...path];
  }

  const neighbors = getNeighbors(curr);
  const shuffled = shuffle(neighbors);

  for (const next of shuffled) {
    if (!visited[next.r][next.c]) {
      visited[next.r][next.c] = true;
      path.push(next);

      const res = solveDFS(next, visited, path, targetLen, limitAttempts);
      if (res) return res;

      path.pop();
      visited[next.r][next.c] = false;
    }
  }
  return null;
}

/**
 * Generates a valid path of specified length
 */
function findRandomPath(length: number): Position[] {
  const ROWS = 4;
  const COLS = 4;
  
  // Try up to 100 random starts
  for (let trial = 0; trial < 100; trial++) {
    const r = Math.floor(Math.random() * ROWS);
    const c = Math.floor(Math.random() * COLS);
    
    const visited = Array.from({ length: ROWS }, () => Array(COLS).fill(false));
    const path: Position[] = [{ r, c }];
    visited[r][c] = true;
    
    const limit = { count: 3000 };
    const res = solveDFS({ r, c }, visited, path, length, limit);
    if (res && res.length === length) {
      return res;
    }
  }

  // Fallback
  if (length > 8) {
    return findRandomPath(length - 1);
  }

  return [
    { r: 0, c: 0 }, { r: 0, c: 1 }, { r: 0, c: 2 }, { r: 0, c: 3 },
    { r: 1, c: 3 }, { r: 1, c: 2 }, { r: 1, c: 1 }, { r: 1, c: 0 }
  ].slice(0, length);
}

/**
 * Generate a complete modular battle puzzle
 */
export function generatePuzzle(difficulty: Difficulty, selectedHeroIds: number[] = [0, 1, 2, 3]): GamePuzzle {
  let targetLength = 12;
  let hasObstacles = false;
  let hasDirectionLimits = false;
  let hasSpecialCorridors = false;

  switch (difficulty) {
    case 'EASY':
      targetLength = 10;
      break;
    case 'MEDIUM':
      targetLength = 12;
      hasDirectionLimits = true;
      break;
    case 'HARD':
      targetLength = 13;
      hasObstacles = false;
      break;
    case 'EXPERT':
      targetLength = 14;
      hasObstacles = false;
      hasDirectionLimits = true;
      hasSpecialCorridors = true;
      break;
  }

  // 1. Generate path
  const path = findRandomPath(targetLength);
  const pathLen = path.length;
  
  const endPoint = path[pathLen - 1];

  // Create grid cells
  const grid: GridCell[][] = Array.from({ length: 4 }, (_, r) =>
    Array.from({ length: 4 }, (_, c) => ({
      r,
      c,
      isEnd: r === endPoint.r && c === endPoint.c,
      isObstacle: false,
    }))
  );

  // 2. Add Obstacles (disabled as requested)
  if (hasObstacles) {
    const pathSet = new Set(path.map(p => `${p.r},${p.c}`));
    // Limit to maximum 3 obstacles to fit 4 heroes comfortably
    let obstacleCount = 0;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const key = `${r},${c}`;
        if (!pathSet.has(key) && obstacleCount < 3) {
          grid[r][c].isObstacle = true;
          obstacleCount++;
        }
      }
    }
  }

  // Calculate actual walkable count (solution length)
  let walkableCount = 0;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (!grid[r][c].isObstacle) {
        walkableCount++;
      }
    }
  }

  // 3. Place exactly 4 Heroes on the board
  // We want to make sure the Heroes are positioned on walkable tiles,
  // preferably on the solution path so there's an assured ideal path from Hero indices to End!
  const heroIndices = [0, Math.floor(pathLen * 0.3), Math.floor(pathLen * 0.6), Math.floor(pathLen * 0.85)];
  // Make sure indices are distinct and none is the last node itself (the endPoint)
  const uniqueIndices = Array.from(new Set(heroIndices)).filter(idx => idx < pathLen - 1);
  
  // If we couldn't get 4 distinct points, we'll harvest other walkable nodes
  const walkablePool: Position[] = [];
  const pathSet = new Set(path.map(p => `${p.r},${p.c}`));
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (!grid[r][c].isObstacle && !grid[r][c].isEnd) {
        walkablePool.push({ r, c });
      }
    }
  }

  // Map chosen indices directly to walkable positions
  let heroPointsToAssign: Position[] = uniqueIndices.map(idx => path[idx]);
  
  // Fill up if we have fewer than 4 positions
  for (const pos of walkablePool) {
    if (heroPointsToAssign.length >= 4) break;
    if (!heroPointsToAssign.some(p => p.r === pos.r && p.c === pos.c)) {
      heroPointsToAssign.push(pos);
    }
  }

  // Guarantee exactly 4 points
  heroPointsToAssign = heroPointsToAssign.slice(0, 4);

  // Shuffle assignment of 4 Heroes
  const assignedHeroIds = shuffle(selectedHeroIds);
  const heroPoints: { [heroId: number]: Position } = {};

  assignedHeroIds.forEach((heroId, index) => {
    const pt = heroPointsToAssign[index];
    grid[pt.r][pt.c].heroId = heroId;
    heroPoints[heroId] = pt;
  });

  // 4. Add end entry direction restriction
  if (hasDirectionLimits && pathLen > 1) {
    const dir = getDirection(path[pathLen - 2], path[pathLen - 1]);
    if (dir) {
      grid[endPoint.r][endPoint.c].endDir = dir;
    }
  }

  // 5. Add Fixed Direction Corridors
  if (hasSpecialCorridors && pathLen > 4) {
    const midIndices: number[] = [];
    for (let i = 2; i < pathLen - 2; i++) {
      // Don't put a corridor inside a Hero node to keep UI readable
      const node = path[i];
      if (grid[node.r][node.c].heroId === undefined) {
        midIndices.push(i);
      }
    }
    
    const shuffledMid = shuffle(midIndices);
    const countToSet = Math.min(shuffledMid.length, 1);
    
    for (let i = 0; i < countToSet; i++) {
      const idx = shuffledMid[i];
      const prev = path[idx - 1];
      const curr = path[idx];
      const next = path[idx + 1];
      
      const prevDir = getDirection(curr, prev);
      const nextDir = getDirection(curr, next);
      if (prevDir && nextDir) {
        grid[curr.r][curr.c].allowedDirs = [prevDir, nextDir];
      }
    }
  }

  return {
    id: `puzzle_rpg_${difficulty}_${Date.now()}`,
    difficulty,
    grid,
    solution: path,
    walkableCount,
    heroPoints,
    endPoint,
  };
}

export function planNextRound(from: GamePuzzle, livingIds: number[], frozenId?: number) {
  const origins = livingIds.filter(id => from.heroPoints[id]);
  let best: { puzzle: GamePuzzle; routes: Record<number, Position[]>; moved: number } | undefined;
  for (let attempt = 0; attempt < 64; attempt++) {
    const puzzle = generatePuzzle(from.difficulty, livingIds);
    if (frozenId !== undefined) {
      const fixed = from.heroPoints[frozenId];
      const generated = puzzle.heroPoints[frozenId];
      if (!fixed || !generated || positionKey(puzzle.endPoint) === positionKey(fixed)) continue;
      const fixedTile = puzzle.grid[fixed.r][fixed.c];
      const originalTile = puzzle.grid[generated.r][generated.c];
      const displaced = fixedTile.heroId;
      originalTile.heroId = displaced;
      fixedTile.heroId = frozenId;
      puzzle.heroPoints[frozenId] = fixed;
      if (displaced !== undefined && displaced !== frozenId) puzzle.heroPoints[displaced] = generated;
    }
    const moved = origins.filter(id =>
      positionKey(from.heroPoints[id]) !== positionKey(puzzle.heroPoints[id]),
    ).length;
    if (best && moved <= best.moved) continue;
    const routes: Record<number, Position[]> = {};
    const reserved = new Set(Object.values(puzzle.heroPoints).map(positionKey));
    // Reserve every living hero's endpoints and the full route so movement can start together.
    origins.forEach(id => reserved.add(positionKey(from.heroPoints[id])));

    for (const id of origins) {
      const start = from.heroPoints[id];
      const goal = puzzle.heroPoints[id];
      const goalKey = positionKey(goal);
      if (origins.some(otherId => otherId !== id && positionKey(from.heroPoints[otherId]) === goalKey)) break;
      const visited = new Set(reserved);
      visited.delete(goalKey);
      visited.add(positionKey(start));
      const queue = [[start]];
      for (const route of queue) {
        const tip = route[route.length - 1];
        if (positionKey(tip) === goalKey) {
          routes[id] = route;
          route.forEach(point => reserved.add(positionKey(point)));
          break;
        }
        for (const next of getNeighbors(tip)) {
          const key = positionKey(next);
          if (visited.has(key) || puzzle.grid[next.r][next.c].isObstacle) continue;
          queue.push([...route, next]);
          visited.add(key);
        }
      }
      if (!routes[id]) break;
    }
    if (Object.keys(routes).length !== origins.length) continue;
    if (moved === origins.length) return { puzzle, routes };
    best = { puzzle, routes, moved };
  }
  if (best) return best;

  // Keep the solvable layout if none of the candidate rounds has disjoint routes.
  const heroPoints = Object.fromEntries(origins.map(id => [id, from.heroPoints[id]]));
  const grid = from.grid.map(row => row.map(cell => ({
    ...cell,
    heroId: cell.heroId !== undefined && !livingIds.includes(cell.heroId) ? undefined : cell.heroId,
    isObstacle: cell.isObstacle && !cell.sealed,
    sealed: undefined,
    frozen: undefined,
  })));
  return { puzzle: { ...from, heroPoints, grid }, routes: Object.fromEntries(origins.map(id => [id, [heroPoints[id]]])) };
}

function positionKey({ r, c }: Position) {
  return r * 4 + c;
}

/**
 * Validates drawing steps
 */
export function validateNextStep(
  from: Position,
  to: Position,
  currentPath: Position[],
  puzzle: GamePuzzle
): { valid: boolean; reason?: string } {
  const grid = puzzle.grid;

  if (to.r < 0 || to.r >= 4 || to.c < 0 || to.c >= 4) {
    return { valid: false, reason: '超出邊界 / OUT OF BOUNDS' };
  }

  const toCell = grid[to.r][to.c];
  const fromCell = grid[from.r][from.c];

  if (toCell.isObstacle) {
    return { valid: false, reason: '此處為障礙 / OBSTACLE' };
  }

  const dir = getDirection(from, to);
  if (!dir) {
    return { valid: false, reason: '非相鄰格子 / NOT ADJACENT' };
  }

  const isBacktrack = currentPath.length >= 2 && 
    currentPath[currentPath.length - 2].r === to.r && 
    currentPath[currentPath.length - 2].c === to.c;
  
  if (isBacktrack) {
    return { valid: true };
  }

  const isInPath = currentPath.some(p => p.r === to.r && p.c === to.c);
  if (isInPath) {
    return { valid: false, reason: '不可交叉重複 / DUPLICATE TILE' };
  }

  // End cell rules
  if (toCell.isEnd && toCell.endDir) {
    if (dir !== toCell.endDir) {
      return { valid: false, reason: `最後一步必須朝【${getDirectionChineseName(toCell.endDir)}】切入！` };
    }
  }

  // Corridors on fromCell
  if (fromCell.allowedDirs && currentPath.length >= 2) {
    const prev = currentPath[currentPath.length - 2];
    const prevDir = getDirection(from, prev);
    const exitDir = getDirection(from, to);
    
    if (prevDir && exitDir) {
      const hasPrev = fromCell.allowedDirs.includes(prevDir);
      const hasExit = fromCell.allowedDirs.includes(exitDir);
      if (!hasPrev || !hasExit) {
        return { valid: false, reason: '必須依指定管道直行！ / PIPE LOCKED' };
      }
    }
  }

  // Corridors on toCell
  if (toCell.allowedDirs) {
    const enterDir = getDirection(to, from);
    if (enterDir && !toCell.allowedDirs.includes(enterDir)) {
      if (toCell.isEnd) return { valid: false, reason: '終點與管道方向不合！' };
      return { valid: false, reason: '此入口與管道限定不符！ / PIPE LOCKED' };
    }
  }

  if (fromCell.isEnd) {
    return { valid: false, reason: '已抵達終點！ / ARRIVED' };
  }

  return { valid: true };
}

function getDirectionChineseName(dir: Direction): string {
  switch (dir) {
    case 'UP': return '上方 ↑';
    case 'DOWN': return '下方 ↓';
    case 'LEFT': return '左方 ←';
    case 'RIGHT': return '右方 →';
  }
}

interface ActionSegment {
  heroId: number;
  startStep: number;
  endStep: number;
  cellCount: number;
}

export function parsePlayerPathSegments(playerPath: Position[], grid: GridCell[][], heroes?: Hero[]): ActionSegment[] {
  if (playerPath.length === 0) return [];

  const segments: ActionSegment[] = [];
  let currentSegment: ActionSegment | null = null;

  for (let i = 0; i < playerPath.length; i++) {
    const pos = playerPath[i];
    const cell = grid[pos.r]?.[pos.c];
    if (!cell) continue;

    const foundHero = heroes?.find(h => h.id === cell.heroId);
    const hasLiveHero = !cell.frozen && cell.heroId !== undefined && (!heroes || (foundHero && foundHero.currentHp > 0));

    if (hasLiveHero && cell.heroId !== undefined) {
      if (currentSegment) {
        currentSegment.endStep = i; // Close previous
        currentSegment.cellCount = currentSegment.endStep - currentSegment.startStep + 1;
        segments.push(currentSegment);
      }
      currentSegment = {
        heroId: cell.heroId,
        startStep: i + 1,
        endStep: i + 1,
        cellCount: 1
      };
    } else {
      if (currentSegment) {
        currentSegment.endStep = i + 1;
        currentSegment.cellCount = currentSegment.endStep - currentSegment.startStep + 1;
      }
    }
  }

  if (currentSegment) {
    segments.push(currentSegment);
  }

  return segments;
}
