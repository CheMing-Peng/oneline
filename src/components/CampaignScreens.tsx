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

export const LAST_OPEN_STAGE = 3;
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
const mapRevealStages = [2, 3] as const;
const stageBrushGlyphs = import.meta.glob<string>('../assets/art/screens/map-layers/stage-brush-*.png', {
  eager: true, import: 'default', query: '?url',
});
// Large fog banks follow the terrain. Depth determines what can occlude each bank.
const mapFog = [
  ['upper-far-left', 'far', mapMistLeft, 3, -22, 16, 83, -30, .60],
  ['upper-far-right', 'far', mapMistRight, 3, 40, 24, 82, 31, .65],
  ['lower-far-right', 'far', mapMistRight, 2, 40, 52, 78, 33, .72],
  ['upper-path-left', 'path', mapMistLeft, 3, -14, 34, 91, -59, .88],
  ['upper-path-right', 'path', mapMistRight, 3, 38, 42, 77, 57, .74],
  ['lower-path-left', 'path', mapMistLeft, 2, -16, 55, 85, -62, .78],
  ['lower-path-right', 'path', mapMistRight, 2, 30, 58, 88, 60, .95],
  ['lower-near-left', 'near', titleNearMistLeft, 2, -2.2, 67.8, 74, -37, .85],
] as const;
// Scroll windows are measured from the bottom of the long scroll to its summit.
const summitReveal = [.84, .985] as const;
const upperFogBanks = [
  ['terrace-left', 'path', terraceMistLeft, -26, 30, 91, -64, .88, .29, .54],
  ['terrace-right', 'far', terraceMistRight, 31, 21, 94, 57, .96, .42, .68],
  ['summit-left', 'path', summitMistLeft, -24, 8, 91, -59, .89, .57, .82],
  ['road-center', 'path', roadCenterMist, 20, 29, 65, 0, .86, .42, .72],
  ['summit-gate-left', 'path', summitGateMistLeft, -28, -5, 98, -62, .96, ...summitReveal],
  ['summit-right', 'path', summitMistRight, 25, -4, 97, 62, .96, ...summitReveal],
] as const;
const campaignFogArt = [
  ['entry-left', 'path', mapMistLeft, -24, 72, 78, -56, .78, '--fog-entry'],
  ['entry-right', 'path', mapMistRight, 32, 74, 82, 52, .78, '--fog-entry'],
  ...mapFog.map(([key, depth, src, stage, x, y, width, travel, density]) =>
    [key, depth, src, x, y, width, travel, density, `--fog-${stage}-${depth}`] as const),
  ...upperFogBanks.map(([key, depth, src, x, y, width, travel, density]) =>
    [key, depth, src, x, y, width, travel, density, `--fog-${key}`] as const),
];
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

export function CampaignTitle({ start }: { start: () => void }) {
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
      <p className="campaign-title-motto">
        <span aria-hidden="true">意到運筆</span>
        <span aria-hidden="true">一炁成符</span>
        <span className="campaign-accessible-text">意到運筆，一炁成符</span>
      </p>
      <button type="button" className="campaign-start" onClick={start}>
        <span className="campaign-accessible-text">開始遊戲</span>
      </button>
    </section>
  );
}

