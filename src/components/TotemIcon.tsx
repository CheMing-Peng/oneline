import React from 'react';
import type { BossArtId } from '../types';
import { futureBossArt } from '../utils/bossArt';
import sun from '../assets/art/totem/hero-sun.svg';
import crest from '../assets/art/totem/hero-crest.svg';
import wind from '../assets/art/totem/hero-wind.svg';
import horns from '../assets/art/totem/hero-horns.svg';
import shield from '../assets/art/totem/hero-shield.svg';
import echo from '../assets/art/totem/hero-echo.svg';
import forest from '../assets/art/totem/boss-forest.svg';
import gear from '../assets/art/totem/boss-gear.svg';
import eclipse from '../assets/art/totem/boss-eclipse.svg';

const heroMarks = [sun, crest, wind, horns, shield, echo];
const bossMarks: Partial<Record<BossArtId, string>> = { forest, gear, eclipse };

export function TotemIcon({ id, className = '' }: { id: number; className?: string }) {
  const mark = heroMarks[id];
  if (!mark) return null;
  return <img aria-hidden="true" alt="" draggable={false} className={'hero-totem ' + className} src={mark} />;
}

export function BossTotem({ id, className = '' }: { id: BossArtId; className?: string }) {
  return <img aria-hidden="true" alt="" draggable={false} className={'boss-totem ' + className} src={futureBossArt(id)?.totem ?? bossMarks[id]} />;
}
