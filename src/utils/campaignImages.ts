import type { BossArtId } from '../types';
import { futureBossArt } from './bossArt';
import forestBanner from '../assets/art/boss/forest-banner.webp';
import gearBanner from '../assets/art/boss/gear-banner.webp';
import eclipseBanner from '../assets/art/boss/eclipse-banner.webp';
import forestTerminal from '../assets/art/battle/forest-terminal.jpg';
import forestBurn from '../assets/art/battle/forest-terminal-burn.jpg';
import gearTerminal from '../assets/art/battle/gear-terminal.png';
import gearBurn from '../assets/art/battle/gear-terminal-burn.jpg';
import eclipseTerminal from '../assets/art/battle/eclipse-terminal.png';
import eclipseBurn from '../assets/art/battle/eclipse-terminal-burn.jpg';
import forestScene from '../assets/art/battle/forest-scene.jpg';
import fogLeft from '../assets/art/screens/map-layers/large-mist-left.webp';
import fogRight from '../assets/art/screens/map-layers/large-mist-right.webp';
import muster from '../assets/art/screens/ink-muster.jpg';
import panel from '../assets/art/screens/ink-panel.jpg';
import startFrame from '../assets/art/battle/muster-start-frame.png';
import heroDetail from '../assets/art/screens/hero.webp';
import bossDetail from '../assets/art/screens/boss-detail.webp';
import victory from '../assets/art/screens/ink-victory.jpg';
import defeat from '../assets/art/screens/ink-defeat.jpg';
import party from '../assets/art/screens/party-roster.webp';
import rules from '../assets/art/screens/rules.webp';
import confirmation from '../assets/art/screens/confirmation.webp';

const battleArt = import.meta.glob<string>([
  '../assets/art/battle/*.{png,jpg,svg}',
  '!../assets/art/battle/*-terminal*',
  '!../assets/art/battle/{auto-button,hero-health-fill,hero-health-track,hero-meter,muster-cancel-frame,terminal-bloom,stroke-turn,stroke-tip,stroke-straight,stroke-grain,skill-ink-fan,nameplate}.png',
  '../assets/art/boss/future/mechanics/*.webp',
  '../assets/art/skills/*.png',
], { eager: true, import: 'default', query: '?url' });
const portraitsAndMarks = Object.values(import.meta.glob<string>([
  '../assets/art/heroes/*.jpg', '../assets/art/totem/*.svg',
], { eager: true, import: 'default', query: '?url' }));

export const bossBanners = { forest: forestBanner, gear: gearBanner, eclipse: eclipseBanner };
const bossTerminals = {
  forest: [forestTerminal, forestBurn],
  gear: [gearTerminal, gearBurn],
  eclipse: [eclipseTerminal, eclipseBurn],
};
const musterArt = [muster, panel, startFrame, heroDetail, bossDetail, ...portraitsAndMarks];
const sharedBattleArt = [
  ...Object.values(battleArt), ...portraitsAndMarks, panel, heroDetail, bossDetail, victory, defeat, party, rules, confirmation,
];

export const prologueImages = [forestScene, fogLeft, fogRight, startFrame];

export function musterImages(id: BossArtId) {
  return [...musterArt, futureBossArt(id)?.banner ?? bossBanners[id as keyof typeof bossBanners]].filter(Boolean);
}

export function battleImages(id: BossArtId) {
  const art = futureBossArt(id);
  return [...sharedBattleArt, ...(art ? Object.values(art) : [
    bossBanners[id as keyof typeof bossBanners], ...bossTerminals[id as keyof typeof bossTerminals],
  ])];
}
