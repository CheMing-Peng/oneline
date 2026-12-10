import type { BossArtId } from '../types';

const art = import.meta.glob<string>('../assets/art/boss/future/*/*.webp', {
  eager: true, import: 'default', query: '?url',
});

export function futureBossArt(id: BossArtId) {
  const prefix = `../assets/art/boss/future/${id}/`;
  const banner = art[prefix + 'banner.webp'];
  return banner ? {
    banner,
    terminal: art[prefix + 'terminal.webp'],
    burn: art[prefix + 'terminal-burn.webp'],
    totem: art[prefix + 'totem.webp'],
  } : undefined;
}
