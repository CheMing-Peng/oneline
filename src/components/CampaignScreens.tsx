import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowLeft } from 'lucide-react';
import titleArt from '../assets/art/screens/chengfu-title.jpg';
import titleSky from '../assets/art/screens/title-layers/sky.webp';
import titleClosedEye from '../assets/art/screens/title-layers/eye-closed.webp';
import titleTemple from '../assets/art/screens/title-layers/temple.webp';
import titleMistLeft from '../assets/art/screens/title-layers/mist-left.webp';
import titleMistRight from '../assets/art/screens/title-layers/mist-right.webp';
import titleForeground from '../assets/art/screens/title-layers/foreground.webp';
import titleNearMistLeft from '../assets/art/screens/title-layers/near-mist-left.webp';
import titleNearMistRight from '../assets/art/screens/title-layers/near-mist-right.webp';
import titleInterface from '../assets/art/screens/title-layers/interface.webp';
import mapArt from '../assets/art/screens/map-layers/stone-ascent.webp';
import mapMistLeft from '../assets/art/screens/map-layers/large-mist-left.webp';
import mapMistRight from '../assets/art/screens/map-layers/large-mist-right.webp';
import terraceMistLeft from '../assets/art/screens/map-layers/terrace-mist-left.webp';
import terraceMistRight from '../assets/art/screens/map-layers/terrace-mist-right.webp';
import summitMistLeft from '../assets/art/screens/map-layers/summit-mist-left.webp';
import summitMistRight from '../assets/art/screens/map-layers/summit-mist-right.webp';
import summitGateMistLeft from '../assets/art/screens/map-layers/summit-gate-mist-left.webp';
import roadCenterMist from '../assets/art/screens/map-layers/road-center-mist.webp';
import mapPavilion from '../assets/art/screens/map-layers/pavilion.webp';
import upperPavilion from '../assets/art/screens/map-layers/upper-pavilion.webp';
import mapShrine from '../assets/art/screens/map-layers/trail-shrine.webp';
import mapRock from '../assets/art/screens/map-layers/rock-shoulder.webp';
import mapTree from '../assets/art/screens/map-layers/river-maple.webp';
import stageEyeOpen from '../assets/art/screens/map-layers/stage-ink-eye-open.png';
import stageEyeClosed from '../assets/art/screens/map-layers/stage-ink-eye-closed.png';
import summitSkyEye from '../assets/art/screens/map-layers/summit-sky-eye.webp';

export const LAST_OPEN_STAGE = 11;
const storageKey = 'chengfu-campaign-v1';
const defaultTeam = [0, 1, 2, 3];

export function readCampaign(): { cleared: number; team: number[] } {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? '{}');
    const team = saved?.team;
    return {
      cleared: Number.isInteger(saved?.cleared) ? Math.max(0, Math.min(LAST_OPEN_STAGE, saved.cleared)) : 0,
      team: Array.isArray(team) && team.length === 4 && new Set(team).size === 4 &&
        team.every(id => Number.isInteger(id) && id >= 0 && id < 6) ? team : defaultTeam,
    };
  } catch {
    return { cleared: 0, team: defaultTeam };
  }
}

export function saveCampaign(cleared: number, team: number[]) {
  try {
    localStorage.setItem(storageKey, JSON.stringify({ cleared, team }));
  } catch {
    // In-session progress is still available when browser storage is blocked.
  }
}

