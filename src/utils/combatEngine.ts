/**
 * @license
 * SPDX-License-Identifier: Apache-2.5
 */

import { Hero, EnemyMoveInstance, EnemyMoveTemplate } from '../types';
import { resolveHeroSkill } from './heroSkills';

export interface HeroResult {
  bossHpChange: number;
  partyHealChange: number;
  singleHealChange?: number;
  shieldGenerated?: number;
  damageBuffAdded?: number;
  logMessage: string;
}

export function applyShieldedDamage(incoming: number, hp: number, shield: number) {
  const absorbed = Math.min(shield, incoming);
  const remainingHp = Math.max(0, hp - (incoming - absorbed));
  return { hp: remainingHp, shield: shield - absorbed, hpLoss: hp - remainingHp, absorbed };
}

/**
 * 傷害計算：處理我方角色在特定時間點釋放技能的數值回傳
 */
export function calculateHeroAction(
  hero: Hero,
  cellCount: number,
  currentStep: number,
  currentDamageMultiplier: number = 1.0
): HeroResult {
  if (hero.currentHp <= 0) {
    return {
      bossHpChange: 0,
      partyHealChange: 0,
      logMessage: `🥀 第 ${currentStep} 秒: 雖然線路規劃了 ${hero.name}，但其已氣力放盡，無法出招...`
    };
  }

  // 判斷當前觸發的技能階級：高的 minCells 優先執行，滿足大於等於特定格數即發動
  const { name: activeSkillName, tier } = resolveHeroSkill(hero, cellCount);

  const tierLabels = {
    1: "【基礎招】",
    2: "【進階招】💥",
    3: "【終極招】🔥✨"
  };

  const buffMultiplierText = currentDamageMultiplier > 1.0 
    ? ` (高昂傷害增幅 x${currentDamageMultiplier.toFixed(2)})` 
    : "";

  switch (hero.skillType) {
    case 'PHYSICAL': {
      let rawDamage = 0;
      let scalingText = "";
      if (tier === 3) {
        const base = 60;
        const extraCells = cellCount - 6;
        const multiplier = 1 + 0.2 * extraCells;
        rawDamage = Math.floor(base * multiplier);
        scalingText = ` (基礎 60 點 + 高格數增量 %+${Math.round(extraCells * 20)}%)`;
      } else if (tier === 2) {
        rawDamage = 45;
        scalingText = ` (定額奧能物理)`;
      } else {
        rawDamage = 30;
        scalingText = ` (定額基礎物理)`;
      }

      const damage = Math.floor(rawDamage * currentDamageMultiplier);

      return {
        bossHpChange: -damage,
        partyHealChange: 0,
        logMessage: `🗡️ 第 ${currentStep} 秒: ${hero.name} 踏風使出 ${tierLabels[tier]}${activeSkillName}，造成 ${damage} 點重擊物理傷害！${scalingText}${buffMultiplierText}`
      };
    }
    case 'MAGIC': {
      let rawDamage = 0;
      let scalingText = "";
      if (tier === 3) {
        const base = 80;
        const extraCells = cellCount - 6;
        const multiplier = 1 + 0.2 * extraCells;
        rawDamage = Math.floor(base * multiplier);
        scalingText = ` (基礎 80 點 + 高格數增量 %+${Math.round(extraCells * 20)}%)`;
      } else if (tier === 2) {
        rawDamage = 60;
        scalingText = ` (定額魔素奧能)`;
      } else {
        rawDamage = 40;
        scalingText = ` (定額基礎法術)`;
      }

      const damage = Math.floor(rawDamage * currentDamageMultiplier);

      return {
        bossHpChange: -damage,
        partyHealChange: 0,
        logMessage: `🔮 第 ${currentStep} 秒: ${hero.name} 召喚 ${tierLabels[tier]}${activeSkillName}，轟炸頭目 ${damage} 點奧能法術傷害！${scalingText}${buffMultiplierText}`
      };
    }
    case 'HEAL': {
      let heal = 0;
      let scalingText = "";
      if (tier === 3) {
        const base = 70;
        const extraCells = cellCount - 6;
        const multiplier = 1 + 0.2 * extraCells;
        heal = Math.floor(base * multiplier);
        scalingText = ` (基礎回血 70 點 + 高格數精粹 %+${Math.round(extraCells * 20)}%)`;

        return {
          bossHpChange: 0,
          partyHealChange: heal,
          singleHealChange: 0,
          logMessage: `💚 第 ${currentStep} 秒: ${hero.name} 吟唱 ${tierLabels[tier]}${activeSkillName}，春神降臨！全體治癒沐浴生存隊伍，為所有人恢復 ${heal} 點生命！${scalingText}`
        };
      } else if (tier === 2) {
        heal = 45;
        scalingText = ` (定額集中中量聖光)`;
        return {
          bossHpChange: 0,
          partyHealChange: 0,
          singleHealChange: heal,
          logMessage: `💚 第 ${currentStep} 秒: ${hero.name} 凝念釋放 ${tierLabels[tier]}${activeSkillName}，聖翼守護生存隊伍中生命比率最低者，點對點修復 ${heal} 點生命！${scalingText}`
        };
      } else {
        heal = 28;
        scalingText = ` (定額微光醫療救急)`;
        return {
          bossHpChange: 0,
          partyHealChange: 0,
          singleHealChange: heal,
          logMessage: `💚 第 ${currentStep} 秒: ${hero.name} 唱頌 ${tierLabels[tier]}${activeSkillName}，十字聖療對生存隊伍中生命比率最低者施行集中醫療，修復 ${heal} 點生命！${scalingText}`
        };
      }
    }
    case 'CRIT': {
      const critChance = tier === 3 ? 0.6 : tier === 2 ? 0.45 : 0.3;
      const critMultiplier = tier === 3 ? 2.0 : tier === 2 ? 1.8 : 1.5;
      
      let rawBaseDamage = 0;
      let scalingText = "";
      
      if (tier === 3) {
        const base = 40;
        const extraCells = cellCount - 6;
        const multiplier = 1 + 0.2 * extraCells;
        rawBaseDamage = Math.floor(base * multiplier);
        scalingText = ` (基礎刺傷 40 點 + 高格數加成 %+${Math.round(extraCells * 20)}%)`;
      } else if (tier === 2) {
        rawBaseDamage = 30;
        scalingText = " (定額刺傷)";
      } else {
        rawBaseDamage = 20;
        scalingText = " (定額刺傷)";
      }

      const isCrit = Math.random() < critChance || cellCount >= 5;
      const multiplier = isCrit ? critMultiplier : 1.0;
      const finalBaseDamage = Math.floor(rawBaseDamage * multiplier);
      const damage = Math.floor(finalBaseDamage * currentDamageMultiplier);
      
      return {
        bossHpChange: -damage,
        partyHealChange: 0,
        logMessage: isCrit
          ? `⚡ 第 ${currentStep} 秒: ✨ ${hero.name} 激發 ${tierLabels[tier]}${activeSkillName}！極速穿風致命爆擊(${Math.round(critMultiplier * 100)}% 傷害)，灌注 ${damage} 點碎骨巨傷！${scalingText}${buffMultiplierText}`
          : `⚡ 第 ${currentStep} 秒: ${hero.name} 使出 ${tierLabels[tier]}${activeSkillName} 切入背刺，施予頭目 ${damage} 點瞬殺突刺傷害。${scalingText}${buffMultiplierText}`
      };
    }
    case 'TANK': {
      let shield = 0;
      let scalingText = "";
      if (tier === 3) {
        const base = 50;
        const extraCells = cellCount - 6;
        const multiplier = 1 + 0.2 * extraCells;
        shield = Math.floor(base * multiplier);
        scalingText = ` (基礎屏障 50 點 + 高格數加成 %+${Math.round(extraCells * 20)}%)`;
      } else if (tier === 2) {
        shield = 38;
        scalingText = ` (定額屏障)`;
      } else {
        shield = 25;
        scalingText = ` (定額屏障)`;
      }

      return {
        bossHpChange: 0,
        partyHealChange: 0,
        shieldGenerated: shield,
        logMessage: `🛡️ 第 ${currentStep} 秒: ${hero.name} 開啟 ${tierLabels[tier]}${activeSkillName}，構築了可阻擋 BOSS 危害的 ${shield} 點全體鋼鐵防禦屏障！${scalingText}`
      };
    }
    case 'BUFFER': {
      let rawDamage = 0;
      let percentAdded = 0.0;
      let scalingText = "";
      if (tier === 3) {
        rawDamage = 15;
        const extraCells = cellCount - 6;
        percentAdded = 0.40 + extraCells * 0.05;
        scalingText = ` (基礎 +40% 傷害加持，高格契合額外每多一口+5%，總計增量 +${Math.round(percentAdded * 100)}%)`;
      } else if (tier === 2) {
        rawDamage = 10;
        percentAdded = 0.30;
        scalingText = ` (此回合後續傷害定額增強 +30%)`;
      } else {
        rawDamage = 5;
        percentAdded = 0.20;
        scalingText = ` (此回合後續傷害定額增強 +20%)`;
      }

      const damage = Math.floor(rawDamage * currentDamageMultiplier);

      return {
        bossHpChange: -damage,
        partyHealChange: 0,
        damageBuffAdded: percentAdded,
        logMessage: `🎵 第 ${currentStep} 秒: ${hero.name} 奏起 ${tierLabels[tier]}${activeSkillName}，造成 ${damage} 點音律爆擊，並使此回合後續所有英雄之戰力獲得 +${Math.round(percentAdded * 100)}% 增幅！${scalingText}${buffMultiplierText}`
      };
    }
    default:
      return { bossHpChange: 0, partyHealChange: 0, logMessage: '' };
  }
}

/**
 * 傷害計算：處理頭目對玩家隊伍的反擊計算
 */
export function calculateEnemyAction(
  enemyMove: EnemyMoveInstance,
  heroes: Hero[],
) {
  // 挑選仍存活的我方英雄索引
  const livingHeroIndices = heroes
    .map((h, i) => (h.currentHp > 0 ? i : -1))
    .filter((idx) => idx !== -1);

  const targetIndices = enemyMove.scope === 'all' || !livingHeroIndices.length
    ? livingHeroIndices
    : [livingHeroIndices[Math.floor(Math.random() * livingHeroIndices.length)]];
  return { targetIndices, damage: enemyMove.damage };
}

export function describeEnemyDamage(move: Pick<EnemyMoveTemplate, 'damage' | 'scope'>, lingering: boolean) {
  const damage = lingering ? Math.floor(move.damage * 1.5) : move.damage;
  return move.scope === 'all' ? `全體存活英雄分攤 ${damage} 點傷害` : `${damage} 點傷害 · 隨機存活英雄`;
}
