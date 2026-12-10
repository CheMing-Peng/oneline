import { SkillIcon } from './SkillIcon';
import { isStorySurfaceTap, StoryCue, useStoryExit } from './StoryCue';
import { useEffect, useRef, useState } from 'react';
import fogLeft from '../assets/art/screens/map-layers/large-mist-left.webp';
import fogRight from '../assets/art/screens/map-layers/large-mist-right.webp';
import type { EnemyBoss, EnemyMoveInstance, GamePuzzle, Position } from '../types';

const prologueKey = 'chengfu-prologue-v1';

export function hasSeenPrologue() {
  try {
    return localStorage.getItem(prologueKey) === '1';
  } catch {
    return false;
  }
}

export function rememberPrologue() {
  try {
    localStorage.setItem(prologueKey, '1');
  } catch {
    // The title screen still remembers the choice for this session.
  }
}

const origin = { r: 3, c: 0 };
const endPoint = { r: 0, c: 3 };
export const tutorialHeroId = 0;
export const tutorialPartnerId = 1;
const partner = { r: 1, c: 1 };
export const tutorialCheckpoint = 3;

export function sameTutorialCell(a: Position | undefined, b: Position | undefined) {
  return a !== undefined && b !== undefined && a.r === b.r && a.c === b.c;
}

export const tutorialPuzzle: GamePuzzle = {
  id: 'prologue',
  difficulty: 'EASY',
  heroPoints: { [tutorialHeroId]: origin, [tutorialPartnerId]: partner },
  endPoint,
  walkableCount: 16,
  solution: [origin, { r: 2, c: 0 }, { r: 2, c: 1 }, partner, { r: 1, c: 2 }, { r: 0, c: 2 }, endPoint],
  grid: Array.from({ length: 4 }, (_, r) => Array.from({ length: 4 }, (_, c) => {
    const position = { r, c };
    return { ...position, heroId: sameTutorialCell(position, origin) ? tutorialHeroId
      : sameTutorialCell(position, partner) ? tutorialPartnerId : undefined,
      isEnd: sameTutorialCell(position, endPoint), isObstacle: false };
  })),
};

const shove: EnemyMoveInstance = {
  name: '石壇震擊', damage: 6, duration: 3, resolveStep: 3,
  scope: 'single', kind: 'physical', icon: '', description: '輕擊一名存活英雄。',
};

export const tutorialBoss: EnemyBoss = {
  artId: 'forest', name: '石壇紅眼', maxHp: 80, currentHp: 80,
  shield: 0, avatar: '', movesPool: [shove], currentRoundMoves: [shove],
};

const lessons = {
  'inspect-intro': { title: '先看王的資訊', text: '要讓石壇重新亮起，得先打倒守在這裡的紅眼。牠會反擊，先點紅眼看牠第幾步出招。', next: 'inspect' },
  'draw-intro': { title: '從獸印起筆', text: '日輪螺紋獸會沿你畫的線出招。按住左下的螺紋，往上、再往右畫到第三個亮格，先鬆手。畫錯可往回拖。', next: 'draw' },
  'counter-intro': { title: '看懂紅色反擊圖示', text: '從起筆格算第 1 步。第 3 格的紅標代表王在第 3 步反擊，會打向一名存活英雄。同一步由王先出招。', next: 'chain-intro' },
  'chain-intro': { title: '走到下一隻獸印就交棒', text: '筆畫進到三冠的獸印，日輪就在上一格出招。三冠從第 4 格接手，連王格一起算共 4 格，在第 7 格發動 4 格招式。', next: 'release-intro' },
  'release-intro': { title: '連到王，鬆手出招', text: '從停筆處接著畫，經過三冠的獸印，再連到紅眼。鬆手讓兩隻獸依序出招。逐格點按時，連到紅眼再點「出招」。', next: 'release' },
} as const;

