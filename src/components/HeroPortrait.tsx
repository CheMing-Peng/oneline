import sun from '../assets/art/heroes/sun.jpg';
import crest from '../assets/art/heroes/crest.jpg';
import wind from '../assets/art/heroes/wind.jpg';
import horns from '../assets/art/heroes/horns.jpg';
import shield from '../assets/art/heroes/shield.jpg';
import echo from '../assets/art/heroes/echo.jpg';
import type { CSSProperties } from 'react';

const portraits = [
  { image: sun, rowFocus: '28%' },
  { image: crest, rowFocus: '29%' },
  { image: wind, rowFocus: '32%' },
  { image: horns, rowFocus: '52%' },
  { image: shield, rowFocus: '17%' },
  { image: echo, rowFocus: '18%' },
];

export function HeroPortrait({ id, className = '' }: { id: number; className?: string }) {
  const portrait = portraits[id];
  if (!portrait) return null;
  return <img className={`hero-portrait ${className}`} src={portrait.image} alt="" draggable={false} width="480" height="480"
    style={{ '--portrait-row-focus': portrait.rowFocus } as CSSProperties} />;
}
