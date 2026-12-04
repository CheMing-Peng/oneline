/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { TotemIcon } from './TotemIcon';
import { Hero, Position, GridCell } from '../types';
import { parsePlayerPathSegments } from '../utils/generator';
import { resolveHeroSkill } from '../utils/heroSkills';
import { SkillIcon } from './SkillIcon';

interface DraftTimelineProps {
  playerPath: Position[];
  grid: GridCell[][];
  heroes: Hero[];
}

export default function DraftTimeline({
  playerPath,
  grid,
  heroes
}: DraftTimelineProps) {
  const plannedSegments = parsePlayerPathSegments(playerPath, grid, heroes);

  const getActiveSkillNameAndEffect = (hero: Hero, cells: number) => {
    const { name: skillName, icon, scope, tier } = resolveHeroSkill(hero, cells);
    let effectStr = "";

    switch (hero.id) {
      case 0: {
        let damage = 0;
        if (tier === 3) {
          const base = 60;
          const extraCells = cells - 6;
          const multiplier = 1 + 0.2 * extraCells;
          damage = Math.floor(base * multiplier);
        } else if (tier === 2) {
          damage = 45;
        } else {
          damage = 30;
        }
        effectStr = `${damage} 點重擊物理`;
        break;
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
        effectStr = `${damage} 點奧能魔法`;
        break;
      }
      case 2: {
        let heal = 0;
        if (tier === 3) {
          const base = 70;
          const extraCells = cells - 6;
          const multiplier = 1 + 0.2 * extraCells;
          heal = Math.floor(base * multiplier);
        } else if (tier === 2) {
          heal = 45;
        } else {
          heal = 28;
        }
        effectStr = `${heal} 點春神聖療`;
        break;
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
        effectStr = `${baseDamage} (爆 ${maxDamage} [${chance}])`;
        break;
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
        effectStr = `${shield} 點鋼鐵防禦屏障`;
        break;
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
        effectStr = `${damage} 音爆 + 後續傷害 +${bonusPercent}%`;
        break;
      }
    }

    return {
      skillName,
      icon,
      scope,
      effectStr
    };
  };

  return (
    <div className="draft-transcript">
      
      {/* Draft Title Header */}
      <div className="flex items-center justify-between border-b border-zinc-200 pb-1.5 mb-2 shrink-0">
        <span className="text-[9px] uppercase tracking-widest text-zinc-500 font-bold">
          我方出招排程
        </span>
        <span className="text-[9px] text-zinc-950 font-bold bg-zinc-200 px-1.5 py-0.5 rounded-none">
          連鎖 {playerPath.length} 步 {playerPath.length > 0 && playerPath.length < 16 && `+ 滯留 ${16 - playerPath.length} 步`}
        </span>
      </div>

      {/* Segments loop */}
      <div className="flex-1 overflow-y-auto space-y-1.5 pr-0.5">
        {plannedSegments.length === 0 ? (
          <div className="flex items-center justify-center h-full text-center py-6">
            <span className="text-sm text-[#514438]">尚未經過任何英雄的技能方格</span>
          </div>
        ) : (
          plannedSegments.map((seg, idx) => {
            const hero = heroes.find(h => h.id === seg.heroId);
            if (!hero) return null;
            const info = getActiveSkillNameAndEffect(hero, seg.cellCount);
            return (
              <div key={idx} className="draft-transcript-row">
                <div className="flex items-center gap-1.5 min-w-0">
                  <TotemIcon id={seg.heroId} className="inline-unit-mark" />
                  <div className="leading-none min-w-0">
                    <span className="skill-label text-sm font-bold" title={info.skillName}>
                      <SkillIcon kind={info.icon} scope={info.scope} />
                      {hero.name} • {info.skillName}
                    </span>
                    <span className="block text-xs text-[#514438]">
                      累積發功: {seg.cellCount} 格
                    </span>
                  </div>
                </div>

                <div className="text-right shrink-0 ml-2">
                  <span className="draft-step">
                    第 {seg.endStep} 步結算
                  </span>
                  <span className="block text-xs text-[#514438]">
                    估計: {info.effectStr}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

    </div>
  );
}