// Center each regular stage on the path at 275px intervals on the 900 × 3200 map.
const scrollNodes = [
  [520, 2920], [475, 2645], [332, 2370], [444, 2095], [196, 1820], [309, 1545],
  [585, 1270], [365, 995], [398, 720], [496, 445], [466, 112],
];
const summitStage = scrollNodes.length;
const stageBrushGlyphs = import.meta.glob<string>('../assets/art/screens/map-layers/stage-brush-*.png', {
  eager: true, import: 'default', query: '?url',
});
// Stagger whole banks by the first playable stop they cover.
const campaignFogArt = [
  ['entry-left', 'path', mapMistLeft, -24, 72, 78, -68, .78, 1],
  ['entry-right', 'path', mapMistRight, 32, 74, 82, 66, .78, 1],
  ['upper-far-left', 'far', mapMistLeft, -22, 16, 83, -42, .60, 5],
  ['upper-far-right', 'far', mapMistRight, 40, 24, 82, 42, .65, 4],
  ['lower-far-right', 'far', mapMistRight, 40, 50, 78, 46, .72, 2],
  ['upper-path-left', 'path', mapMistLeft, -14, 35, 91, -72, .88, 3],
  ['upper-path-right', 'path', mapMistRight, 38, 42, 77, 66, .74, 3],
  ['lower-path-left', 'path', mapMistLeft, -16, 49, 85, -74, .78, 2],
  ['lower-path-right', 'path', mapMistRight, 30, 45, 88, 70, .95, 2],
  ['lower-near-left', 'near', titleNearMistLeft, -2.2, 67.8, 74, -55, .85, 3],
  ['terrace-left', 'path', terraceMistLeft, -26, 26, 91, -72, .88, 4],
  ['terrace-right', 'far', terraceMistRight, 31, 21, 94, 69, .96, 7],
  ['road-center', 'path', roadCenterMist, 20, 28, 65, 92, .86, 6],
  ['summit-left', 'path', summitMistLeft, -24, 0, 91, -72, .89, 7],
  ['summit-right', 'path', summitMistRight, 25, -19, 97, 72, .96, 9],
  ['summit-gate-left', 'path', summitGateMistLeft, -28, -35, 98, -75, .96, 11],
] as const;

// Tight pixel crops retain the original scene positions, including the gaps between pavilion columns.
const mapOccluders = [
  ['middle', mapPavilion, 482, 1675, 418],
  ['near', upperPavilion, 0, 630, 385],
  ['middle', mapShrine, 0, 2495, 441],
  ['near', mapRock, 0, 2080, 401],
  ['near', mapTree, 435, 2260, 365],
] as const;

function revealPhase(progress: number, start: number, end: number) {
  const amount = Math.max(0, Math.min(1, (progress - start) / (end - start)));
  return amount * amount * (3 - 2 * amount);
}

const titleLayers = [
  ['sky', titleSky],
  ['closed-eye', titleClosedEye],
  ['temple', titleTemple],
  ['mist-left', titleMistLeft],
  ['mist-right', titleMistRight],
  ['foreground', titleForeground],
  ['near-mist-left', titleNearMistLeft],
  ['near-mist-right', titleNearMistRight],
  ['lettering', titleInterface],
  ['interface', titleInterface],
] as const;

export const titleImages = [titleArt, ...titleLayers.map(([, url]) => url)];
export const mapImages = [
  mapArt, summitSkyEye, stageEyeOpen, stageEyeClosed, roadCenterMist,
  ...Object.values(stageBrushGlyphs),
  ...campaignFogArt.map(([, , url]) => url),
  ...mapOccluders.map(([, url]) => url),
];

export function CampaignTitle({ start, replay }: { start: () => void; replay: () => void }) {
  const [loadedLayers, setLoadedLayers] = useState(0);
  const ready = loadedLayers === titleLayers.length;

  return (
    <section className="campaign-title" data-art-ready={ready} aria-labelledby="campaign-title">
      {!ready && <img className="campaign-title-fallback" src={titleArt} alt="" fetchPriority="high" />}
      <div className="campaign-title-layers" aria-hidden="true">
        {titleLayers.map(([layer, src]) => (
          <img key={layer} className={`campaign-title-layer title-layer-${layer}`} src={src} alt=""
            onLoad={() => setLoadedLayers(count => count + 1)} />
        ))}
        <span className="campaign-eye-flash" />
      </div>
      <h1 id="campaign-title" className="campaign-accessible-text">成符</h1>
      <p className="campaign-title-motto">意到運筆，一炁成符</p>
      <button type="button" className="campaign-start" onClick={start}>
        <span className="campaign-accessible-text">開始遊戲</span>
      </button>
      <button type="button" className="campaign-replay" onClick={replay}>重看開場</button>
    </section>
  );
}

