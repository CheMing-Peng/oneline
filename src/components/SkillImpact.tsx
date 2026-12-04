import type { SkillIconKind } from '../types';
import { preload } from 'react-dom';
import physical from '../assets/art/skills/impact-physical.png';
import magic from '../assets/art/skills/impact-magic.png';
import recovery from '../assets/art/skills/impact-recovery.png';
import defense from '../assets/art/skills/impact-defense.png';

const artwork = { physical, magic, recovery, defense };

export function preloadSkillImpacts() {
  for (const src of Object.values(artwork)) preload(src, { as: 'image' });
}

export function renderSkillImpact(kind: SkillIconKind, key: string) {
  return <img key={key} src={artwork[kind]} className={`skill-impact skill-impact-${kind}`} alt="" aria-hidden="true" />;
}
