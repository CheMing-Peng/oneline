import type { SkillIconKind, SkillScope } from '../types';
import physical from '../assets/art/skills/physical.png';
import magic from '../assets/art/skills/magic.png';
import defense from '../assets/art/skills/defense.png';
import recovery from '../assets/art/skills/recovery.png';
import bossPhysical from '../assets/art/skills/boss-physical.png';
import bossMagic from '../assets/art/skills/boss-magic.png';
import bossDefense from '../assets/art/skills/boss-defense.png';
import bossRecovery from '../assets/art/skills/boss-recovery.png';
import bossBarrage from '../assets/art/skills/boss-barrage.png';
import scopeArea from '../assets/art/skills/scope-area.png';

const heroImages = { physical, magic, defense, recovery };
const bossImages = { physical: bossPhysical, magic: bossMagic, defense: bossDefense, recovery: bossRecovery };
export const skillIconLabels: Record<SkillIconKind, string> = {
  physical: '物理攻擊',
  magic: '魔法攻擊',
  defense: '防禦',
  recovery: '恢復',
};

export function BossBarrageIcon({ count }: { count: number }) {
  return <img className="boss-barrage-icon" src={bossBarrage} width="29" height="29"
    alt={`王格將結算 ${count} 個 Boss 招式`} />;
}

export function SkillIcon({ kind, side = 'hero', scope = 'single' }: { kind: SkillIconKind; side?: 'hero' | 'boss'; scope?: SkillScope }) {
  const images = side === 'boss' ? bossImages : heroImages;
  const label = (side === 'boss' ? 'Boss ' : '') + (scope === 'all' ? '全體' : '') + skillIconLabels[kind];
  return <span className="skill-glyph">
    <img className="skill-icon" src={images[kind]} alt={label} width="18" height="18" />
    {scope === 'all' && <img className="skill-scope-mark" src={scopeArea} width="12" height="12" alt="" aria-hidden="true" />}
  </span>;
}
