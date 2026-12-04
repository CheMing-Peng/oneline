/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Difficulty, EnemyBoss } from '../types';
import { BossTotem } from './TotemIcon';

interface BossPanelProps {
  difficulty: Difficulty;
  levelIndex: number;
  currentBoss: EnemyBoss;
  isResolvingBattle: boolean;
  onDifficultyChange: (diff: Difficulty) => void;
}

export default function BossPanel({
  difficulty,
  levelIndex,
  currentBoss,
  isResolvingBattle,
  onDifficultyChange
}: BossPanelProps) {

  const getDifficultyBadge = (diff: Difficulty) => {
    switch (diff) {
      case 'EASY':
        return <span className="bg-zinc-100 text-zinc-800 border border-zinc-200 text-[10px] tracking-wider px-2 py-0.5 uppercase font-bold">簡單 EASY</span>;
      case 'MEDIUM':
        return <span className="bg-zinc-150 text-zinc-800 border border-zinc-200 text-[10px] tracking-wider px-2 py-0.5 uppercase font-bold">進階 MED</span>;
      case 'HARD':
        return <span className="bg-zinc-900 text-white text-[10px] tracking-wider px-2 py-0.5 uppercase font-bold">困難 HARD</span>;
      case 'EXPERT':
        return <span className="bg-zinc-900 text-white text-[10px] tracking-wider px-2 py-0.5 uppercase font-bold italic">專家 XPTR</span>;
    }
  };

  return (
    <div className="flex flex-col bg-white border border-zinc-200 p-4 shadow-sm rounded-none select-none h-full overflow-hidden">
      
       {/* Boss Identity Header */}
      <div className="flex items-center justify-between border-b border-zinc-100 pb-2 mb-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 shrink-0 bg-zinc-950 flex items-center justify-center p-1 border border-zinc-800">
            <BossTotem id={currentBoss.artId} className="w-6 h-6 text-white" />
          </div>
          <div>
            <span className="text-[9px] text-zinc-400 uppercase tracking-widest block font-bold leading-none mb-1">
              Level {levelIndex} BOSS 敵方頭目
            </span>
            <span className="text-sm font-bold text-zinc-900 font-sans leading-none">{currentBoss.name}</span>
          </div>
        </div>
        {getDifficultyBadge(difficulty)}
      </div>

      {/* Difficulty Tabs inside Right Column to free up Central area header */}
      <span className="text-[9px] uppercase tracking-widest text-zinc-400 font-bold block mb-1">
        BATTLE DIFFICULTY / 關卡難度設定：
      </span>
      <div className="grid grid-cols-4 gap-0.5 bg-zinc-100 border border-zinc-200 p-0.5 w-full mb-3 rounded-none text-center">
        {(['EASY', 'MEDIUM', 'HARD', 'EXPERT'] as Difficulty[]).map((diff) => {
          const isActive = diff === difficulty;
          const names = { EASY: '簡單', MEDIUM: '進階', HARD: '困難', EXPERT: '專家' };

          return (
            <button
              key={diff}
              disabled={isResolvingBattle}
              onClick={() => onDifficultyChange(diff)}
              className={`py-1.5 text-[9px] uppercase tracking-wider font-bold transition rounded-none cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                isActive
                  ? 'bg-zinc-900 text-white shadow-sm'
                  : 'text-zinc-500 hover:text-zinc-800 hover:bg-zinc-50'
              }`}
            >
              {names[diff]}
            </button>
          );
        })}
      </div>

      {/* BOSS HP BAR */}
      <div className="mb-4">
        <div className="flex justify-between text-[10px] uppercase tracking-wider font-mono font-bold text-zinc-500 mb-1">
          <span>HP LIFE (BOSS)</span>
          <span className="text-zinc-900 tabular-nums">
            {Math.max(0, currentBoss.currentHp)} / {currentBoss.maxHp}
          </span>
        </div>
        <div className="w-full h-3 bg-zinc-100 border border-zinc-200 overflow-hidden leading-none">
          <div 
            className="h-full bg-red-600 transition-all duration-300"
            style={{ width: `${Math.max(0, (currentBoss.currentHp / currentBoss.maxHp) * 100)}%` }}
          />
        </div>
      </div>

      {/* BOSS Target Intent future moves */}
      <div className="flex-1 overflow-y-auto pt-1.5 border-t border-zinc-100">
        <span className="text-[9px] uppercase tracking-widest text-zinc-450 font-bold block mb-2">
          Boss Intent Sequence / BOSS 本回合反擊時序：
        </span>
        {currentBoss.currentRoundMoves.length === 0 ? (
          <span className="text-[11px] text-zinc-400 italic">本回合無反擊預謀</span>
        ) : (
          <div className="grid grid-cols-1 gap-1.5 max-h-[220px] overflow-y-auto pr-0.5">
            {currentBoss.currentRoundMoves.map((move, idx) => (
              <div 
                key={idx} 
                className="bg-zinc-50 border border-zinc-150 p-2 flex items-center justify-between gap-1.5"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-base shrink-0 p-1.5 bg-purple-100/50 border border-purple-200 text-purple-950 flex items-center justify-center rounded-sm">
                    {move.icon || '👿'}
                  </span>
                  <div className="flex flex-col min-w-0 leading-tight">
                    <span className="text-[10px] font-bold text-zinc-800 leading-tight block truncate">
                      {move.name}
                    </span>
                    <span className="text-[8px] text-zinc-400 leading-normal block truncate">
                      {move.description}
                    </span>
                  </div>
                </div>
                <div className="text-right shrink-0 ml-2">
                  <span className="text-[8px] bg-red-900 text-white font-mono font-bold px-1.5 py-0.5 block rounded-none uppercase mb-1">
                    第 {move.resolveStep} 秒 ⚡
                  </span>
                  <span className="text-[10px] text-red-700 font-bold block tabular-nums">-{move.damage} HP</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
}