export function CampaignMap({ cleared, focusStage, back, select }: {
  cleared: number; focusStage: number; back: () => void; select: (stage: number) => void;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [revealedStages, setRevealedStages] = useState<ReadonlySet<number>>(() => new Set());
  const [entrySettled, setEntrySettled] = useState(false);
  const [eyeAwake, setEyeAwake] = useState(false);
  const [summitAwake, setSummitAwake] = useState(false);
  const [hint, setHint] = useState<{ stage: number; text: string } | null>(null);
  const visibleThrough = Math.max(focusStage, Math.min(cleared + 1, LAST_OPEN_STAGE));

  useLayoutEffect(() => {
    const scroller = viewport.current;
    const node = scroller?.querySelector<HTMLButtonElement>(`[data-stage="${focusStage}"]`);
    heading.current?.focus({ preventScroll: true });
    if (!scroller || !node) return;
    const map = scroller.querySelector<HTMLDivElement>('.campaign-scroll-art');
    if (!map) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const opened = new Set<number>();
    const openedBanks = new Set<string>();
    let home = 0;
    let height = 0;
    let artHeight = 0;
    let lastClimb = 0;
    let entering = true;
    let entryStart: number | undefined;
    let eyeTimer = 0;
    let summitTimer: number | undefined;
    let summitAwakened = false;
    let ranges: Array<{ stage: number; start: number; end: number }> = [];
    let frame = 0;

    function readLayout() {
      if (!scroller || !node || !map) return;
      height = scroller.clientHeight;
      artHeight = map.offsetHeight;
      home = Math.min(Math.max(0, scroller.scrollHeight - height), Math.max(0, node.offsetTop - height * .65));
      ranges = mapRevealStages.map(stage => {
        const distance = node.offsetTop - artHeight * scrollNodes[stage - 1][1] / 3200;
        const end = Math.min(home, Math.max(height * .11, distance - height * .085));
        return {
          stage,
          start: Math.max(0, Math.min(end * .8, distance - height * .30)),
          end,
        };
      });
    }

    function paintRouteFog(stage: number, progress: number) {
      map?.style.setProperty(`--fog-${stage}-near`, String(revealPhase(progress, 0, .63)));
      map?.style.setProperty(`--fog-${stage}-path`, String(revealPhase(progress, .15, .91)));
      map?.style.setProperty(`--fog-${stage}-far`, String(revealPhase(progress, .35, 1)));
    }

    function paintReveal() {
      frame = 0;
      if (!scroller || !map || !height) return;
      if (scroller.clientHeight !== height || map.offsetHeight !== artHeight) return;
      const travel = home - scroller.scrollTop;
      const canClimb = home > 1;
      const climbed = canClimb ? travel / home : 1;
      lastClimb = canClimb ? climbed : 0;
      let changed = false;

      for (const [key, , , , , , , , start, end] of upperFogBanks) {
        if (openedBanks.has(key)) continue;
        const amount = reducedMotion.matches ? 1 : revealPhase(climbed, start, end);
        map.style.setProperty(`--fog-${key}`, String(amount));
        if (amount === 1) openedBanks.add(key);
      }

      for (const { stage, start, end } of ranges) {
        if (opened.has(stage)) continue;
        const complete = !canClimb || reducedMotion.matches || travel >= end;
        const progress = complete ? 1 : Math.max(0, (travel - start) / (end - start));
        paintRouteFog(stage, progress);
        if (complete) {
          opened.add(stage);
          changed = true;
        }
      }
      for (let stage = LAST_OPEN_STAGE + 1; stage <= scrollNodes.length; stage++) {
        if (opened.has(stage)) continue;
        const end = .20 + (stage - LAST_OPEN_STAGE - 1) * .093;
        const [start, finish] = stage === summitStage ? summitReveal : [end - .12, end];
        const amount = reducedMotion.matches ? 1 : revealPhase(climbed, start, finish);
        map.style.setProperty(`--fog-node-${stage}`, String(amount));
        if (amount === 1) {
          opened.add(stage);
          changed = true;
        }
      }
      const atSummit = canClimb && climbed >= summitReveal[1];
      if (!atSummit) {
        window.clearTimeout(summitTimer);
        summitTimer = undefined;
      } else if (!summitAwakened && summitTimer === undefined) {
        const awaken = () => {
          summitAwakened = true;
          setSummitAwake(true);
        };
        if (reducedMotion.matches) awaken();
        else summitTimer = window.setTimeout(awaken, 1000);
      }
      if (changed) setRevealedStages(new Set(opened));
    }

    function scheduleReveal() {
      if (!entering && !frame) frame = window.requestAnimationFrame(paintReveal);
    }

    function entryFrom() {
      if (!scroller) return home;
      const bottom = Math.max(0, scroller.scrollHeight - height);
      return bottom - home >= height * .08
        ? Math.min(bottom, home + height * .20)
        : Math.max(0, home - height * .20);
    }

    const entryArt = Array.from<HTMLImageElement>(map.querySelectorAll<HTMLImageElement>(
      '.campaign-map-base, [data-fog-bank^="entry-"], [data-stage="1"] img',
    ));
    const entryLoadDeadline = performance.now() + 1300;

    function finishEntry() {
      if (!scroller || !map) return;
      entering = false;
      scroller.scrollTop = home;
      map.style.setProperty('--fog-entry', '1');
      for (const stage of mapRevealStages) {
        if (stage > focusStage) continue;
        paintRouteFog(stage, 1);
        opened.add(stage);
      }
      setRevealedStages(new Set(opened));
      setEntrySettled(true);
      if (reducedMotion.matches) setEyeAwake(true);
      else eyeTimer = window.setTimeout(() => setEyeAwake(true), 1000);
      paintReveal();
    }

    function animateEntry(now: number) {
      if (!scroller || !map) return;
      frame = 0;
      if (reducedMotion.matches) {
        finishEntry();
        return;
      }
      if (entryStart === undefined && !entryArt.every(img => img.complete) && now < entryLoadDeadline) {
        frame = window.requestAnimationFrame(animateEntry);
        return;
      }
      entryStart ??= now;
      const progress = Math.min(1, (now - entryStart) / 720);
      if (progress === 1) {
        finishEntry();
        return;
      }
      const start = entryFrom();
      const eased = revealPhase(progress, 0, 1);
      scroller.scrollTop = start + (home - start) * eased;
      map.style.setProperty('--fog-entry', String(eased));
      for (const stage of mapRevealStages) {
        if (stage <= focusStage) paintRouteFog(stage, eased);
      }
      frame = window.requestAnimationFrame(animateEntry);
    }

    function resize() {
      if (!scroller) return;
      readLayout();
      if (!entering) scroller.scrollTop = home * (1 - lastClimb);
      scheduleReveal();
    }

    readLayout();
    setEntrySettled(false);
    setEyeAwake(false);
    setSummitAwake(false);
    setRevealedStages(new Set());
    for (const [key] of upperFogBanks) map.style.setProperty(`--fog-${key}`, '0');
    for (const stage of mapRevealStages) paintRouteFog(stage, 0);
    for (let stage = LAST_OPEN_STAGE + 1; stage <= scrollNodes.length; stage++) {
      map.style.removeProperty(`--fog-node-${stage}`);
    }
    scroller.scrollTop = reducedMotion.matches ? home : entryFrom();
    map.style.setProperty('--fog-entry', '0');
    if (reducedMotion.matches) finishEntry();
    else frame = window.requestAnimationFrame(animateEntry);
    scroller.addEventListener('scroll', scheduleReveal, { passive: true });
    reducedMotion.addEventListener('change', scheduleReveal);
    const observer = new ResizeObserver(resize);
    observer.observe(scroller);
    observer.observe(map);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(eyeTimer);
      window.clearTimeout(summitTimer);
      scroller.removeEventListener('scroll', scheduleReveal);
      reducedMotion.removeEventListener('change', scheduleReveal);
      observer.disconnect();
    };
  }, [focusStage]);

  return (
    <section className="campaign-map" aria-labelledby="campaign-map-title">
      <h1 id="campaign-map-title" ref={heading} tabIndex={-1} className="campaign-accessible-text">關卡地圖</h1>
      <div className="campaign-map-scroll" ref={viewport} tabIndex={0} role="region" data-entry-settled={entrySettled} aria-label="沿山路滑動查看關卡">
        <div className="campaign-scroll-art">
          <img className="campaign-map-base" src={mapArt} width={900} height={3200} alt="" fetchPriority="high" />
          <img className="campaign-map-summit-eye" data-awake={summitAwake} src={summitSkyEye} alt="" />
          {campaignFogArt.map(([key, depth, src, x, y, width, travel, density, progressVar]) => (
            <img key={key} data-fog-bank={key} src={src} alt="" className={`campaign-map-fog campaign-map-fog-${depth}`}
              style={{ left: `${x}%`, top: `${y}%`, width: `${width}%`,
                '--fog-progress': `var(${progressVar}, 0)`, '--fog-travel': `${travel}%`, '--fog-density': density } as CSSProperties} />
          ))}
          {mapOccluders.map(([depth, src, x, y, width]) => (
            <img key={src} src={src} alt="" className={`campaign-map-occluder campaign-map-occluder-${depth}`}
              style={{ left: `${x / 9}%`, top: `${y / 32}%`, width: `${width / 9}%` }} />
          ))}
          {scrollNodes.map(([x, y], index) => {
            const stage = index + 1;
            const state = stage > LAST_OPEN_STAGE ? 'future' : stage <= cleared ? 'cleared' : stage === cleared + 1 ? 'ready' : 'locked';
            const status = { future: '尚未開放', cleared: '已通關，可重玩', ready: '可挑戰', locked: `先通過第 ${stage - 1} 關` }[state];
            const covered = (stage === 2 || stage === 3) && stage > visibleThrough && !revealedStages.has(stage);
            const summit = stage === summitStage;
            const awake = summit ? summitAwake : state === 'cleared' || (state === 'ready' && eyeAwake);
            const fogProgress = stage === 1 ? '--fog-entry' : stage <= LAST_OPEN_STAGE
              ? `--fog-${stage}-path` : `--fog-node-${stage}`;
            return (
              <button key={stage} type="button" className={`campaign-node campaign-node-${state}${summit ? ' campaign-node-summit' : ''}`}
                data-stage={stage} aria-label={`${summit ? '神廟終關' : `第 ${stage} 關`}，${status}`}
                disabled={covered || !entrySettled || (state === 'ready' && !awake) ||
                  (state === 'future' && !revealedStages.has(stage))}
                data-covered={covered} data-awake={awake}
                style={{ '--node-x': `${x / 9}%`, '--node-y': `${y / 32}%`,
                  '--node-fog-reveal': `var(${fogProgress}, 0)` } as CSSProperties}
                onClick={() => state === 'ready' || state === 'cleared' ? select(stage) : setHint({ stage, text: status })}>
                {!summit && <>
                  <img className="campaign-node-eye campaign-node-eye-closed" src={stageEyeClosed} alt="" />
                  <img className="campaign-node-eye campaign-node-eye-open" src={stageEyeOpen} alt="" />
                </>}
                {!summit && <span className="campaign-node-pupil" aria-hidden="true">
                  <img src={stageBrushGlyphs[`../assets/art/screens/map-layers/stage-brush-${stage}.png`]} alt="" />
                </span>}
                {(state === 'ready' || summit) && <span className="campaign-eye-flash campaign-node-flash" aria-hidden="true" />}
                <img className="campaign-node-veil" src={roadCenterMist} alt="" />
              </button>
            );
          })}
        </div>
      </div>
      {summitAwake && <span className="campaign-summit-light" aria-hidden="true" />}
      <div className="campaign-map-message" role="status">
        {hint ? <button type="button" onClick={() => setHint(null)} aria-label="關閉關卡提示">{hint.stage === summitStage ? '神廟終關' : `第 ${hint.stage} 關`} · {hint.text}</button>
          : cleared === LAST_OPEN_STAGE ? <span>已完成目前開放關卡</span> : null}
      </div>
      <button type="button" className="campaign-map-back" onClick={back}><ArrowLeft size={16} aria-hidden="true" />返回</button>
    </section>
  );
}
