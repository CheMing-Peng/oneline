/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { BattleImpact, Direction, Position, GridCell, GamePuzzle, Hero, HeroHitFeedback, EnemyBoss } from '../types';
import { getDirection, getPositionDelta, parsePlayerPathSegments, validateNextStep } from '../utils/generator';
import { resolveHeroSkill } from '../utils/heroSkills';
import { ArrowUp, ArrowDown, ArrowLeft, ArrowRight, AlertTriangle, Sparkles } from 'lucide-react';
import { TotemIcon, BossTotem } from './TotemIcon';
import { BossBarrageIcon, SkillIcon, skillIconLabels } from './SkillIcon';
import { preloadSkillImpacts, renderSkillImpact } from './SkillImpact';
import { HeroTileHealth, RoundShift, type RoundShiftState } from './RoundShift';
import strokeStraight from '../assets/art/battle/stroke-join-straight.png';
import strokeTurn from '../assets/art/battle/stroke-join-turn.png';
import strokeStart from '../assets/art/battle/stroke-start.png';
import strokeNib from '../assets/art/battle/stroke-nib.png';
import terminalGlow from '../assets/art/battle/terminal-glow.png';

interface GameBoardProps {
  puzzle: GamePuzzle;
  playerPath: Position[];
  onPathChange: (path: Position[]) => void;
  heroes: Hero[];
  partyShield: number;
  forecastHeroes: Hero[];
  currentBoss: EnemyBoss;
  isResolvingBattle: boolean;
  isAutoDrawing: boolean;
  roundShiftFrom: RoundShiftState | null;
  targetImpacts: BattleImpact[];
  impactStep: number;
  heroHitFeedback: Record<number, HeroHitFeedback>;
  highlightedCell: Position | null;
  onDrawingEnd: (path: Position[]) => void;
  onInspect: (id: number | 'boss') => void;
}

