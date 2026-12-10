import type { BossArtId, EnemyBoss, EnemyMoveInstance, EnemyMoveTemplate, SkillScope } from '../types';

type ScheduledMove = [name: string, step: number, damage: number, scope: SkillScope, effect?: EnemyMoveTemplate['nextRoundEffect']];
interface BossDesign {
  artId: BossArtId;
  name: string;
  hp: number;
  weak?: boolean;
  patterns: ScheduledMove[][];
  halfHealthPatterns?: ScheduledMove[][];
}

const designs: Record<number, BossDesign> = {
  4: { artId: '04-stone-guardian', name: '鎮廊石狛', hp: 440,
    patterns: [
      [['踏階', 4, 24, 'single'], ['落石', 9, 33, 'all', 'seal'], ['崩門', 15, 32, 'single']],
      [['踏階', 5, 28, 'single'], ['崩門', 11, 39, 'single'], ['落石', 16, 33, 'all', 'seal']],
    ],
  },
  5: { artId: '05-mist-monk', name: '引霧無面僧', hp: 455,
    patterns: [
      [['熄燈', 4, 17, 'single', 'freeze'], ['收霧', 10, 37, 'all'], ['尋燈', 15, 33, 'single']],
      [['收霧', 6, 39, 'all'], ['尋燈', 12, 44, 'single'], ['熄燈', 16, 16, 'single', 'freeze']],
    ],
  },
  6: { artId: '06-eclipse-colossus', name: '終界災獸・蝕世獸影', hp: 530, weak: true,
    patterns: [
      [['蝕骨影牙', 5, 33, 'single'], ['終焉影隕', 12, 73, 'single']],
      [['蝕骨影牙', 5, 33, 'single'], ['影翼風劫', 13, 54, 'all']],
      [['影翼風劫', 8, 48, 'all'], ['蝕骨影牙', 13, 33, 'single']],
    ],
  },
  7: { artId: '07-root-matriarch', name: '逆枝槐母', hp: 535, weak: true,
    patterns: [
      [['掠根', 4, 25, 'single'], ['封根', 10, 34, 'all', 'seal'], ['裂幹', 16, 32, 'single']],
      [['封根', 6, 31, 'all', 'seal'], ['掠根', 11, 27, 'single'], ['裂幹', 15, 39, 'single']],
    ],
  },
  8: { artId: '08-bronze-general', name: '斷渡銅將', hp: 545, weak: true,
    patterns: [
      [['扣甲', 4, 19, 'single', 'freeze'], ['截鋒', 10, 48, 'single'], ['沉橋', 16, 37, 'all']],
      [['沉橋', 6, 39, 'all'], ['截鋒', 12, 44, 'single'], ['扣甲', 16, 18, 'single', 'freeze']],
    ],
  },
  9: { artId: '09-ash-mask-master', name: '千面燼師', hp: 550,
    patterns: [
      [['燃面', 4, 24, 'single'], ['封壇', 9, 31, 'all', 'seal'], ['熄面', 15, 34, 'single', 'freeze']],
      [['熄面', 4, 18, 'single', 'freeze'], ['照燼', 11, 45, 'all'], ['封壇', 16, 27, 'all', 'seal']],
    ],
  },
  10: { artId: '10-temple-seal-keeper', name: '殿前執印使', hp: 605, weak: true,
    patterns: [
      [['落印', 4, 30, 'single'], ['封階', 9, 32, 'all', 'seal'], ['鎮階', 15, 42, 'single']],
      [['束印', 5, 23, 'single', 'freeze'], ['鎮階', 10, 42, 'single'], ['落印', 16, 31, 'single']],
    ],
  },
  11: { artId: '11-sky-pupil', name: '無相天瞳', hp: 697, weak: true,
    patterns: [
      [['垂視', 4, 26, 'single'], ['雲鎖', 9, 34, 'all', 'seal'], ['斷炁', 15, 48, 'single']],
      [['攝炁', 5, 21, 'single', 'freeze'], ['覆天', 11, 43, 'all'], ['垂視', 16, 26, 'single']],
    ],
    halfHealthPatterns: [
      [['攝炁', 4, 24, 'single', 'freeze'], ['雲鎖', 8, 31, 'all', 'seal'], ['天裂', 15, 56, 'all']],
      [['垂視', 4, 25, 'single'], ['覆天', 9, 42, 'all'], ['斷炁', 15, 59, 'single']],
    ],
  },
};

export function getCampaignBoss(stage: number): EnemyBoss | undefined {
  const design = designs[stage];
  if (!design) return;
  const prepare = (patterns: ScheduledMove[][]): EnemyMoveInstance[][] => patterns.map(pattern =>
    pattern.map(([name, resolveStep, damage, scope, nextRoundEffect], index) => ({
      name, resolveStep, damage, scope, nextRoundEffect,
      duration: resolveStep - (pattern[index - 1]?.[1] ?? 0),
      kind: name === '蝕骨影牙' || name === '踏階' || name === '截鋒' ? 'physical' : 'magic',
      icon: '',
      description: nextRoundEffect === 'seal' ? '下回合封住一個空格。' :
        nextRoundEffect === 'freeze' ? '下回合鎮封一名存活英雄。' : '',
    })));
  const patterns = prepare(design.patterns);
  const halfHealthPatterns = design.halfHealthPatterns && prepare(design.halfHealthPatterns);
  const moves = [...patterns, ...(halfHealthPatterns ?? [])].flat();
  const movesPool = [...new Map(moves.map(move => [
    `${move.name}/${move.damage}/${move.scope}`, move,
  ])).values()];
  return {
    artId: design.artId, name: design.name, maxHp: design.hp, currentHp: design.hp,
    shield: 0, avatar: '', movesPool, currentRoundMoves: [], patterns, halfHealthPatterns,
    directionalWeakness: design.weak,
  };
}