type IntroStep = keyof typeof lessons;
export type TutorialStep = IntroStep | (typeof lessons)[IntroStep]['next'] | 'boss-detail' | 'boss-detail-close';

export function TutorialCoach({ step, confirm, attack }: {
  step: Exclude<TutorialStep, 'boss-detail' | 'boss-detail-close'>;
  confirm: (step: TutorialStep) => void;
  attack?: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const lesson = step in lessons ? lessons[step as IntroStep] : undefined;
  useEffect(() => {
    if (lesson) heading.current?.focus({ preventScroll: true });
  }, [lesson]);

  if (lesson) {
    const diagram = step === 'counter-intro' || step === 'chain-intro';
    return (
      <section className={'tutorial-coach' + (diagram ? ' tutorial-diagram' : '')} aria-labelledby="tutorial-lesson">
        <h2 id="tutorial-lesson" tabIndex={-1} ref={heading}>{lesson.title}</h2>
        <p>{step === 'counter-intro' && <span className="tutorial-icon-key" aria-hidden="true"><SkillIcon kind="physical" side="boss" scope="single" /></span>} {lesson.text}</p>
        {step === 'chain-intro' && <div className="tutorial-key"><span className="tutorial-icon-key"><SkillIcon kind="physical" scope="single" />日輪 · 第 3 步</span><span className="tutorial-icon-key"><SkillIcon kind="magic" scope="single" />三冠 · 第 7 步</span><span className="tutorial-thresholds">技能門檻：1、4、6 格</span></div>}
        <button type="button" className="prologue-command tutorial-confirm" onClick={() => confirm(lesson.next)}>我知道了</button>
      </section>
    );
  }

  return (
    <div className="tutorial-coach tutorial-action">
      <p role="status">{step === 'inspect' ? '點一下王的紅眼'
        : step === 'draw' ? '沿亮格滑到第三格並鬆手，也可逐格點按'
          : '沿亮格連到王，鬆手出招'}</p>
      {attack && <button type="button" className="prologue-command" onClick={attack}>出招</button>}
    </div>
  );
}

export const altarStoryLines = [
  '你順著老人的指引找到石壇。霧還堵在石階上，壇上的符線也斷了。',
  '你拂去灰塵，兩枚獸印亮了起來。日輪螺紋獸和三冠原木獸在等你畫線。線畫到哪裡，牠們就能沿線出招。',
  '石壇紅眼還奉命堵路。把獸印連到紅眼，讓兩隻獸一起打倒牠，石壇就能重新亮起。',
];

export function CampaignPrologue({ start, skip }: { start: () => void; skip: () => void }) {
  const [beat, setBeat] = useState(0);
  const { leaving, leave } = useStoryExit(450);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);

  const advance = () => {
    if (beat < 2) setBeat(previous => Math.min(2, previous + 1));
    else leave(start);
  };

  return (
    <section className="campaign-prologue scene-enter" onClick={event => { if (isStorySurfaceTap(event)) advance(); }} data-beat={beat + 1} aria-labelledby="prologue-title">
      <button type="button" className="prologue-skip" disabled={leaving} onClick={() => leave(skip)}>略過序章</button>
      <div className="prologue-weather" data-retreat={beat === 2} aria-hidden="true">
        <img src={fogLeft} alt="" /><img src={fogRight} alt="" />
      </div>
      <div className="story-entry-veil" aria-hidden="true" />
      {leaving && <div className="story-exit-veil" aria-hidden="true" />}
      <div className="prologue-content">
        <h1 id="prologue-title" tabIndex={-1} ref={heading}>山腳石壇</h1>
        <StoryCue disabled={leaving} label={beat < 2 ? '繼續閱讀' : '迎戰石壇紅眼'}
          onAdvance={advance}>
          <p key={beat} className="story-beat">{altarStoryLines[beat]}</p>
          {beat >= 1 && <blockquote>意到運筆，一炁成符</blockquote>}
        </StoryCue>

      </div>
    </section>
  );
}