export default function GameBoard({
  puzzle,
  playerPath,
  onPathChange,
  heroes,
  partyShield,
  forecastHeroes,
  currentBoss,
  isResolvingBattle,
  isAutoDrawing,
  roundShiftFrom,
  targetImpacts,
  impactStep,
  heroHitFeedback,
  highlightedCell,
  onDrawingEnd,
  onInspect
}: GameBoardProps) {
  const gesture = useRef<{ id: number; origin: Position; x: number; y: number; path: Position[]; dragging: boolean } | null>(null);
  const [drawing, setDrawing] = useState(false);
  useEffect(preloadSkillImpacts, []);
  const inputLocked = isResolvingBattle || isAutoDrawing || roundShiftFrom !== null;
  const sameCell = (a: Position | undefined, b: Position | undefined) => Boolean(a && b && a.r === b.r && a.c === b.c);

  const cellAt = (x: number, y: number, board: HTMLElement) => {
    const element = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-cell-row]');
    return element && board.contains(element) ? { r: Number(element.dataset.cellRow), c: Number(element.dataset.cellCol) } : undefined;
  };

  const inspect = (pos: Position) => {
    const cell = puzzle.grid[pos.r][pos.c];
    if (cell.isEnd) onInspect('boss');
    else if (heroes.some(hero => hero.id === cell.heroId && hero.currentHp > 0)) onInspect(cell.heroId!);
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    const origin = cellAt(event.clientX, event.clientY, event.currentTarget);
    if (!origin || inputLocked || gesture.current || !event.isPrimary || event.button !== 0) return;
    if (puzzle.grid[origin.r][origin.c].isObstacle) return;
    gesture.current = { id: event.pointerId, origin, x: event.clientX, y: event.clientY, path: playerPath, dragging: false };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const active = gesture.current;
    if (!active || active.id !== event.pointerId || inputLocked) return;
    const pos = cellAt(event.clientX, event.clientY, event.currentTarget);
    if (!pos) return;
    if (puzzle.grid[pos.r][pos.c].isObstacle) return;

    if (!active.dragging) {
      if (sameCell(pos, active.origin) && Math.hypot(event.clientX - active.x, event.clientY - active.y) < 8) return;
      active.dragging = true;
      const start = puzzle.grid[active.origin.r][active.origin.c];
      if (!sameCell(active.path.at(-1), active.origin)) {
        if (!heroes.some(hero => hero.id === start.heroId && hero.currentHp > 0)) {
          gesture.current = null;
          return;
        }
        active.path = [active.origin];
        onPathChange(active.path);
      }
      setDrawing(true);
    }

    const tip = active.path.at(-1);
    if (!tip || sameCell(tip, pos)) return;
    if (sameCell(active.path.at(-2), pos)) {
      active.path = active.path.slice(0, -1);
    } else if (!puzzle.grid[tip.r][tip.c].isEnd && validateNextStep(tip, pos, active.path, puzzle).valid) {
      active.path = [...active.path, pos];
    } else {
      return;
    }
    onPathChange(active.path);
  };

  const finishPointer = (event: React.PointerEvent<HTMLDivElement>, cancelled = false) => {
    const active = gesture.current;
    if (!active || active.id !== event.pointerId) return;
    gesture.current = null;
    setDrawing(false);
    if (cancelled || inputLocked) return;
    if (active.dragging) {
      if (sameCell(active.path.at(-1), puzzle.endPoint)) onDrawingEnd(active.path);
      return;
    }
    const end = cellAt(event.clientX, event.clientY, event.currentTarget);
    if (end && sameCell(end, active.origin) && Math.hypot(event.clientX - active.x, event.clientY - active.y) < 8) {
      inspect(end);
    }
  };

  const renderEdgeArrow = (dir: Direction, type: 'start' | 'end') => {
    const arrowMap = {
      UP: <ArrowUp className="w-3.5 h-3.5" />,
      DOWN: <ArrowDown className="w-3.5 h-3.5" />,
      LEFT: <ArrowLeft className="w-3.5 h-3.5" />,
      RIGHT: <ArrowRight className="w-3.5 h-3.5" />,
    };

    let borderStyle = '';
    if (type === 'start') {
      if (dir === 'UP') borderStyle = '-top-3 left-1/2 -translate-x-1/2 bg-zinc-900 text-white';
      if (dir === 'DOWN') borderStyle = '-bottom-3 left-1/2 -translate-x-1/2 bg-zinc-900 text-white';
      if (dir === 'LEFT') borderStyle = '-left-3 top-1/2 -translate-y-1/2 bg-zinc-900 text-white';
      if (dir === 'RIGHT') borderStyle = '-right-3 top-1/2 -translate-y-1/2 bg-zinc-900 text-white';
    } else {
      if (dir === 'UP') borderStyle = '-bottom-3 left-1/2 -translate-x-1/2 bg-white text-zinc-900 border-zinc-900';
      if (dir === 'DOWN') borderStyle = '-top-3 left-1/2 -translate-x-1/2 bg-white text-zinc-900 border-zinc-900';
      if (dir === 'LEFT') borderStyle = '-right-3 top-1/2 -translate-y-1/2 bg-white text-zinc-900 border-zinc-900';
      if (dir === 'RIGHT') borderStyle = '-left-3 top-1/2 -translate-y-1/2 bg-white text-zinc-900 border-zinc-900';
    }

    return (
      <div className={`absolute ${borderStyle} z-10 p-0.5 border border-zinc-200 shadow-sm flex items-center justify-center font-bold pointer-events-none`}>
        {arrowMap[dir]}
      </div>
    );
  };

  const renderPipeIndicator = (allowedDirs: Direction[]) => {
    if (allowedDirs.length !== 2) return null;
    const dirs = [...allowedDirs].sort();
    const d1 = dirs[0];
    const d2 = dirs[1];

    let pathD = '';
    if ((d1 === 'LEFT' && d2 === 'RIGHT') || (d1 === 'RIGHT' && d2 === 'LEFT')) {
      pathD = 'M 0 50 L 100 50';
    } else if ((d1 === 'DOWN' && d2 === 'UP') || (d1 === 'UP' && d2 === 'DOWN')) {
      pathD = 'M 50 0 L 50 100';
    } else if ((d1 === 'LEFT' && d2 === 'UP') || (d1 === 'UP' && d2 === 'LEFT')) {
      pathD = 'M 0 50 Q 50 50 50 0';
    } else if ((d1 === 'RIGHT' && d2 === 'UP') || (d1 === 'UP' && d2 === 'RIGHT')) {
      pathD = 'M 100 50 Q 50 50 50 0';
    } else if ((d1 === 'DOWN' && d2 === 'LEFT') || (d1 === 'LEFT' && d2 === 'DOWN')) {
      pathD = 'M 0 50 Q 50 50 50 100';
    } else if ((d1 === 'DOWN' && d2 === 'RIGHT') || (d1 === 'RIGHT' && d2 === 'DOWN')) {
      pathD = 'M 100 50 Q 50 50 50 100';
    }

    return (
      <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-80 z-10" viewBox="0 0 100 100">
        <path className="tile-channel" d={pathD} fill="none" strokeWidth="14" />
        <path className="tile-channel-inlay" d={pathD} fill="none" strokeWidth="4" strokeDasharray="7 5" />
      </svg>
    );
  };

  const renderPathOverlay = () => {
    if (playerPath.length < 2) return null;
    const points = playerPath.map(({ r, c }) => ({ x: c * 100 + 50, y: r * 100 + 50 }));
    const angleAt = (index: number) => Math.atan2(points[index + 1].y - points[index].y, points[index + 1].x - points[index].x) * 180 / Math.PI;
    const startPoint = points[0];
    const tip = points[points.length - 1];
    const bends = points.map(({ x, y }, index) => {
      const previous = points[index - 1];
      const next = points[index + 1];
      return previous && next ? (x - previous.x) * (next.y - y) - (y - previous.y) * (next.x - x) : 0;
    });
    const connected = sameCell(playerPath.at(-1), puzzle.endPoint);
    return (
      <svg className="board-path" viewBox="0 0 400 400" aria-hidden="true">
        {points.slice(0, -1).map(({ x, y }, index) => {
          // Every tile spans 100 units. The elbow extends 52 units on both axes;
          // the short overlap blends its faded edges into the straight texture.
          const start = index === 0 ? 24 : bends[index] ? 42 : -6;
          const end = index === points.length - 2 ? 72 : bends[index + 1] ? 58 : 106;
          return <image key={index} className="path-segment" href={strokeStraight} x={start} y="-10" width={end - start} height="20"
            preserveAspectRatio="none" transform={`translate(${x} ${y}) rotate(${angleAt(index)})`} />;
        })}
        {bends.map((turn, index) => turn ? (
          <image key={index} className="path-elbow" href={strokeTurn} x="-52" y="-52" width="62" height="66"
            preserveAspectRatio="none"
            transform={`translate(${points[index].x} ${points[index].y}) rotate(${angleAt(index - 1)}) scale(1 ${turn > 0 ? -1 : 1})`} />
        ) : null)}
        <image href={strokeStart} x="-4" y="-10" width="40" height="20" preserveAspectRatio="none"
          transform={`translate(${startPoint.x} ${startPoint.y}) rotate(${angleAt(0)})`} />
        <image href={strokeNib} x="-43" y="-10" width="48" height="20" preserveAspectRatio="none"
          transform={`translate(${tip.x} ${tip.y}) rotate(${angleAt(points.length - 2)})`} />
        {connected && <image className="terminal-seal" href={terminalGlow} x={tip.x - 45} y={tip.y - 45} width="90" height="90" />}
      </svg>
    );
  };

  const plannedSkills = new Map<number, ReturnType<typeof resolveHeroSkill>>();
  for (const segment of parsePlayerPathSegments(playerPath, puzzle.grid, forecastHeroes)) {
    const hero = forecastHeroes.find(candidate => candidate.id === segment.heroId);
    if (hero) plannedSkills.set(segment.endStep - 1, resolveHeroSkill(hero, segment.cellCount));
  }

  return (
    <div className="battle-playfield">
      {/* Dynamic Header Display */}
      <div className={drawing ? "battle-grid is-drawing" : "battle-grid"}>
            {renderPathOverlay()}

            {/* 4x4 Grid Board */}
            <div
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={event => finishPointer(event)}
              onPointerCancel={event => finishPointer(event, true)}
              onLostPointerCapture={event => finishPointer(event, true)}
              className="h-full w-full grid grid-cols-4 grid-rows-4 relative touch-none"
            >
          {puzzle.grid.map((rowCells, r) =>
            rowCells.map((cell, c) => {
              const pathIndex = playerPath.findIndex(position => position.r === r && position.c === c);
              const isOnPath = pathIndex !== -1;
              const plannedSkill = plannedSkills.get(pathIndex);
              // Combat keeps later timeline steps on the terminal after the path runs out.
              const plannedBossMoves = isOnPath ? currentBoss.currentRoundMoves.filter(move =>
                cell.isEnd ? move.resolveStep >= pathIndex + 1 : move.resolveStep === pathIndex + 1,
              ) : [];
              const firstBossMove = plannedBossMoves[0];
              const isTip = playerPath.length > 0 && playerPath[playerPath.length - 1].r === r && playerPath[playerPath.length - 1].c === c;
              
              // Custom battle visualization highlighting the currently processing cell on the path
              const isTimelineFocus = highlightedCell !== null && highlightedCell.r === r && highlightedCell.c === c;

              const currentHeroDetails = heroes.find(hero => hero.id === cell.heroId);
              const hasLiveHero = Boolean(currentHeroDetails && currentHeroDetails.currentHp > 0);
              const lastHit = cell.heroId === undefined ? undefined : heroHitFeedback[cell.heroId];
              const heroHit = lastHit && impactStep - lastHit.step < 2 ? lastHit : undefined;
              const cellStyle = [
                cell.isObstacle && 'battle-tile-obstacle',
                cell.isEnd && !roundShiftFrom && 'battle-tile-boss',
                isTip && !isResolvingBattle && 'battle-tile-tip',
                inputLocked ? 'pointer-events-none' : cell.isObstacle ? '' : 'cursor-pointer',
              ].filter(Boolean).join(' ');

              return (
                <div
                  key={`${r}-${c}`}
                  data-cell-row={r}
                  data-cell-col={c}
                  data-hero-hit={heroHit?.pulse}
                  aria-label={cell.isEnd ? currentBoss.name : currentHeroDetails?.name}
                  role={cell.isEnd || hasLiveHero ? 'button' : undefined}
                  tabIndex={!inputLocked && (cell.isEnd || hasLiveHero) ? 0 : undefined}
                  onKeyDown={event => {
                    if (!inputLocked && (event.key === 'Enter' || event.key === ' ')) {
                      event.preventDefault();
                      inspect({ r, c });
                    }
                  }}
                  className={`battle-tile relative flex flex-col items-center justify-center text-center select-none transition-colors duration-150 overflow-visible ${cellStyle}`}
                >
                  {!roundShiftFrom && (hasLiveHero || heroHit) && cell.heroId !== undefined && <TotemIcon id={cell.heroId} className="tile-emblem" />}
                  {!roundShiftFrom && cell.isEnd && <BossTotem id={currentBoss.artId} className={'tile-emblem' + (currentBoss.currentHp === 0 ? ' defeated-emblem' : '')} />}
                  {!roundShiftFrom && currentHeroDetails && <HeroTileHealth hero={currentHeroDetails} shield={partyShield} />}

                  {isTimelineFocus
                    ? <span key={impactStep} className="tile-wash tile-resolution-wash" aria-hidden="true"
                        style={cell.isEnd ? undefined : { backgroundPosition: `${c * 100 / 3}% ${r * 100 / 3}%` }} />
                    : isOnPath && !isResolvingBattle && <span className="tile-wash tile-path-wash" aria-hidden="true" />}

                  {/* Obstacle Icon */}
                  {cell.isObstacle && (
                    <svg className="tile-ward" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M12 1 23 12 12 23 1 12Z" stroke="currentColor" />
                      <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" />
                    </svg>
                  )}

                  {plannedSkill && (
                    <span className="tile-action-marker" title={`${plannedSkill.name} · ${skillIconLabels[plannedSkill.icon]}`}>
                      <SkillIcon kind={plannedSkill.icon} scope={plannedSkill.scope} />
                    </span>
                  )}
                  {firstBossMove && (
                    <span className="tile-action-marker tile-boss-action-marker"
                      title={plannedBossMoves.map(move => `第 ${move.resolveStep} 步 · ${move.name} · ${skillIconLabels[move.kind]}`).join('\n')}>
                      {plannedBossMoves.length > 1
                        ? <BossBarrageIcon count={plannedBossMoves.length} />
                        : <SkillIcon kind={firstBossMove.kind} side="boss" scope={firstBossMove.scope} />}
                    </span>
                  )}
                  {targetImpacts.map((impact, index) => impact.target === (cell.isEnd ? 'boss' : cell.heroId)
                    ? renderSkillImpact(impact.kind, `${impactStep}:${index}`)
                    : null)}

                  {/* Pipe Overlays */}
                  {cell.allowedDirs && !isOnPath && renderPipeIndicator(cell.allowedDirs)}

                  {/* End Direction Restrictions */}
                  {!roundShiftFrom && cell.isEnd && cell.endDir && renderEdgeArrow(cell.endDir, 'end')}

                </div>
              );
            })
          )}
        </div>
        {roundShiftFrom && <RoundShift from={roundShiftFrom} to={puzzle} heroes={heroes} />}
      </div>
    </div>
  );
}