export function CampaignMap({ cleared, focusStage, back, select, replayTutorial }: {
  cleared: number; focusStage: number; back: () => void; select: (stage: number) => void; replayTutorial: () => void;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [entrySettled, setEntrySettled] = useState(false);
  const [eyeAwake, setEyeAwake] = useState(false);
  const [summitAwake, setSummitAwake] = useState(false);
  const summitUnlocked = cleared >= summitStage - 1;
  const fullyCleared = cleared >= summitStage;
  const availableStage = Math.min(cleared + 1, LAST_OPEN_STAGE);

  useLayoutEffect(() => {
    const scroller = viewport.current;
    const map = scroller?.querySelector<HTMLDivElement>('.campaign-scroll-art');
    if (!scroller || !map) return;
    heading.current?.focus({ preventScroll: true });

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const entryArt = Array.from<HTMLImageElement>(map.querySelectorAll(
      '.campaign-map-base, [data-fog-bank^="entry-"]',
    ));
    const loadDeadline = performance.now() + 1300;
    let top = 0;
    let home = 0;
    let bottom = 0;
    let artHeight = 0;
    let viewHeight = 0;
    let duration = 0;
    let entryStart: number | undefined;
    let entered = false;
    let frame = 0;
    let eyeTimer: number | undefined;
    let summitTimer: number | undefined;
    let summitOpened = false;

    function stageOffset(stage: number) {
      return Math.max(0, Math.min(artHeight - viewHeight,
        artHeight * scrollNodes[stage - 1][1] / 3200 - viewHeight * .56));
    }

    function readLayout() {
      if (!scroller || !map) return;
      const previousOffset = scroller.scrollTop + top;
      artHeight = map.offsetHeight;
      viewHeight = scroller.clientHeight;
      top = Math.floor(stageOffset(availableStage));
      bottom = Math.max(0, artHeight - viewHeight - top);
      home = Math.min(bottom, Math.max(0, stageOffset(Math.min(focusStage, availableStage)) - top));
      map.style.marginTop = `-${top}px`;
      duration = Math.min(2700, 1050 + (bottom - home) / Math.max(1, viewHeight) * 650);
      scroller.scrollTop = entered ? previousOffset - top : bottom;
    }

    function stageReveal(stage: number, progress: number) {
      if (stage > availableStage) return 0;
      if (progress === 1) return 1;
      const travel = bottom - home;
      const stageDistance = bottom + top - stageOffset(stage);
      const arrival = travel > 1 ? Math.max(0, Math.min(1, stageDistance / travel)) : 1;
      const end = travel > 1 ? Math.min(.9, Math.max(.26, arrival)) : .9;
      return revealPhase(progress, Math.max(0, end - .34), end);
    }

    function paintFog(progress: number) {
      if (!map) return;
      const paint = (name: string, amount: number) => map.style.setProperty(name, String(amount));
      for (const [name, depth, , , , , , , stage] of campaignFogArt) {
        const amount = stageReveal(stage, progress);
        paint(`--fog-${name}`, depth === 'far' ? revealPhase(amount, .18, 1) : amount);
      }
      for (let stage = 1; stage <= availableStage; stage++) {
        paint(`--fog-node-${stage}`, stageReveal(stage, progress));
      }
    }

    function checkSummit() {
      if (!scroller || !entered || !summitUnlocked || fullyCleared || summitOpened) return;
      if (scroller.scrollTop > viewHeight * .16) {
        window.clearTimeout(summitTimer);
        summitTimer = undefined;
        return;
      }
      if (summitTimer !== undefined) return;
      const awaken = () => {
        summitOpened = true;
        setSummitAwake(true);
      };
      if (motion.matches) awaken();
      else summitTimer = window.setTimeout(awaken, 650);
    }

    function finishEntry() {
      if (!scroller) return;
      entered = true;
      scroller.scrollTop = home;
      paintFog(1);
      setEntrySettled(true);
      if (motion.matches) setEyeAwake(true);
      else if (!fullyCleared) eyeTimer = window.setTimeout(() => setEyeAwake(true), 450);
      checkSummit();
    }

    function animateEntry(now: number) {
      if (!scroller) return;
      if (motion.matches) {
        finishEntry();
        return;
      }
      if (entryStart === undefined && entryArt.some(img => !img.complete) && now < loadDeadline) {
        frame = window.requestAnimationFrame(animateEntry);
        return;
      }
      entryStart ??= now;
      const progress = Math.min(1, (now - entryStart) / duration);
      if (progress === 1) {
        finishEntry();
        return;
      }
      scroller.scrollTop = bottom + (home - bottom) * revealPhase(progress, 0, 1);
      paintFog(revealPhase(progress, 0, 1));
      frame = window.requestAnimationFrame(animateEntry);
    }

    readLayout();
    setEntrySettled(false);
    setEyeAwake(false);
    setSummitAwake(false);
    paintFog(0);
    if (motion.matches) finishEntry();
    else frame = window.requestAnimationFrame(animateEntry);

    scroller.addEventListener('scroll', checkSummit, { passive: true });
    const observer = new ResizeObserver(readLayout);
    observer.observe(scroller);
    observer.observe(map);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(eyeTimer);
      window.clearTimeout(summitTimer);
      scroller.removeEventListener('scroll', checkSummit);
      observer.disconnect();
    };
  }, [availableStage, focusStage, fullyCleared, summitUnlocked]);

  return (
    <section className="campaign-map" aria-labelledby="campaign-map-title">
      <h1 id="campaign-map-title" ref={heading} tabIndex={-1} className="campaign-accessible-text">關卡地圖</h1>
      <div className="campaign-map-scroll" ref={viewport} tabIndex={0} role="region" data-entry-settled={entrySettled} aria-label="沿山路滑動查看關卡">
        <div className="campaign-scroll-art">
          <img className="campaign-map-base" src={mapArt} width={900} height={3200} alt="" fetchPriority="high" />
          <img className="campaign-map-summit-eye" data-awake={summitUnlocked && (fullyCleared || summitAwake)} data-cleared={fullyCleared} src={summitSkyEye} alt="" />
          {campaignFogArt.map(([key, depth, src, x, y, width, travel, density]) => (
            <img key={key} data-fog-bank={key} src={src} alt="" className={`campaign-map-fog campaign-map-fog-${depth}`}
              style={{ left: `${x}%`, top: `${y}%`, width: `${width}%`,
                '--fog-progress': `var(--fog-${key}, 0)`, '--fog-travel': `${travel}%`, '--fog-density': density } as CSSProperties} />
          ))}
          {mapOccluders.map(([depth, src, x, y, width]) => (
            <img key={src} src={src} alt="" className={`campaign-map-occluder campaign-map-occluder-${depth}`}
              style={{ left: `${x / 9}%`, top: `${y / 32}%`, width: `${width / 9}%` }} />
          ))}
          {scrollNodes.map(([x, y], index) => {
            const stage = index + 1;
            const state = stage <= cleared ? 'cleared' : stage === cleared + 1 ? 'ready' : 'locked';
            const status = { cleared: '已通關，可重玩', ready: '可挑戰', locked: `先通過第 ${stage - 1} 關` }[state];
            if (stage > availableStage) return null;
            const summit = stage === summitStage;
            const awake = summit ? summitUnlocked && (fullyCleared || summitAwake) : state === 'cleared' || (state === 'ready' && eyeAwake);
            return (
              <button key={stage} type="button" className={`campaign-node campaign-node-${state}${summit ? ' campaign-node-summit' : ''}`}
                data-stage={stage} aria-label={`${summit ? '神廟終關' : `第 ${stage} 關`}，${status}`}
                disabled={!entrySettled || !awake}
                data-awake={awake}
                style={{ '--node-x': `${x / 9}%`, '--node-y': `${y / 32}%`,
                  '--node-fog-reveal': `var(--fog-node-${stage}, 0)` } as CSSProperties}
                onClick={() => select(stage)}>
                {!summit && <>
                  <img className="campaign-node-eye campaign-node-eye-closed" src={stageEyeClosed} alt="" />
                  <img className="campaign-node-eye campaign-node-eye-open" src={stageEyeOpen} alt="" />
                </>}
                {!summit && <span className="campaign-node-pupil" aria-hidden="true">
                  <img src={stageBrushGlyphs[`../assets/art/screens/map-layers/stage-brush-${stage}.png`]} alt="" />
                </span>}
                {state === 'ready' && <span className="campaign-eye-flash campaign-node-flash" aria-hidden="true" />}
                <img className="campaign-node-veil" src={roadCenterMist} alt="" />
              </button>
            );
          })}
        </div>
      </div>
      {summitUnlocked && !fullyCleared && summitAwake && <span className="campaign-summit-light" aria-hidden="true" />}
      <div className="campaign-map-message" role="status">
        {fullyCleared && <span>已完成目前開放關卡</span>}
      </div>
      <button type="button" className="campaign-map-tutorial" onClick={replayTutorial}>重看教學</button>
      <button type="button" className="campaign-map-back" onClick={back}><ArrowLeft size={16} aria-hidden="true" />返回</button>
    </section>
  );
}
