/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

export interface Position {
  r: number; // row index: 0 to 3
  c: number; // col index: 0 to 3
}

export interface GridCell {
  r: number;
  c: number;
  isEnd: boolean;
  isObstacle: boolean;
  sealed?: boolean;
  frozen?: boolean;
  heroId?: number; // 0, 1, 2, or 3 if this cell represents a Hero's starting vertex direction block
  
  // Rule 2: Restrictions on entry directions for the end node
  endDir?: Direction;   // The direction a player MUST enter the end cell (e.g., 'UP', 'DOWN', 'LEFT', 'RIGHT')
  
  // Rule 4: Restriction on which two directions this cell must connect.
  allowedDirs?: Direction[];
}

export type Difficulty = 'EASY' | 'MEDIUM' | 'HARD' | 'EXPERT';

export type SkillIconKind = 'physical' | 'magic' | 'defense' | 'recovery';
export type SkillScope = 'single' | 'all';

export interface BattleImpact {
  kind: SkillIconKind;
  target: number | 'boss';
  hpDamage?: boolean;
}

export interface HeroHitFeedback {
  step: number;
  pulse: 0 | 1;
}

export interface HeroSkill {
  name: string;
  minCells: number;
  desc: string;
  icon: SkillIconKind;
  scope: SkillScope;
}

export interface Hero {
  id: number;
  name: string;
  skillName: string;
  skillType: 'PHYSICAL' | 'MAGIC' | 'HEAL' | 'CRIT' | 'TANK' | 'BUFFER';
  maxHp: number;
  currentHp: number;
  desc: string;
  avatarColor: string;
  skills?: HeroSkill[];
}

export interface EnemyMoveTemplate {
  name: string;
  duration: number; // steps/seconds details
  damage: number;
  description: string;
  icon: string; // Emoji representing this exact boss move
  kind: SkillIconKind;
  scope: SkillScope;
  nextRoundEffect?: 'seal' | 'freeze';
}

export interface EnemyMoveInstance extends EnemyMoveTemplate {
  resolveStep: number;
}

export type BossArtId = 'forest' | 'gear' | 'eclipse' | '04-stone-guardian' | '05-mist-monk' |
  '06-eclipse-colossus' | '07-root-matriarch' | '08-bronze-general' | '09-ash-mask-master' |
  '10-temple-seal-keeper' | '11-sky-pupil';

export interface EnemyBoss {
  artId: BossArtId;
  name: string;
  maxHp: number;
  currentHp: number;
  shield: number;
  avatar: string; // Emoji
  movesPool: EnemyMoveTemplate[];
  currentRoundMoves: EnemyMoveInstance[];
  patterns?: EnemyMoveInstance[][];
  halfHealthPatterns?: EnemyMoveInstance[][];
  directionalWeakness?: boolean;
}

export interface GamePuzzle {
  id: string;
  difficulty: Difficulty;
  grid: GridCell[][];
  solution: Position[]; // A reference solution path
  walkableCount: number; // Total number of non-obstacle cells
  heroPoints: { [heroId: number]: Position }; // Position of each hero on the board
  endPoint: Position; // Position of the End node
  weakEntry?: Direction;
}

export interface GameRecord {
  id: string;
  difficulty: Difficulty;
  timeMs: number;
  date: string;
}
