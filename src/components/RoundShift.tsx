import { useLayoutEffect, useRef, type CSSProperties } from 'react';
import type { GamePuzzle, Hero, Position } from '../types';
import { TotemIcon } from './TotemIcon';

const BOSS_FADE_OUT = 105;
const HERO_MOVE = 300;
const BOSS_FADE_IN = 1000;
export const ROUND_SHIFT_DURATION = BOSS_FADE_OUT + HERO_MOVE + BOSS_FADE_IN + 30;

export interface RoundShiftState {
  bossOrigin: Position;
  routes: Record<number, Position[]>;
}

export function HeroTileHealth({ hero, shield = 0 }: { hero: Hero; shield?: number }) {
  if (hero.currentHp <= 0) return null;
  const health = Math.max(0, Math.min(100, hero.currentHp / hero.maxHp * 100));
  return <div className={`tile-health ${health <= 25 ? 'tile-health-low' : ''}`} role="meter"
    aria-label={hero.name + ' 生命'} aria-valuemin={0} aria-valuemax={hero.maxHp} aria-valuenow={hero.currentHp}
    aria-valuetext={shield > 0 ? `${hero.currentHp} 點生命，隊伍共享護盾 ${shield} 點` : undefined}>
    <span style={{ clipPath: `inset(0 ${100 - health}% 0 0)` }} />
    {shield > 0 && <i className="meter-shield" style={{ width: `${Math.min(100, 100 * shield / hero.maxHp)}%` }} />}
  </div>;
}

const positionStyle = ({ r, c }: Position) => ({ top: `${r * 25}%`, left: `${c * 25}%` });

function MovingHero({ hero, route }: { key?: number; hero: Hero; route: Position[] }) {
  const tile = useRef<HTMLDivElement>(null);
  const origin = route[0];
  useLayoutEffect(() => {
    if (route.length < 2) return;
    const motion = tile.current?.animate(route.map(point => ({
      transform: `translate(${(point.c - origin.c) * 100}%, ${(point.r - origin.r) * 100}%)`,
    })), { delay: BOSS_FADE_OUT, duration: HERO_MOVE, fill: 'both' });
    return () => motion?.cancel();
  }, [origin, route]);
  return (
    <div ref={tile} className="round-shift-square round-shift-hero" style={positionStyle(origin)}>
      <TotemIcon id={hero.id} className="tile-emblem" />
      <HeroTileHealth hero={hero} />
    </div>
  );
}

export function RoundShift({ from, to, heroes }: { from: RoundShiftState; to: GamePuzzle; heroes: Hero[] }) {
  return (
    <div className="round-shift-layer" aria-hidden="true" style={{
      '--boss-fade-out': `${BOSS_FADE_OUT}ms`,
      '--boss-fade-in': `${BOSS_FADE_IN}ms`,
      '--boss-enter-at': `${BOSS_FADE_OUT + HERO_MOVE}ms`,
    } as CSSProperties}>
      <div className="battle-tile battle-tile-boss round-shift-square round-shift-boss-out" style={positionStyle(from.bossOrigin)} />
      {heroes.map(hero => hero.currentHp > 0 && from.routes[hero.id] && (
        <MovingHero key={hero.id} hero={hero} route={from.routes[hero.id]} />
      ))}
      <div className="battle-tile battle-tile-boss round-shift-square round-shift-boss-in" style={positionStyle(to.endPoint)} />
    </div>
  );
}
