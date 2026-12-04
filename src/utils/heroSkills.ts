import type { Hero, HeroSkill, SkillIconKind } from '../types';

const defaultIcons: Record<Hero['skillType'], SkillIconKind> = {
  PHYSICAL: 'physical',
  MAGIC: 'magic',
  CRIT: 'physical',
  TANK: 'defense',
  HEAL: 'recovery',
  BUFFER: 'magic',
};

export function getSkillIcon(hero: Hero, skill?: HeroSkill) {
  return skill ? skill.icon : defaultIcons[hero.skillType];
}

export function resolveHeroSkill(hero: Hero, cellCount: number) {
  const skill = hero.skills?.reduce<HeroSkill | undefined>((selected, candidate) => (
    candidate.minCells <= cellCount && (!selected || candidate.minCells > selected.minCells) ? candidate : selected
  ), undefined);
  const minCells = skill?.minCells ?? 1;
  const tier = minCells >= 6 ? 3 : minCells >= 4 ? 2 : 1;
  const scope = skill?.scope ?? (hero.skillType === 'TANK' || hero.skillType === 'BUFFER' ? 'all' : 'single');
  return { name: skill?.name ?? hero.skillName, icon: getSkillIcon(hero, skill), tier, scope };
}
