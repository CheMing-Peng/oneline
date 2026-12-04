/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef } from 'react';
import { Hero } from '../types';
import { Swords } from 'lucide-react';
import { TotemIcon } from './TotemIcon';

interface PartyPanelProps {
  heroes: Hero[];
  streak: number;
  battleLog: string[];
  isResolvingBattle: boolean;
  partyShield?: number;
  roundDamageMultiplier?: number;
}

export default function PartyPanel({
  heroes,
  streak,
  battleLog,
  isResolvingBattle,
  partyShield = 0,
  roundDamageMultiplier = 1.0
}: PartyPanelProps) {
  const logEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (logEndRef.current) {
      logEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [battleLog]);

  return (
    <div className="flex flex-col h-full bg-white border border-zinc-200 shadow-sm p-4 rounded-none select-none overflow-hidden">
      
      {/* Dynamic Party Header */}
      <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-zinc-400 font-bold border-b border-zinc-100 pb-2 mb-3">
        <Swords className="w-3.5 h-3.5 text-zinc-400" />
        <span>Party status / 我方勇士隊伍</span>
        <span className="ml-auto font-mono text-zinc-900 bg-zinc-100 px-1.5 py-0.5 select-none text-[9px]">
          連勝: {streak} STREAK
        </span>
      </div>

      {/* Active Battle status banner - Shield & Multiplier */}
      {(partyShield > 0 || roundDamageMultiplier > 1.0) && (
        <div className="mb-3 p-2 bg-zinc-950 text-white border-l-2 border-zinc-400 text-[9.5px] space-y-1 block shrink-0 animate-pulse">
          {partyShield > 0 && (
            <div className="flex justify-between items-center">
              <span>🛡️ 聖守屏障 (Shield):</span>
              <span className="font-mono text-slate-300 font-bold">{partyShield} 點</span>
            </div>
          )}
          {roundDamageMultiplier > 1.0 && (
            <div className="flex justify-between items-center">
              <span>🎵 戰歌協奏 (Buff):</span>
              <span className="font-mono text-rose-300 font-bold">x{roundDamageMultiplier.toFixed(2)} (+{Math.round((roundDamageMultiplier - 1.0) * 100)}%)</span>
            </div>
          )}
        </div>
      )}

      {/* Hero cards stack */}
      <div className="space-y-2.5 flex-1 min-h-[170px] overflow-y-auto pr-1">
        {heroes.map((hero) => {
          const isDead = hero.currentHp <= 0;
          return (
            <div key={hero.id} className={`flex items-start gap-2.5 transition-opacity duration-300 ${isDead ? 'opacity-40' : ''}`}>
              {/* Hero avatar square */}
              <div className={`w-9 h-9 border flex flex-col items-center justify-center font-bold relative shrink-0 ${isDead ? 'bg-zinc-150 border-zinc-350' : 'bg-zinc-50 border-zinc-200 shadow-sm'}`}>
                <TotemIcon id={hero.id} className="w-5 h-5 text-zinc-950" />
                {isDead && (
                  <span className="absolute inset-0 bg-red-100/40 flex items-center justify-center text-[8px] text-red-700 font-black tracking-tighter mix-blend-overlay">
                    RIP
                  </span>
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between leading-none mb-1">
                  <span className="text-[11px] font-bold text-zinc-900 truncate">
                    {hero.name} {isDead ? '(陣亡)' : ''}
                  </span>
                  <span className="text-[10px] font-mono font-bold text-zinc-500 tabular-nums">
                    {Math.max(0, hero.currentHp)} / {hero.maxHp} HP
                  </span>
                </div>

                {/* HP Progress bar */}
                <div className="w-full h-1.5 bg-zinc-100 border border-zinc-150 overflow-hidden leading-none mb-1">
                  <div 
                    className={`h-full transition-all duration-300 ${isDead ? 'bg-zinc-300' : hero.id === 0 ? 'bg-amber-500' : hero.id === 1 ? 'bg-blue-500' : hero.id === 2 ? 'bg-emerald-500' : hero.id === 3 ? 'bg-purple-600' : hero.id === 4 ? 'bg-slate-500' : 'bg-rose-500'}`}
                    style={{ width: `${Math.max(0, (hero.currentHp / hero.maxHp) * 100)}%` }}
                  />
                </div>

                <span className="text-[9px] text-zinc-400 leading-none block">
                  特性: <span className="text-zinc-700 font-medium">{hero.desc}</span>
                </span>

                {/* 3 Steps Skill Details Display */}
                <div className="flex gap-1 mt-1 font-sans text-[8px] select-none overflow-x-auto scrollbar-none">
                  {hero.skills?.map((sk, sidx) => {
                    const badgeStyle = sidx === 2 
                      ? "bg-purple-50 text-purple-700 border-purple-200" 
                      : sidx === 1 
                        ? "bg-amber-50 text-amber-700 border-amber-200" 
                        : "bg-zinc-50 text-zinc-600 border-zinc-200";
                    return (
                      <span 
                        key={sidx} 
                        className={`px-1 py-0.5 border shrink-0 font-bold ${badgeStyle}`}
                        title={sk.desc}
                      >
                        {sk.name} ({sk.minCells}+格)
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Combat History chronicle log inside same left layout for high density */}
      <div className="mt-4 pt-3 border-t border-zinc-150 flex flex-col h-[155px] overflow-hidden shrink-0">
        <div className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-widest text-zinc-400 pb-1.5 mb-1.5">
          <span>Combat logs / 戰鬥日誌</span>
          {isResolvingBattle && (
            <span className="ml-auto w-1.5 h-1.5 bg-red-650 rounded-full animate-ping" />
          )}
        </div>
        
        <div className="flex-1 overflow-y-auto space-y-1 font-mono text-[10px] leading-relaxed text-zinc-650 pr-1 select-text scrollbar-thin bg-zinc-50 p-2 border border-zinc-100">
          {battleLog.map((log, index) => (
            <div 
              key={index} 
              className={`py-0.5 border-b border-zinc-50 last:border-0 ${log.startsWith('🗡️') || log.startsWith('🔮') || log.startsWith('⚡') ? 'text-zinc-950 font-bold' : log.startsWith('💚') ? 'text-emerald-800' : log.startsWith('⚠️') || log.startsWith('🥀') ? 'text-red-750' : 'text-zinc-500'}`}
            >
              {log}
            </div>
          ))}
          <div ref={logEndRef} />
        </div>
      </div>

    </div>
  );
}
