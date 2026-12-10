/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Position, GridCell, Hero } from '../types';

export interface PathStepDetail {
  r: number;
  c: number;
  stepIndex: number; // 0-indexed index in playerPath
  heroId: number;    // owner heroId for this step
  isAttackPoint: boolean; // Is this the last cell of this hero's segment?
}

/**
 * 解析玩家目前的劃線，產出每一步細節：屬於哪個英雄、是否是攻擊點。
 * 
 * 規則：
 * 1. 一筆畫的第一步必定是個存活的英雄（在 GameBoard 蓋上了，防禦機制也生效）。
 * 2. 接下來走步，都屬於上一個起跳的英雄，直到碰到「下一個存活的英雄格子」。
 * 3. 跨進另一步（即下一個存活的英雄格子）時，代表之前的英雄動作已到段落，因此那一格（上一格）被視為「技能結算/攻擊點（Attack Point）」。
 * 4. 新的英雄從該格子開始接管，直到再碰到下一個，或者碰到了路徑盡頭（終點）。
 * 5. 整條路徑的最後一步一律是最後一個段落，也被視為「攻擊點」。
 */
export function parsePathSteps(
  playerPath: Position[],
  grid: GridCell[][],
  heroes: Hero[]
): PathStepDetail[] {
  if (playerPath.length === 0) return [];

  const details: PathStepDetail[] = [];
  let currentHeroId: number | null = null;

  // 1. 建立每一步的初步對應
  for (let i = 0; i < playerPath.length; i++) {
    const pos = playerPath[i];
    const cell = grid[pos.r]?.[pos.c];
    
    // 如果這格有活著的英雄
    const currentHeroDetails = cell && cell.heroId !== undefined ? heroes.find(h => h.id === cell.heroId) : undefined;
    const isLivingHeroCell = !cell?.frozen && currentHeroDetails !== undefined && currentHeroDetails.currentHp > 0;
    
    if (isLivingHeroCell && cell.heroId !== undefined) {
      currentHeroId = cell.heroId;
    }

    // 萬一第一格不是英雄（極罕見防禦），或者一開始還沒找到英雄
    const assignedHeroId = currentHeroId !== null ? currentHeroId : 0;

    details.push({
      r: pos.r,
      c: pos.c,
      stepIndex: i,
      heroId: assignedHeroId,
      isAttackPoint: false
    });
  }

  // 2. 標記「攻擊點 (isAttackPoint)」
  // 遍歷所有步驟，如果某一步的 heroId 與下一步不同，或者它是最後一步，它就是攻擊點！
  for (let i = 0; i < details.length; i++) {
    const current = details[i];
    const next = details[i + 1];

    if (!next) {
      // 這是最後一步，必定是攻擊點！
      current.isAttackPoint = true;
    } else if (current.heroId !== next.heroId) {
      // 下一步是新的英雄接手，所以這一步就是當前英雄的結束（攻擊點）！
      current.isAttackPoint = true;
    }
  }

  return details;
}
