/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ShieldAlert, Zap, Heart, Swords, Calendar } from 'lucide-react';
import { Difficulty, Hero, EnemyBoss, GridCell, Position } from '../types';
import { parsePlayerPathSegments } from '../utils/generator';

interface StatsPanelProps {
  difficulty: Difficulty;
  levelIndex: number;
  streak: number;
  heroes: Hero[];
  currentBoss: EnemyBoss;
  playerPath: Position[];
  grid: GridCell[][];
}

export default function StatsPanel({
  difficulty,
  levelIndex,
  streak,
  heroes,
  currentBoss,
  playerPath,
  grid
}: StatsPanelProps) {

  // Calculate player attack segments dynamically
  const plannedSegments = parsePlayerPathSegments(playerPath, grid);

  const getDifficultyBadge = (diff: Difficulty) => {
    switch (diff) {
      case 'EASY':
        return <span className="bg-zinc-100 text-zinc-800 border border-zinc-200 text-[10px] tracking-wider px-2 py-0.5 uppercase font-bold">簡單 EASY</span>;
      case 'MEDIUM':
        return <span className="bg-zinc-100 text-zinc-800 border border-zinc-200 text-[10px] tracking-wider px-2 py-0.5 uppercase font-bold">進階 MED</span>;
      case 'HARD':
        return <span className="bg-zinc-900 text-white text-[10px] tracking-wider px-2 py-0.5 uppercase font-bold">困難 HARD</span>;
      case 'EXPERT':
        return <span className="bg-zinc-900 text-white text-[10px] tracking-wider px-2 py-0.5 uppercase font-bold italic">專家 XPTR</span>;
    }
  };

  const getHeroIcon = (heroId: number) => {
    switch (heroId) {
      case 0: return "⚔️";
      case 1: return "🔮";
      case 2: return "💚";
      case 3: return "⚡";
      case 4: return "🛡️";
      case 5: return "🎵";
      default: return "👤";
    }
  };

  const calculateEstimateEffect = (heroId: number, cells: number) => {
    let tier = 1;
    if (cells >= 6) tier = 3;
    else if (cells >= 4) tier = 2;

    switch (heroId) {
      case 0: {
        let damage = 0;
        if (tier === 3) {
          const base = 65;
          const extraCells = cells - 6;
          const multiplier = 1 + 0.2 * extraCells;
          damage = Math.floor(base * multiplier);
        } else if (tier === 2) {
          damage = 45;
        } else {
          damage = 30;
        }
        return `${damage} 點重擊物理傷害`;
      }
      case 1: {
        let damage = 0;
        if (tier === 3) {
          const base = 80;
          const extraCells = cells - 6;
          const multiplier = 1 + 0.2 * extraCells;
          damage = Math.floor(base * multiplier);
        } else if (tier === 2) {
          damage = 60;
        } else {
          damage = 40;
        }
        return `${damage} 點奧能魔法傷害`;
      }
      case 2: {
        let heal = 0;
        if (tier === 3) {
          const base = 70;
          const extraCells = cells - 6;
          const multiplier = 1 + 0.2 * extraCells;
          heal = Math.floor(base * multiplier);
        } else if (tier === 2) {
          heal = 52;
        } else {
          heal = 35;
        }
        return `${heal} 點春神聖療群體修復`;
      }
      case 3: {
        let baseDamage = 0;
        if (tier === 3) {
          const base = 40;
          const extraCells = cells - 6;
          const multiplier = 1 + 0.2 * extraCells;
          baseDamage = Math.floor(base * multiplier);
        } else if (tier === 2) {
          baseDamage = 30;
        } else {
          baseDamage = 20;
        }
        const critMultiplier = tier === 3 ? 2.0 : tier === 2 ? 1.8 : 1.5;
        const maxDamage = Math.floor(baseDamage * critMultiplier);
        const chance = tier === 3 ? "60%" : tier === 2 ? "45%" : "30%";
        return `${baseDamage} 物理傷害 (極限爆擊時為 ${maxDamage} [${chance} 機率])`;
      }
      case 4: {
        let shield = 0;
        if (tier === 3) {
          const base = 50;
          const extraCells = cells - 6;
          const multiplier = 1 + 0.2 * extraCells;
          shield = Math.floor(base * multiplier);
        } else if (tier === 2) {
          shield = 38;
        } else {
          shield = 25;
        }
        return `${shield} 點鋼鐵防禦屏障`;
      }
      case 5: {
        let damage = 0;
        let bonusPercent = 0;
        if (tier === 3) {
          damage = 15;
          const extraCells = cells - 6;
          bonusPercent = 40 + extraCells * 5;
        } else if (tier === 2) {
          damage = 10;
          bonusPercent = 30;
        } else {
          damage = 5;
          bonusPercent = 20;
        }
        return `${damage} 音爆 + 提升此回合後續所有英雄傷害 +${bonusPercent}%`;
      }
      default: return "";
    }
  };

  return (
    <div className="w-full max-w-sm mx-auto space-y-4 mb-5">
      
      {/* 1. BOSS STATUS CARD */}
      <div className="bg-white border border-zinc-200 p-4 shadow-sm rounded-none">
        <div className="flex items-center justify-between border-b border-zinc-100 pb-2">
          <div className="flex items-center gap-2">
            <span className="text-xl">{currentBoss.avatar}</span>
            <div>
              <span className="text-[10px] text-zinc-400 uppercase tracking-widest block font-bold">
                Level {levelIndex} BOSS 敵方頭目
              </span>
              <span className="text-sm font-bold text-zinc-900 font-sans">{currentBoss.name}</span>
            </div>
          </div>
          {getDifficultyBadge(difficulty)}
        </div>

        {/* BOSS HP BAR */}
        <div className="my-3">
          <div className="flex justify-between text-[10px] uppercase tracking-wider font-mono font-bold text-zinc-500 mb-1">
            <span>HP LIFE (BOSS)</span>
            <span className="text-zinc-900 tabular-nums">
              {Math.max(0, currentBoss.currentHp)} / {currentBoss.maxHp}
            </span>
          </div>
          <div className="w-full h-3 bg-zinc-100 border border-zinc-200 overflow-hidden">
            <div 
              className="h-full bg-red-600 transition-all duration-300"
              style={{ width: `${Math.max(0, (currentBoss.currentHp / currentBoss.maxHp) * 100)}%` }}
            />
          </div>
        </div>

        {/* BOSS moves intent list */}
        <div className="space-y-1.5 pt-1.5 border-t border-zinc-100">
          <span className="text-[9px] uppercase tracking-widest text-zinc-400 font-bold block">
            Boss Target Schedule / BOSS 預計反擊時間軸：
          </span>
          {currentBoss.currentRoundMoves.length === 0 ? (
            <span className="text-[11px] text-zinc-400 italic">本回合無反擊預謀</span>
          ) : (
            <div className="grid grid-cols-2 gap-1.5">
              {currentBoss.currentRoundMoves.map((move, idx) => (
                <div 
                  key={idx} 
                  className="bg-zinc-50 border border-zinc-150 p-1.5 flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] bg-zinc-900 text-white font-mono font-bold px-1 py-0.2">
                      第 {move.resolveStep} 秒 ⚡
                    </span>
                    <span className="text-[9px] text-zinc-900 font-bold tabular-nums">-{move.damage} HP</span>
                  </div>
                  <span className="text-[10px] font-bold text-zinc-800 leading-tight block mt-1.5 truncate">
                    {move.name}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 2. PARTY HERO CARDS DISPLAY */}
      <div className="bg-white border border-zinc-200 p-4 shadow-sm rounded-none">
        <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-zinc-400 font-bold border-b border-zinc-100 pb-2 mb-3">
          <Swords className="w-3.5 h-3.5 text-zinc-400" />
          <span>Party status / 我方勇士隊伍</span>
          <span className="ml-auto font-mono text-zinc-900">連勝: {streak} STREAK</span>
        </div>

        <div className="space-y-3">
          {heroes.map((hero) => {
            const isDead = hero.currentHp <= 0;
            return (
              <div key={hero.id} className={`flex items-start gap-2.5 ${isDead ? 'opacity-40' : ''}`}>
                {/* Hero avatar square */}
                <div className={`w-9 h-9 border flex flex-col items-center justify-center font-bold relative shrink-0 ${isDead ? 'bg-zinc-150 border-zinc-300' : 'bg-zinc-50 border-zinc-200'}`}>
                  <span className="text-base leading-none">{getHeroIcon(hero.id)}</span>
                  {isDead && (
                    <span className="absolute inset-0 bg-red-100/40 flex items-center justify-center text-[8px] text-red-700 font-black tracking-tighter mix-blend-overlay">
                      RIP
                    </span>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between leading-none">
                    <span className="text-[11px] font-bold text-zinc-900">{hero.name} {isDead ? '(陣亡)' : ''}</span>
                    <span className="text-[10px] font-mono text-zinc-500 tabular-nums">
                      {Math.max(0, hero.currentHp)} / {hero.maxHp} HP
                    </span>
                  </div>

                  {/* HP Progress bar */}
                  <div className="w-full h-1.5 bg-zinc-100 border border-zinc-150 overflow-hidden my-1">
                    <div 
                      className={`h-full transition-all duration-300 ${isDead ? 'bg-zinc-300' : hero.id === 0 ? 'bg-amber-500' : hero.id === 1 ? 'bg-blue-500' : hero.id === 2 ? 'bg-emerald-500' : 'bg-purple-600'}`}
                      style={{ width: `${Math.max(0, (hero.currentHp / hero.maxHp) * 100)}%` }}
                    />
                  </div>

                  <span className="text-[9px] text-zinc-400 leading-none block truncate">
                    {hero.skillName}: {hero.desc}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. DRAFT TIMELINE ACCORDING TO USER'S DIRECT DRAWING */}
      {playerPath.length > 0 && (
        <div className="bg-zinc-50 border border-dashed border-zinc-300 p-4 rounded-none shadow-sm animate-fade-in">
          <div className="flex items-center justify-between border-b border-zinc-200 pb-1.5 mb-2">
            <span className="text-[9px] uppercase tracking-widest text-zinc-500 font-bold">
              Draft Attack Timeline / 本回合我方出招排程
            </span>
            <span className="text-[9px] text-zinc-950 font-bold">
              總共 {playerPath.length} 秒
            </span>
          </div>

          {plannedSegments.length === 0 ? (
            <span className="text-[10px] text-zinc-400 italic">尚未經過任何英雄的技能方格</span>
          ) : (
            <div className="space-y-1.5">
              {plannedSegments.map((seg, idx) => {
                const hero = heroes.find(h => h.id === seg.heroId);
                if (!hero) return null;
                return (
                  <div key={idx} className="flex items-center justify-between bg-white border border-zinc-150 px-2 py-1.5">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs">{getHeroIcon(seg.heroId)}</span>
                      <div className="leading-none">
                        <span className="text-[10px] font-bold text-zinc-900 block">
                          {hero.name} • 【{hero.skillName}】
                        </span>
                        <span className="text-[9px] text-zinc-450 block mt-0.5">
                          累積發功: {seg.cellCount} 格 / 秒
                        </span>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-[9px] bg-zinc-900 text-white font-mono font-bold px-1.5 py-0.5 block mb-0.5 rounded-none">
                        第 {seg.endStep} 秒 結算 💫
                      </span>
                      <span className="text-[9px] text-zinc-500 font-bold block">
                        估計: {calculateEstimateEffect(seg.heroId, seg.cellCount)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

    </div>
  );
}
