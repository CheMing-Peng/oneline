/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useCampaignMusic } from './utils/useCampaignMusic';
import { useSceneImages } from './utils/useSceneImages';
import { battleImages, bossBanners, musterImages, prologueImages } from './utils/campaignImages';
import { SoundControl } from './components/SoundControl';
import { BattleImpact, GamePuzzle, Hero, HeroHitFeedback, EnemyBoss, Position } from './types';
import { generatePuzzle, parsePlayerPathSegments, planNextRound, validateNextStep } from './utils/generator';
import { HEROES_TEMPLATES, getEnemyBossTemplates, generateEnemyRoundMoves } from './utils/rpgConfig';
import { applyShieldedDamage, calculateHeroAction, calculateEnemyAction, describeEnemyDamage } from './utils/combatEngine';
import { describeWeakEntry, hitsWeakEntry, prepareBossBoard, WEAK_ENTRY_BONUS } from './utils/bossMechanics';
import { futureBossArt } from './utils/bossArt';
import { getSkillIcon, resolveHeroSkill } from './utils/heroSkills';
import GameBoard from './components/GameBoard';
import { ROUND_SHIFT_DURATION, type RoundShiftState } from './components/RoundShift';
import { HeroPortrait } from './components/HeroPortrait';
import { SkillIcon } from './components/SkillIcon';
import { BookOpen, Check, Plus, RotateCcw, ScrollText, Swords } from 'lucide-react';
import { PartyRoster, RitualMenu, RuleScroll, SealConfirmation } from './components/RitualSheets';
import { CampaignMap, CampaignTitle, mapImages, titleImages, LAST_OPEN_STAGE, readCampaign, saveCampaign } from './components/CampaignScreens';
import {
  CampaignPrologue, TutorialCoach, hasSeenPrologue, rememberPrologue, sameTutorialCell,
  tutorialBoss, tutorialCheckpoint, tutorialHeroId, tutorialPartnerId, tutorialPuzzle, type TutorialStep,
} from './components/CampaignPrologue';
import { CampaignStory, hasSeenOpening, isChapterStory, rememberOpening, storyImages, victoryLines, type StoryId } from './components/CampaignStory';
import { BossTotem, TotemIcon } from './components/TotemIcon';
import autoOff from './assets/art/battle/auto-off.png';
import autoOn from './assets/art/battle/auto-on.png';

import art1 from './assets/art/material/oracle-stone.webp';
import art3 from './assets/art/material/oracle-paper.webp';
import art4 from './assets/art/material/ink-grain.webp';

import supportArt1 from './assets/art/screens/hero.webp';
import supportArt2 from './assets/art/screens/boss-detail.webp';
import supportArt4 from './assets/art/screens/ink-victory.jpg';
import supportArt5 from './assets/art/screens/ink-defeat.jpg';

const oracleSurfaces = {
  '--scene-hero': 'url('+supportArt1+')',
  '--scene-boss-detail': 'url('+supportArt2+')',
  '--scene-victory': 'url('+supportArt4+')',
  '--scene-defeat': 'url('+supportArt5+')',
  '--oracle-stone': 'url('+art1+')',
  '--oracle-paper': 'url('+art3+')',
  '--grain': 'url('+art4+')',
} as React.CSSProperties;

const heroIntroductions = [
  { role: '穩定物攻', usage: '短線也有固定傷害，長線能提高輸出。', effects: ['造成物理傷害', '提高物理傷害', '每多一格再增傷'] },
  { role: '法術輸出', usage: '短線就能打出法術傷害，長線能觸發更強的招式。', effects: ['造成法術傷害', '提高法術傷害', '每多一格再增傷'] },
  { role: '治療', usage: '短線救生命比例最低的隊友，6 格起治療全體存活隊友。', effects: ['治療生命比例最低的隊友', '提高單體治療量', '治療全體存活隊友'] },
  { role: '暴擊輸出', usage: '分給牠至少 5 格，就能必定暴擊。', effects: ['有機率暴擊', '提高暴擊率，5 格起必定暴擊', '必定暴擊，長線再增傷'] },
  { role: '全隊護盾', usage: '讓牠在王反擊前出招，護盾才來得及吸收傷害。', effects: ['為全隊加上共享護盾', '提高共享護盾', '每多一格再加厚護盾'] },
  { role: '後續增傷', usage: '讓牠先出招，本回合後續攻擊的隊友才能吃到增傷。', effects: ['小幅傷害，後續傷害提高', '提高後續傷害加成', '每多一格再提高增傷'] },
];
const musterHintKey = 'chengfu-muster-hint-v1';

const volumeKey = 'chengfu-volume-v1';

function readVolume() {
  try {
    const stored = localStorage.getItem(volumeKey);
    const volume = stored === null ? 100 : Number(stored);
    return Number.isInteger(volume) && volume >= 0 && volume <= 100 ? volume : 100;
  } catch {
    return 100;
  }
}

type Detail = 'stage' | 'menu' | 'boss' | 'party' | 'report' | 'rules' | 'leave' | 'reteam' | number;
type BattleEvent = { step: number; heroId?: number; boss?: boolean; kind: 'attack' | 'heal' | 'shield' | 'buff' | 'fall'; source: string; target: string; amount?: number; incoming?: number; absorbed?: number };

function eventText(event: BattleEvent) {
  const { kind, source, target, amount, incoming, absorbed } = event;
  if (kind === 'fall') return target + ' 陣亡';
  if (kind === 'heal') return source + ' 為 ' + target + ' 回復 ' + amount + ' HP';
  if (kind === 'shield') return source + ' 施加 ' + amount + ' 點護盾';
  if (kind === 'buff') return source + ' 提升隊伍傷害 ' + amount + '%';
  return source + ' 對 ' + target + ' 造成 ' + amount + ' 點傷害' + (absorbed ? '（原傷害 ' + incoming + '，吸收 ' + absorbed + '）' : '');
}

export default function App() {
  const [scene, setScene] = useState<'title' | 'prologue' | 'map' | 'play'>('title');
  const [story, setStory] = useState<StoryId | null>(() => hasSeenOpening() ? null : 'opening');
  const [storyDeparture, setStoryDeparture] = useState<StoryId | null>(null);
  useEffect(() => {
    if (storyDeparture === null) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(() => {
      setStory(storyDeparture);
      setStoryDeparture(null);
    }, reduced ? 0 : 280);
    return () => window.clearTimeout(timer);
  }, [storyDeparture]);
  const [storyArrival, setStoryArrival] = useState(0);
  const [firstVictory, setFirstVictory] = useState(false);
  const [tutorialReplay, setTutorialReplay] = useState(false);
  const [prologueSeen, setPrologueSeen] = useState(hasSeenPrologue);
  const [tutorialStep, setTutorialStep] = useState<TutorialStep | null>(null);
  const [puzzle, setPuzzle] = useState<GamePuzzle | null>(null);
  const [playerPath, setPlayerPath] = useState<{ r: number; c: number }[]>([]);
  const [gameState, setGameState] = useState<'PLAYING' | 'WON' | 'LOST'>('PLAYING');
  
  // Party picking & Active buff states
  const [selectedHeroIds, setSelectedHeroIds] = useState<number[]>(() => readCampaign().team);
  const [partyShield, setPartyShield] = useState<number>(0);
  const [roundDamageMultiplier, setRoundDamageMultiplier] = useState<number>(1.0);
  const [isTeamSelecting, setIsTeamSelecting] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean | null>(null);
  const [volume, setVolume] = useState(readVolume);

  // RPG State elements
  const [levelIndex, setLevelIndex] = useState<number>(1);
  const [streak, setStreak] = useState<number>(0);
  const [heroes, setHeroes] = useState<Hero[]>(() => {
    const selected = HEROES_TEMPLATES.filter(h => [0, 1, 2, 3].includes(h.id));
    return JSON.parse(JSON.stringify(selected));
  });
  const [currentBoss, setCurrentBoss] = useState<EnemyBoss>(() => getEnemyBossTemplates(1));
  
  const [isResolvingBattle, setIsResolvingBattle] = useState<boolean>(false);
  const [roundStartHeroes, setRoundStartHeroes] = useState<Hero[] | null>(null);
  const [targetImpacts, setTargetImpacts] = useState<BattleImpact[]>([]);
  const [heroHitFeedback, setHeroHitFeedback] = useState<Record<number, HeroHitFeedback>>({});
  const [battleTimelineStep, setBattleTimelineStep] = useState<number>(0);
  const [failedBanner, setFailedBanner] = useState<string | null>(null);
  const [highlightedCell, setHighlightedCell] = useState<{ r: number; c: number } | null>(null);
  const [notice, setNotice] = useState('');
  const sheetPointer = useRef<{ id: number; x: number; y: number; source: 'backdrop' | 'handle' } | null>(null);
  const boardEntry = useRef<HTMLSpanElement>(null);
  const outcomeEntry = useRef<HTMLHeadingElement>(null);
  const musterHintSeen = useRef(false);
  const [showMusterHint, setShowMusterHint] = useState(false);
  const musterEntry = useRef<HTMLHeadingElement>(null);
  const sheetTitle = useRef<HTMLHeadingElement>(null);
  const sheetOpener = useRef<HTMLElement | null>(null);
  const [isAutoDrawing, setIsAutoDrawing] = useState(false);
  const [autoEnabled, setAutoEnabled] = useState(false);
  const autoTimer = useRef<number | null>(null);
  const pathTip = playerPath.at(-1);
  const ready = Boolean(pathTip && puzzle && pathTip.r === puzzle.endPoint.r && pathTip.c === puzzle.endPoint.c);
  const [reportFilter, setReportFilter] = useState<'all' | 'party' | 'boss'>('all');
  const [detail, setDetail] = useState<Detail | null>(null);
  const [detailParent, setDetailParent] = useState<Detail | null>(null);
  const [teamMode, setTeamMode] = useState<'map' | 'edit'>('map');
  const [clearedStage, setClearedStage] = useState(() => readCampaign().cleared);
  const [unlockedStage, setUnlockedStage] = useState<number | null>(null);
  const [mapFocus, setMapFocus] = useState(1);
  const teamSelectionActive = useRef(false);
  const [draftTeam, setDraftTeam] = useState([0, 1, 2, 3]);
  const [liveEvent, setLiveEvent] = useState<BattleEvent | null>(null);
  const [report, setReport] = useState<BattleEvent[] | null>(null);
  const [roundShiftFrom, setRoundShiftFrom] = useState<RoundShiftState | null>(null);
  const roundShiftTimer = useRef<number | null>(null);
  const playableStage = Math.min(clearedStage + 1, LAST_OPEN_STAGE);
  const returningPlayer = clearedStage > 0 || prologueSeen;
  const currentBossArt = currentBoss.artId;
  const inTutorial = tutorialStep !== null;
  const imagePlan = useMemo(() => {
    const stageOne = getEnemyBossTemplates(1).artId;
    if (story !== null) {
      const upcoming = story === 'opening' ? titleImages
        : story === 'foothill' ? [...prologueImages, ...musterImages(stageOne)]
          : story >= 10 ? mapImages : musterImages(getEnemyBossTemplates(story + 1).artId);
      return { current: [art4, ...storyImages(story)], upcoming };
    }
    if (scene === 'title') {
      return { current: [art4, ...titleImages], upcoming: returningPlayer ? mapImages : storyImages('foothill') };
    }
    if (scene === 'prologue') {
      return { current: prologueImages, upcoming: battleImages(tutorialBoss.artId) };
    }
    if (scene === 'map') {
      return {
        current: mapImages,
        upcoming: [...musterImages(getEnemyBossTemplates(playableStage).artId), ...storyImages('foothill')],
      };
    }
    if (isTeamSelecting) {
      const stageArt = getEnemyBossTemplates(levelIndex).artId;
      return { current: musterImages(stageArt), upcoming: battleImages(stageArt) };
    }
    const nextStage = Math.min(levelIndex + 1, LAST_OPEN_STAGE);
    const upcoming = inTutorial ? [...musterImages(stageOne), ...mapImages] : [
      ...(isChapterStory(levelIndex) ? storyImages(levelIndex) : []),
      ...musterImages(getEnemyBossTemplates(nextStage).artId),
      ...mapImages,
    ];
    return { current: battleImages(currentBossArt), upcoming };
  }, [story, scene, returningPlayer, playableStage, levelIndex, isTeamSelecting, currentBossArt, inTutorial]);
  const sceneImages = useSceneImages(imagePlan.current, imagePlan.upcoming);
  const sceneReady = sceneImages.ready && soundEnabled !== null;

  const musicTrack = !sceneReady || story !== null || storyDeparture !== null || scene === 'prologue'
    ? null
    : scene === 'title' || scene === 'map' || isTeamSelecting
      ? 'campaign'
      : scene === 'play' && gameState === 'PLAYING' ? 'boss' : null;
  const { unlock, playBell } = useCampaignMusic(musicTrack, soundEnabled ? volume / 100 : 0);

  const chooseSound = (enabled: boolean) => {
    if (enabled) unlock();
    setSoundEnabled(enabled);
  };
  const changeVolume = (value: number) => {
    setVolume(value);
    try { localStorage.setItem(volumeKey, String(value)); } catch { /* Keep the in-session setting. */ }
  };

  const battleInputLocked = isResolvingBattle || isAutoDrawing || roundShiftFrom !== null;
  const tutorialDiagram = tutorialStep === 'counter-intro' || tutorialStep === 'chain-intro' ? tutorialStep : undefined;
  const bossGuide = detail === 'boss' && (tutorialStep === 'boss-detail' || tutorialStep === 'boss-detail-close') ? tutorialStep : null;
  useEffect(() => {
    const panel = dialog.current;
    if (!panel || !bossGuide) return;
    if (bossGuide === 'boss-detail-close') {
      panel.scrollTop = 0;
      panel.querySelector<HTMLButtonElement>('.boss-guide-close')?.focus({ preventScroll: true });
    } else {
      panel.querySelector('.boss-round-guide')?.scrollIntoView({ block: 'nearest' });
    }
  }, [bossGuide]);

  const tutorialCanDraw = tutorialStep === 'draw' || tutorialStep === 'release';
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => saveCampaign(clearedStage, selectedHeroIds), [clearedStage, selectedHeroIds]);

  useEffect(() => () => {
    if (timer.current !== null) clearInterval(timer.current);
    if (autoTimer.current !== null) window.clearInterval(autoTimer.current);
    if (roundShiftTimer.current !== null) window.clearTimeout(roundShiftTimer.current);
  }, []);

  useEffect(() => {
    const panel = dialog.current;
    if (!panel) return;
    sheetPointer.current = null;
    if (detail !== null) {
      if (!panel.open) {
        sheetOpener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        panel.showModal();
      }
      panel.scrollTop = 0;
      sheetTitle.current?.focus({ preventScroll: true });
    } else if (panel.open) {
      panel.close();
      if (sheetOpener.current?.isConnected) sheetOpener.current.focus({ preventScroll: true });
      sheetOpener.current = null;
    }
  }, [detail, sceneReady]);

  useEffect(() => {
    if (tutorialStep && gameState === 'PLAYING' && !isTeamSelecting) return;
    window.scrollTo(0, 0);
    const target = isTeamSelecting ? musterEntry.current :
      gameState === 'PLAYING' ? boardEntry.current : outcomeEntry.current;
    target?.focus({ preventScroll: true });
  }, [scene, isTeamSelecting, gameState, levelIndex, tutorialStep, story, sceneReady]);

  useEffect(() => {
    if ((tutorialStep === 'boss-detail' || tutorialStep === 'boss-detail-close') && detail === null) setTutorialStep('draw-intro');
  }, [detail, tutorialStep]);

  const stopBattleTimers = () => {
    if (timer.current !== null) clearInterval(timer.current);
    if (autoTimer.current !== null) window.clearInterval(autoTimer.current);
    if (roundShiftTimer.current !== null) window.clearTimeout(roundShiftTimer.current);
    timer.current = null;
    autoTimer.current = null;
    roundShiftTimer.current = null;
    setRoundShiftFrom(null);
    setAutoEnabled(false);
    setIsAutoDrawing(false);
    setIsResolvingBattle(false);
  };

  const initializeBattle = (newPuzzle: GamePuzzle, boss: EnemyBoss, activeIds: number[]) => {
    setPuzzle(newPuzzle);
    stopBattleTimers();
    setPlayerPath([]);
    setRoundStartHeroes(null);
    setTargetImpacts([]);
    setHeroHitFeedback({});
    setGameState('PLAYING');
    setFirstVictory(false);
    setUnlockedStage(null);
    setBattleTimelineStep(0);
    setNotice('');
    setReport(null);
    setLiveEvent(null);
    setHighlightedCell(null);
    setPartyShield(0);
    setRoundDamageMultiplier(1.0);

    // Fully heal only selected heroes
    const selectedTemplates = HEROES_TEMPLATES.filter(h => activeIds.includes(h.id));
    setHeroes(JSON.parse(JSON.stringify(selectedTemplates)));

    setCurrentBoss(boss);
  };

  const initNewBattle = (lvl: number, overrideHeroIds?: number[]) => {
    const activeIds = overrideHeroIds || selectedHeroIds;
    const boss = getEnemyBossTemplates(lvl);
    const newPuzzle = prepareBossBoard(generatePuzzle('EASY', activeIds), boss, activeIds);
    boss.currentRoundMoves = generateEnemyRoundMoves(boss);
    initializeBattle(newPuzzle, boss, activeIds);
  };

  const startTutorial = () => {
    setTutorialStep('inspect-intro');
    setScene('play');
    initializeBattle(tutorialPuzzle, tutorialBoss, [tutorialHeroId, tutorialPartnerId]);
  };

  const handlePathChange = (newPath: { r: number; c: number }[]) => {
    if (timer.current !== null || autoTimer.current !== null) return;
    setNotice('');
    setPlayerPath(newPath);
  };

  const showDetail = (next: Detail, parent: Detail | null = null) => {
    if (next === 'report') setReportFilter('all');
    setDetailParent(parent);
    setDetail(next);
  };

  const openTeam = (mode: typeof teamMode) => {
    let showHint = !musterHintSeen.current;
    if (showHint) {
      musterHintSeen.current = true;
      try {
        showHint = localStorage.getItem(musterHintKey) !== '1';
        if (showHint) localStorage.setItem(musterHintKey, '1');
      } catch {
        // Show once per session when storage is unavailable.
      }
    }
    setShowMusterHint(showHint);
    teamSelectionActive.current = true;
    setDetail(null);
    setDraftTeam(selectedHeroIds);
    setTeamMode(mode);
    setIsTeamSelecting(true);
  };

  const startTeam = () => {
    if (draftTeam.length !== 4) return;
    teamSelectionActive.current = false;
    if (teamMode === 'edit') setStreak(0);
    setSelectedHeroIds(draftTeam);
    initNewBattle(levelIndex, draftTeam);
    setIsTeamSelecting(false);
  };

  const showMap = (focus: number) => {
    stopBattleTimers();
    setDetail(null);
    teamSelectionActive.current = false;
    setIsTeamSelecting(false);
    setPuzzle(null);
    setMapFocus(focus);
    setScene('map');
  };

  const openStage = (stage: number) => {
    if (stage < 1 || stage > Math.min(clearedStage + 1, LAST_OPEN_STAGE)) return;
    setLevelIndex(stage);
    setScene('play');
    openTeam('map');
  };

  const finishPrologue = () => {
    stopBattleTimers();
    setDetail(null);
    setTutorialStep(null);
    if (tutorialReplay) {
      setTutorialReplay(false);
      showMap(mapFocus);
      return;
    }
    setPrologueSeen(true);
    rememberPrologue();
    openStage(1);
  };

  const inspectBoss = () => {
    if (tutorialStep === 'inspect') setTutorialStep('boss-detail');
    showDetail('boss');
  };

  const tutorialLimit = tutorialStep === 'release' || tutorialStep === 'release-intro'
    ? tutorialPuzzle.solution.length : tutorialCheckpoint;

  const finishTutorialStroke = (path: Position[]) => {
    if (tutorialStep === 'draw' && path.length === tutorialCheckpoint) setTutorialStep('counter-intro');
  };

  const tapTutorialCell = (position: Position) => {
    if (!tutorialCanDraw || battleInputLocked) return;
    if (sameTutorialCell(playerPath.at(-2), position)) {
      setPlayerPath(playerPath.slice(0, -1));
    } else if (playerPath.length < tutorialLimit && sameTutorialCell(tutorialPuzzle.solution[playerPath.length], position)) {
      const next = [...playerPath, position];
      setPlayerPath(next);
      finishTutorialStroke(next);
    } else if (sameTutorialCell(playerPath.at(-1), position)) {
      finishTutorialStroke(playerPath);
    }
  };

  // Turn Resolution Engine
  const handleExecuteAttack = (activePath: Position[]) => {
    if (!puzzle || gameState !== 'PLAYING' || timer.current !== null || autoTimer.current !== null || roundShiftTimer.current !== null) return;

    // Must reach Boss to trigger
    if (tutorialStep && tutorialStep !== 'release') return;
    const tip = activePath[activePath.length - 1];
    if (!tip || tip.r !== puzzle.endPoint.r || tip.c !== puzzle.endPoint.c) return;
    const start = activePath[0];
    const startCell = puzzle.grid[start.r][start.c];
    if (startCell.frozen || !heroes.some(hero => hero.id === startCell.heroId && hero.currentHp > 0)
      || activePath.some((cell, index) => index > 0 && !validateNextStep(activePath[index - 1], cell, activePath.slice(0, index), puzzle).valid)) return;
    setPlayerPath(activePath);

    // Capture current segments
    const segments = parsePlayerPathSegments(activePath, puzzle.grid, heroes);
    const entryBonus = hitsWeakEntry(puzzle, activePath) ? WEAK_ENTRY_BONUS : 1;
    // Lock board and set resolver active
    setRoundStartHeroes(heroes);
    setIsResolvingBattle(true);
    setBattleTimelineStep(1);
    setLiveEvent(null);
    const events: BattleEvent[] = [];

    let currentStep = 1;
    const maxSteps = 16;

    // Clone heroes and boss state for mutative processing inside interval
    let localHeroes = JSON.parse(JSON.stringify(heroes)) as Hero[];
    let localBoss = JSON.parse(JSON.stringify(currentBoss)) as EnemyBoss;
    let localShield = 0;
    let localDamageMultiplier = 1.0;
    let sealNext = false;
    let freezeNext = false;
    let pendingFinish: 'WON' | 'LOST' | 'NEXT' | null = null;

    timer.current = setInterval(() => {
      if (teamSelectionActive.current || dialog.current?.open) return;
      // Keep the last impact visible for one beat before replacing the board.
      if (pendingFinish) {
        if (timer.current !== null) clearInterval(timer.current);
        timer.current = null;
        setReport([...events]);
        setIsResolvingBattle(false);
        setHighlightedCell(null);
        setTargetImpacts([]);
        setHeroHitFeedback({});
        setRoundStartHeroes(null);
        if (pendingFinish === 'NEXT' && tutorialStep) {
          setGameState('LOST');
        } else if (pendingFinish === 'NEXT') {
          const nextBoss = { ...localBoss, currentRoundMoves: generateEnemyRoundMoves(localBoss) };
          const livingIds = localHeroes.filter(hero => hero.currentHp > 0).map(hero => hero.id);
          const frozenId = freezeNext && livingIds.length > 1 ? livingIds[Math.floor(Math.random() * livingIds.length)] : undefined;
          const { puzzle: layout, routes } = planNextRound(puzzle, livingIds, frozenId);
          const nextPuzzle = prepareBossBoard(layout, nextBoss, livingIds, sealNext, frozenId);
          setPuzzle(nextPuzzle);
          setCurrentBoss(nextBoss);
          setPlayerPath([]);
          setPartyShield(0);
          if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            setRoundShiftFrom({ bossOrigin: puzzle.endPoint, routes });
            roundShiftTimer.current = window.setTimeout(() => {
              roundShiftTimer.current = null;
              setRoundShiftFrom(null);
            }, ROUND_SHIFT_DURATION);
          }
        } else {
          setAutoEnabled(false);
          setGameState(pendingFinish);
          if (!tutorialStep && pendingFinish === 'WON') {
            setFirstVictory(levelIndex > clearedStage);
            if (levelIndex > clearedStage && levelIndex < LAST_OPEN_STAGE) setUnlockedStage(levelIndex + 1);
            setClearedStage(previous => Math.max(previous, levelIndex));
          }
          if (!tutorialStep) setStreak(previous => pendingFinish === 'WON' ? previous + 1 : 0);
        }
        return;
      }

      // Progress timeline step
      setBattleTimelineStep(currentStep);
      const focusCell = currentStep <= activePath.length 
        ? activePath[currentStep - 1] 
        : activePath[activePath.length - 1];
      setHighlightedCell(focusCell);

      const stepEvents: BattleEvent[] = [];
      const stepImpacts: BattleImpact[] = [];

      // 1. Process enemy boss moves resolving at this step FIRST (使用抽離的 combatEngine 進行傷害計算，優先結算王招式)
      const enemyMove = localBoss.currentRoundMoves.find(m => m.resolveStep === currentStep);
      if (enemyMove && localBoss.currentHp > 0) {
        sealNext ||= enemyMove.nextRoundEffect === 'seal';
        freezeNext ||= enemyMove.nextRoundEffect === 'freeze';
        const isStaying = currentStep > activePath.length;
        const damageMultiplier = isStaying ? 1.5 : 1.0;
        const res = calculateEnemyAction(enemyMove, localHeroes);
        const totalDamage = Math.floor(res.damage * damageMultiplier);
        // Area attacks spread the existing damage budget across all living targets.
        for (const [index, targetIndex] of res.targetIndices.entries()) {
          const targetHero = localHeroes[targetIndex];
          const incoming = Math.floor(totalDamage / res.targetIndices.length) + Number(index < totalDamage % res.targetIndices.length);
          const hit = applyShieldedDamage(incoming, targetHero.currentHp, localShield);
          localShield = hit.shield;
          targetHero.currentHp = hit.hp;
          stepImpacts.push({ target: targetHero.id, kind: enemyMove.kind, hpDamage: hit.hpLoss > 0 });
          stepEvents.push({ step: currentStep, kind: 'attack', boss: true, source: enemyMove.name, target: targetHero.name, amount: hit.hpLoss, incoming, absorbed: hit.absorbed });
          if (hit.hpLoss > 0 && hit.hp === 0) stepEvents.push({ step: currentStep, kind: 'fall', boss: true, source: enemyMove.name, target: targetHero.name });
        }
      }

      // 2. Process player segments resolving at this step (後結算主角招式)
      const activeSeg = segments.find(s => s.endStep === currentStep);
      if (activeSeg) {
        const actingHero = localHeroes.find(h => h.id === activeSeg.heroId);
        if (actingHero) {
          const res = calculateHeroAction(actingHero, activeSeg.cellCount, currentStep, localDamageMultiplier);
          
          const skill = resolveHeroSkill(actingHero, activeSeg.cellCount);
          const source = actingHero.name + ' · ' + skill.name;
          if (res.bossHpChange !== 0) {
            const incoming = Math.floor(-res.bossHpChange * entryBonus);
            const hit = applyShieldedDamage(incoming, localBoss.currentHp, localBoss.shield);
            localBoss.shield = hit.shield;
            localBoss.currentHp = hit.hp;
            stepImpacts.push({ target: 'boss', kind: skill.icon, hpDamage: hit.hpLoss > 0 });
            stepEvents.push({ step: currentStep, kind: 'attack', heroId: actingHero.id, source, target: localBoss.name, amount: hit.hpLoss, incoming, absorbed: hit.absorbed });
            if (hit.hpLoss > 0 && hit.hp === 0) stepEvents.push({ step: currentStep, kind: 'fall', heroId: actingHero.id, source, target: localBoss.name });
          }
          if (res.partyHealChange !== 0) {
            localHeroes.forEach(h => {
              if (h.currentHp > 0) {
                stepImpacts.push({ target: h.id, kind: 'recovery' });
                const before = h.currentHp;
                h.currentHp = Math.min(h.maxHp, before + res.partyHealChange);
                if (h.currentHp > before) stepEvents.push({ step: currentStep, kind: 'heal', heroId: actingHero.id, source, target: h.name, amount: h.currentHp - before });
              }
            });
          }
          if (res.singleHealChange && res.singleHealChange > 0) {
            const livingHeroes = localHeroes.filter(h => h.currentHp > 0);
            if (livingHeroes.length > 0) {
              const targetedHero = livingHeroes.reduce((lowest, current) => {
                const lowestRatio = lowest.currentHp / lowest.maxHp;
                const currentRatio = current.currentHp / current.maxHp;
                return currentRatio < lowestRatio ? current : lowest;
              }, livingHeroes[0]);
              stepImpacts.push({ target: targetedHero.id, kind: 'recovery' });
              
              const oldHp = targetedHero.currentHp;
              targetedHero.currentHp = Math.min(targetedHero.maxHp, targetedHero.currentHp + res.singleHealChange);
              const actualHeal = targetedHero.currentHp - oldHp;
              if (actualHeal > 0) stepEvents.push({ step: currentStep, kind: 'heal', heroId: actingHero.id, source, target: targetedHero.name, amount: actualHeal });
            }
          }
          if (res.shieldGenerated && res.shieldGenerated > 0) {
            localShield += res.shieldGenerated;
            for (const hero of localHeroes) {
              if (hero.currentHp > 0) stepImpacts.push({ target: hero.id, kind: 'defense' });
            }
            stepEvents.push({ step: currentStep, kind: 'shield', heroId: actingHero.id, source, target: '隊伍', amount: res.shieldGenerated });
          }
          if (res.damageBuffAdded && res.damageBuffAdded > 0) {
            localDamageMultiplier += res.damageBuffAdded;
            stepEvents.push({ step: currentStep, kind: 'buff', heroId: actingHero.id, source, target: '隊伍', amount: Math.round(res.damageBuffAdded * 100) });
          }

        }
      }

      // Sync React state
      setHeroes([...localHeroes]);
      setCurrentBoss({ ...localBoss });
      setPartyShield(localShield);
      setRoundDamageMultiplier(localDamageMultiplier);
      setTargetImpacts(stepImpacts);
      const hitHeroes = stepImpacts.filter(impact => impact.hpDamage && typeof impact.target === 'number');
      if (hitHeroes.length > 0) {
        const hitStep = currentStep;
        setHeroHitFeedback(previous => {
          const next = { ...previous };
          for (const { target } of hitHeroes) {
            if (typeof target === 'number') next[target] = { step: hitStep, pulse: previous[target]?.pulse === 1 ? 0 : 1 };
          }
          return next;
        });
      }
      
      events.push(...stepEvents);
      setLiveEvent(stepEvents.at(-1) ?? null);

      // 3. Evaluate state outcomes
      const bossDead = localBoss.currentHp <= 0;
      const allHeroesDead = localHeroes.every(h => h.currentHp <= 0);

      if (bossDead) pendingFinish = 'WON';
      else if (allHeroesDead) pendingFinish = 'LOST';
      else if (currentStep >= maxSteps) pendingFinish = 'NEXT';
      else currentStep++;
    }, 250);
  };

  const handleRestartBattleSameLevel = () => {
    initNewBattle(levelIndex, selectedHeroIds);
  };

  const handleAutoDraw = () => {
    if (!sceneReady || scene !== 'play' || tutorialStep || !puzzle || !autoEnabled || isResolvingBattle || isTeamSelecting || detail !== null ||
        timer.current !== null || autoTimer.current !== null || roundShiftTimer.current !== null || gameState !== 'PLAYING') return;

    const isLivingStart = (pos: Position) => {
      const cell = puzzle.grid[pos.r][pos.c];
      return !cell.frozen && !cell.isObstacle && heroes.some(hero => hero.id === cell.heroId && hero.currentHp > 0);
    };
    const findRoute = (path: Position[]): Position[] | undefined => {
      const tip = path[path.length - 1];
      if (puzzle.grid[tip.r][tip.c].isEnd) return path;
      for (const next of [{ r: tip.r + 1, c: tip.c }, { r: tip.r - 1, c: tip.c }, { r: tip.r, c: tip.c + 1 }, { r: tip.r, c: tip.c - 1 }]) {
        if (path.some(pos => pos.r === next.r && pos.c === next.c) || !validateNextStep(tip, next, path, puzzle).valid) continue;
        const route = findRoute([...path, next]);
        if (route) return route;
      }
    };
    const solution = isLivingStart(puzzle.solution[0]) ? puzzle.solution :
      puzzle.grid.flat().filter(isLivingStart).map(cell => findRoute([{ r: cell.r, c: cell.c }])).find(Boolean);
    if (!solution) {
      setNotice('沒有可由存活英雄出發的自動路線。');
      setAutoEnabled(false);
      return;
    }
    setNotice('');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let visibleSteps = reducedMotion ? solution.length : 1;
    setIsAutoDrawing(true);
    setPlayerPath(solution.slice(0, visibleSteps));
    autoTimer.current = window.setInterval(() => {
      if (teamSelectionActive.current || dialog.current?.open) return;
      if (visibleSteps < solution.length) {
        visibleSteps++;
        setPlayerPath(solution.slice(0, visibleSteps));
        return;
      }
      if (autoTimer.current !== null) window.clearInterval(autoTimer.current);
      autoTimer.current = null;
      setIsAutoDrawing(false);
      handleExecuteAttack(solution);
    }, reducedMotion ? 120 : 105);
  };

  useEffect(handleAutoDraw);

  const toggleAuto = () => {
    if (!autoEnabled) {
      setAutoEnabled(true);
      return;
    }
    setAutoEnabled(false);
    if (autoTimer.current === null) return;
    window.clearInterval(autoTimer.current);
    autoTimer.current = null;
    setIsAutoDrawing(false);
  };

  const toggleDraftHero = (id: number) => {
    setDraftTeam(prev => prev.includes(id) ? prev.filter(value => value !== id) : prev.length < 4 ? [...prev, id] : [...prev.slice(1), id]);
  };

  const inspectedHero = typeof detail === 'number'
    ? (isTeamSelecting ? HEROES_TEMPLATES : heroes).find(hero => hero.id === detail)
    : undefined;


  const visibleReport: {step: number; events: BattleEvent[]}[] = [];
  if (detail === 'report') {
    for (const event of report ?? []) {
      if ((reportFilter === 'boss' && !event.boss) || (reportFilter === 'party' && event.boss)) continue;
      const last = visibleReport.at(-1);
      if (last?.step === event.step) last.events.push(event);
      else visibleReport.push({ step: event.step, events: [event] });
    }
  }

  const selectedTemplates = HEROES_TEMPLATES.filter(hero => draftTeam.includes(hero.id));
  const newBossArt = futureBossArt(currentBoss.artId);
  const bossBanner = newBossArt?.banner ?? bossBanners[currentBoss.artId as keyof typeof bossBanners];
  const stageBoss = isTeamSelecting ? getEnemyBossTemplates(levelIndex) : null;
  const stageBanner = stageBoss && (futureBossArt(stageBoss.artId)?.banner ?? bossBanners[stageBoss.artId as keyof typeof bossBanners]);
  const stageMoves = stageBoss?.movesPool ?? [];
  const stageMechanics = [
    stageMoves.some(move => move.nextRoundEffect === 'seal') && '封格',
    stageMoves.some(move => move.nextRoundEffect === 'freeze') && '鎮封',
    stageBoss?.directionalWeakness && '方向弱點',
  ].filter(Boolean).join('・');
  const stageSummary = stageBoss?.artId === '04-stone-guardian'
    ? '雙狛鎮守山道，落石會封住下一回合的一個空格。'
    : stageMechanics ? `留意本關機制：${stageMechanics}。` : '依反擊預告安排路線與出招順序。';
  const eventMark = (event: BattleEvent) => event.boss ? <BossTotem id={currentBoss.artId} className="inline-unit-mark" /> :
    event.heroId !== undefined ? <TotemIcon id={event.heroId} className="inline-unit-mark" /> : null;
  const title = inspectedHero?.name ?? ({
    stage: '關卡資訊', menu: '遊戲選單', boss: currentBoss.name.split(' • ')[0], party: '隊伍', report: '回合戰報', rules: '畫線規則',
    leave: '返回地圖', reteam: '調整隊伍'
  } as Record<string, string>)[String(detail)];
  const ritualDetail = detail === 'party' || detail === 'menu' || detail === 'leave' || detail === 'reteam' || detail === 'rules';
  const mapProgressStage = Math.min(clearedStage + 1, LAST_OPEN_STAGE);
  const chapterStory = firstVictory && isChapterStory(levelIndex) ? levelIndex : null;
  const finishStory = (skipped = false) => {
    setStoryArrival(previous => previous + 1);
    setStory(null);
    if (story === 'opening') {
      rememberOpening();
    } else if (story === 'foothill') {
      if (skipped) finishPrologue();
      else setScene('prologue');
    } else {
      setFirstVictory(false);
      if (story === 10 || story === 11) showMap(LAST_OPEN_STAGE);
    }
  };
  const canAdvance = !tutorialStep && gameState === 'WON' && levelIndex < LAST_OPEN_STAGE;
  return (
    <main className="mobile-game" style={oracleSurfaces}>
      {(soundEnabled === null || (sceneReady && scene === 'title' && story === null && storyDeparture === null)) && (
        <SoundControl enabled={soundEnabled} volume={volume} onEnabled={chooseSound} onVolume={changeVolume} />
      )}
      {!sceneReady ? (
        <div className="game-scene-loading" aria-busy={!sceneImages.ready && !sceneImages.failed}>
          {soundEnabled !== null && (sceneImages.failed ? (
            <>
              <p role="alert">場景素材載入失敗</p>
              <button type="button" onClick={sceneImages.retry}>重新載入</button>
            </>
          ) : (
            <div role="status"><span className="game-loading-spinner" aria-hidden="true" />場景載入中</div>
          ))}
        </div>
      ) : <>
      {story !== null ? <CampaignStory id={story} playBell={playBell} finish={() => finishStory()} skip={() => finishStory(true)} /> :
        scene === 'title' ? <CampaignTitle replay={() => setStoryDeparture('opening')} start={() => {
        if (clearedStage > 0 || prologueSeen) showMap(mapProgressStage);
        else setStoryDeparture('foothill');
      }} /> :
        scene === 'prologue' ? <CampaignPrologue start={() => { setStoryArrival(previous => previous + 1); startTutorial(); }}
          skip={() => { setStoryArrival(previous => previous + 1); finishPrologue(); }} /> :
        scene === 'map' ? <CampaignMap cleared={clearedStage} focusStage={mapFocus} back={() => setScene('title')} select={openStage} replayTutorial={() => {
          setTutorialReplay(true);
          setStoryDeparture('foothill');
        }} /> :
        isTeamSelecting ? (
        <section className="team-screen muster-screen scene-enter" aria-label="出戰整備">
          <header className="muster-header">
            <p className="mobile-caption">第 {levelIndex} 關</p>
            <h1 ref={musterEntry} tabIndex={-1}>出戰整備</h1>
          </header>
          {stageBoss && (
            <section className="muster-briefing" aria-label="Boss 簡介">
              {stageBanner && <img className="muster-briefing-art" src={stageBanner} alt="" />}
              <div className="muster-briefing-copy">
                <h2>{stageBoss.name.split(' • ')[0]}</h2>
                <p>{stageSummary}</p>
                <div className="muster-briefing-actions">
                  {stageMechanics && <span>{stageMechanics}</span>}
                  <button type="button" aria-haspopup="dialog" onClick={() => showDetail('stage')}>關卡資訊</button>
                </div>
              </div>
            </section>
          )}
          <div className="muster-altar">
            <div className="team-slots muster-slots" aria-label="上陣位置">
              {Array.from({ length: 4 }, (_, index) => {
                const hero = selectedTemplates[index];
                return hero ? (
                  <button type="button" className="muster-slot is-filled" key={hero.id} title={hero.name} aria-label={'卸下 ' + hero.name} onClick={() => toggleDraftHero(hero.id)}>
                    <TotemIcon id={hero.id} className="muster-mark" />
                  </button>
                ) : <span className="muster-slot" key={'empty-' + index} aria-label="空位"><span className="muster-empty" aria-hidden="true">◇</span></span>;
              })}
            </div>
            <p className="muster-count" aria-live="polite">上陣 {draftTeam.length} / 4</p>
          </div>
          {showMusterHint && <p className="muster-role-hint">點英雄名字，查看用法與技能格數。</p>}
          <div className="team-candidates muster-candidates" aria-label="可選英雄">
            {HEROES_TEMPLATES.map(hero => {
              const enlisted = draftTeam.includes(hero.id);
              return (
                <article key={hero.id} className={enlisted ? 'muster-enlisted' : ''}>
                  <HeroPortrait id={hero.id} className="muster-portrait" />
                  <button type="button" className="muster-hero-info" aria-haspopup="dialog" onClick={() => { setShowMusterHint(false); showDetail(hero.id); }}>
                    <TotemIcon id={hero.id} className="muster-row-mark" />
                    <span className="muster-hero-label"><span>{hero.name}</span><small>{heroIntroductions[hero.id]?.role}</small></span>
                  </button>
                  <button type="button" className="muster-stamp" aria-pressed={enlisted} aria-label={hero.name + ' ' + (enlisted ? '已上陣' : '加入')} onClick={() => toggleDraftHero(hero.id)}>
                    {enlisted ? <Check aria-hidden="true" size={15} /> : <Plus aria-hidden="true" size={15} />}
                    <span className="muster-stamp-label">{enlisted ? '已上陣' : '加入'}</span>
                  </button>
                </article>
              );
            })}
          </div>
          <div className="team-controls muster-controls">
            <button type="button" className="muster-cancel" onClick={() => {
              teamSelectionActive.current = false;
              if (teamMode === 'map') showMap(levelIndex);
              else setIsTeamSelecting(false);
            }}>{teamMode === 'map' ? '返回地圖' : '取消'}</button>
            <button type="button" className="primary-action muster-command" disabled={draftTeam.length !== 4} onClick={startTeam}>
              <Swords aria-hidden="true" size={21} /><span>{teamMode === 'edit' ? '重打本關' : '開始戰鬥'}</span>
            </button>
          </div>
        </section>
      ) : puzzle && (
        <section className={gameState === 'PLAYING' ? 'battle-scene battle-altar' : 'battle-outcome-shell'} data-boss={currentBoss.artId}
          data-boss-phase={currentBoss.halfHealthPatterns && currentBoss.currentHp * 2 <= currentBoss.maxHp ? 'awakened' : undefined}
          style={newBossArt && { '--terminal-art': `url("${newBossArt.terminal}")`, '--terminal-burn-art': `url("${newBossArt.burn}")` } as React.CSSProperties}
          data-boss-hit={targetImpacts.some(impact => impact.target === 'boss' && impact.hpDamage) ? battleTimelineStep % 2 : undefined}>
          {gameState === 'PLAYING' && currentBoss.artId !== 'forest' && (
            <div className={currentBoss.currentHp <= 0 ? 'boss-banner defeated-emblem' : 'boss-banner'} aria-hidden="true">
              {failedBanner === bossBanner ? <BossTotem id={currentBoss.artId} className="banner-fallback" /> :
                <img src={bossBanner} alt="" fetchPriority={currentBoss.artId === 'forest' ? 'high' : 'auto'} onError={() => setFailedBanner(bossBanner)} />}
            </div>
          )}
          <header className="game-top ritual-header scene-enter">
            <span ref={boardEntry} tabIndex={-1} className="chapter-inscription">
              <strong>{tutorialStep ? '序章' : `第 ${levelIndex} 關`}</strong>
            </span>
            {gameState === 'PLAYING' && <div className="altar-header-actions">
              {partyShield > 0 && <output className="shield-readout" aria-label={`我方共享護盾 ${partyShield} 點`}>
                <SkillIcon kind="defense" />{partyShield}
              </output>}
              <button type="button" className="menu-seal" onClick={tutorialStep ? finishPrologue : () => showDetail('menu')}><BookOpen aria-hidden="true" size={16} />{tutorialStep ? '略過教學' : '選單'}</button>
            </div>}
          </header>
          {gameState === 'PLAYING' && <>
          <button type="button" className="boss-stage" aria-label="查看 Boss 詳情" onClick={inspectBoss}
            data-tutorial-spotlight={tutorialStep === 'inspect' || undefined}
            disabled={battleInputLocked || Boolean(tutorialStep && tutorialStep !== 'inspect')}>
            {tutorialStep === 'inspect' && <span className="tutorial-spotlight" aria-hidden="true" />}
          </button>
          <div className="altar-hud">
            <span className="altar-nameplate">{currentBoss.name.split(' • ')[0]}</span>
            <div className="altar-meter-row">
              <div className="altar-meter" role="meter" aria-label="Boss 生命值" aria-valuemin={0} aria-valuemax={currentBoss.maxHp} aria-valuenow={currentBoss.currentHp}
                aria-valuetext={currentBoss.shield > 0 ? `${currentBoss.currentHp} 點生命，${currentBoss.shield} 點護盾` : undefined}>
                <span style={{ clipPath: `inset(0 ${100 - 100 * currentBoss.currentHp / currentBoss.maxHp}% 0 0)` }} />
                {currentBoss.shield > 0 && <i className="meter-shield" style={{ width: `${Math.min(100, 100 * currentBoss.shield / currentBoss.maxHp)}%` }} />}
              </div>
              {currentBoss.shield > 0 && <output className="shield-readout boss-shield-readout" aria-label={`Boss 護盾 ${currentBoss.shield} 點`}>
                <SkillIcon kind="defense" side="boss" />{currentBoss.shield}
              </output>}
              <button type="button" className="altar-auto" aria-label="持續自動繪製並出招" aria-pressed={autoEnabled} onClick={toggleAuto} disabled={Boolean(tutorialStep)}>
                <img src={autoOff} alt="" width="34" height="34" />
                <img src={autoOn} alt="" width="34" height="34" />
              </button>
            </div>
          </div>
          <div className={"battle-artwork" + (isResolvingBattle ? " board-resolving" : ready ? " board-armed" : "")}>
            <div className="battle-board-slot">
              <GameBoard puzzle={puzzle} playerPath={playerPath} onPathChange={handlePathChange}
                heroes={heroes} partyShield={partyShield} forecastHeroes={isResolvingBattle ? roundStartHeroes ?? heroes : heroes}
                currentBoss={currentBoss} isResolvingBattle={isResolvingBattle}
                isAutoDrawing={isAutoDrawing}
                roundShiftFrom={roundShiftFrom}
                targetImpacts={targetImpacts} impactStep={battleTimelineStep} heroHitFeedback={heroHitFeedback}
                highlightedCell={highlightedCell}
                onDrawingEnd={handleExecuteAttack} onInspect={showDetail}
                inputDisabled={Boolean(tutorialStep && !tutorialCanDraw)}
                tutorialDiagram={tutorialDiagram}
                practice={tutorialStep && tutorialStep !== 'inspect-intro' && tutorialStep !== 'inspect' && tutorialStep !== 'boss-detail' && tutorialStep !== 'boss-detail-close'
                  ? { limit: tutorialLimit, activate: tapTutorialCell, strokeEnd: finishTutorialStroke } : undefined} />
            </div>
          </div>
          {tutorialStep && tutorialStep !== 'boss-detail' && tutorialStep !== 'boss-detail-close' && !isResolvingBattle &&
            <TutorialCoach step={tutorialStep} confirm={setTutorialStep}
              attack={tutorialStep === 'release' && ready ? () => handleExecuteAttack(playerPath) : undefined} />}
          {isResolvingBattle ? (
              <div className="round-feed ritual-feed" role="status">
                <strong>第 {battleTimelineStep} 步{battleTimelineStep > playerPath.length ? ' · 滯留' : ''}</strong>
                {liveEvent && <span className="event-preview" key={liveEvent.step}>{eventMark(liveEvent)}<span>{eventText(liveEvent)}</span></span>}
              </div>
            ) : !isAutoDrawing && !roundShiftFrom && Boolean(notice || report) && (
              <div className="game-summary">
                {notice && <span role="status">{notice}</span>}
                {report && <button type="button" onClick={() => showDetail('report')}><ScrollText aria-hidden="true" size={15} />戰報</button>}
              </div>
            )}
          </>}
          {gameState !== 'PLAYING' && (
            <section className={'outcome-scene ' + (gameState === 'WON' ? 'outcome-victory' : 'outcome-defeat')} aria-labelledby="outcome-title">
              <div className="outcome-illustration" aria-hidden="true" />
              <div className="outcome-content">
                <h2 id="outcome-title" ref={outcomeEntry} tabIndex={-1}>{gameState === 'WON' ? '戰鬥勝利' : '隊伍戰敗'}</h2>
                <div className="outcome-status">
                  <span>Boss 生命 {currentBoss.currentHp} / {currentBoss.maxHp}</span>
                  <span>存活 {heroes.filter(hero => hero.currentHp > 0).length} / {heroes.length}</span>
                </div>
                {tutorialStep && gameState === 'WON' && <p>日輪和三冠沿著你畫的線打倒紅眼。石壇亮了，通往幽林的路也露了出來。</p>}
                {firstVictory && victoryLines[levelIndex] && <p className="outcome-story-line">{victoryLines[levelIndex]}</p>}
                {gameState === 'WON' && levelIndex === LAST_OPEN_STAGE && <p>已完成目前開放關卡</p>}
                {gameState === 'WON' && unlockedStage !== null && <p>已解鎖第 {unlockedStage} 關</p>}
                <button type="button" className="primary-action outcome-command" onClick={() => {
                  if (tutorialStep) {
                    if (gameState === 'WON') finishPrologue();
                    else startTutorial();
                  } else if (chapterStory !== null) setStoryDeparture(chapterStory);
                  else if (canAdvance) openStage(levelIndex + 1);
                  else if (gameState === 'WON') showMap(levelIndex);
                  else handleRestartBattleSameLevel();
                }}>
                  {gameState === 'WON' ? <Swords aria-hidden="true" size={20} /> : <RotateCcw aria-hidden="true" size={20} />}
                  {tutorialStep ? gameState === 'WON' ? (tutorialReplay ? '返回地圖' : '進入第 1 關') : '重試教學' : chapterStory !== null ? '查看後續' : canAdvance ? `前往第 ${levelIndex + 1} 關` : gameState === 'WON' ? '返回地圖' : '重試本關'}
                </button>
                <div className="outcome-links">
                  {!tutorialStep && chapterStory === null && (gameState === 'LOST' || canAdvance
                    ? <button type="button" onClick={() => showMap(canAdvance ? mapProgressStage : levelIndex)}>返回地圖</button>
                    : <button type="button" onClick={handleRestartBattleSameLevel}>再挑戰</button>)}
                  <button type="button" onClick={() => showDetail('report')}><ScrollText aria-hidden="true" size={16} />回合戰報</button>
                </div>
              </div>
            </section>
          )}
        </section>
      )}

      {storyDeparture !== null && <div className="story-departure-veil" aria-hidden="true" />}
      {storyArrival > 0 && <div key={storyArrival} className="story-arrival-veil" aria-hidden="true" />}
      <dialog ref={dialog} className={'detail-sheet' + (inspectedHero ? ' detail-hero' : (detail === 'boss' || detail === 'stage') ? ' detail-boss' : detail === 'report' ? ' detail-report' : ritualDetail ? ' detail-ritual detail-' + detail : '')} aria-labelledby="sheet-title" data-boss-guide={bossGuide ?? undefined}
        onCancel={event => { event.preventDefault(); if (bossGuide !== 'boss-detail') setDetail(null); }}
        onPointerDown={event => {
          if (!event.isPrimary || event.button !== 0) return;
          const target = event.target as HTMLElement;
          const source = target === event.currentTarget ? 'backdrop' :
            target.closest('.sheet-handle') && !target.closest('button') ? 'handle' : null;
          sheetPointer.current = source ? { id: event.pointerId, x: event.clientX, y: event.clientY, source } : null;
        }}
        onPointerUp={event => {
          const press = sheetPointer.current;
          if (!press || press.id !== event.pointerId) return;
          sheetPointer.current = null;
          const dx = event.clientX - press.x, dy = event.clientY - press.y;
          const swiped = press.source === 'handle' && dy >= 56 && dy > Math.abs(dx) * 1.7;
          const backdropTap = press.source === 'backdrop' && event.target === event.currentTarget && Math.hypot(dx, dy) < 12;
          if (!bossGuide && (swiped || backdropTap)) setDetail(null);
        }}
        onPointerCancel={event => {
          if (sheetPointer.current?.id === event.pointerId) sheetPointer.current = null;
        }}>
        <div className="sheet-inner">
          <header className="sheet-handle">
            {detailParent !== null && <button type="button" onClick={() => showDetail(detailParent)}>返回</button>}
            <h2 id="sheet-title" tabIndex={-1} ref={sheetTitle}>{title}{detail === 'boss' && <span className="dossier-subtitle">{currentBoss.name.split(' • ')[1]?.split(/ [A-Z]/)[0]}</span>}</h2>
            {bossGuide === 'boss-detail-close' && <span className="boss-guide-close-note">點「關閉」回棋盤</span>}
            <button type="button" className={bossGuide === 'boss-detail-close' ? 'boss-guide-close tutorial-confirm' : undefined}
              disabled={bossGuide === 'boss-detail'} onClick={() => setDetail(null)}>關閉</button>
          </header>
          <div className="sheet-body sheet-enter" key={detail}>
            {inspectedHero && (
              <section className="hero-inscription">
                <div className="hero-medallion">
                  <HeroPortrait id={inspectedHero.id} />
                  <TotemIcon id={inspectedHero.id} className="hero-medallion-mark" />
                </div>
                <div className="inscription-health">
                  <meter aria-label="英雄生命值" min={0} max={inspectedHero.maxHp} value={inspectedHero.currentHp} />
                  <span>{inspectedHero.currentHp} / {inspectedHero.maxHp} HP</span>
                </div>
                {heroIntroductions[inspectedHero.id] && <p><strong>{heroIntroductions[inspectedHero.id].role}</strong>　{heroIntroductions[inspectedHero.id].usage}</p>}
                <div className="hero-skill-rail" aria-label="技能門檻">
                  {inspectedHero.skills?.map((skill, index) => (
                    <details key={skill.name}>
                      <summary><span className="skill-threshold">{skill.minCells}<small>格起</small></span><strong className="skill-label"><SkillIcon kind={getSkillIcon(inspectedHero, skill)} scope={skill.scope} />{heroIntroductions[inspectedHero.id]?.effects[index] ?? skill.name}</strong></summary>
                      <p><strong>{skill.name}</strong><br />{skill.desc}</p>
                    </details>
                  ))}
                </div>
              </section>
            )}
            {detail === 'stage' && stageBoss && (
              <section className="enemy-dossier">
                <h3>第 {levelIndex} 關 · {stageBoss.name.split(' • ')[0]}</h3>
                <p>{stageSummary}</p>
                {stageBoss.directionalWeakness && <p>從棋盤標示的弱點方向畫入 Boss，傷害增加 {(WEAK_ENTRY_BONUS - 1) * 100}%。</p>}
                {stageBoss.halfHealthPatterns && <p>生命降至一半後，從下一回合起會改用終關招式。</p>}
                <h3>可能出現的反擊</h3>
                <ul className="sheet-list">
                  {stageMoves.map(move => (
                    <li key={`${move.name}/${move.damage}/${move.scope}`}>
                      <strong className="skill-label"><SkillIcon kind={move.kind} side="boss" scope={move.scope} />{move.name}</strong>
                      <p>{describeEnemyDamage(move, false)}</p>
                      {move.description && <p>{move.description}</p>}
                    </li>
                  ))}
                </ul>
                {stageMoves.some(move => move.nextRoundEffect === 'seal') &&
                  <p>攻略提示：帶有封格效果的反擊結算後，下回合被封的空格不能穿過。起筆前先確認繞行路線。</p>}
                {stageMoves.some(move => move.nextRoundEffect === 'freeze') &&
                  <p>鎮封持續到下一回合結束。被鎮封的英雄可穿過，但無法起筆或出招。</p>}
              </section>
            )}
            {detail === 'boss' && (
              <section className="enemy-dossier">
                <div className="enemy-pressure">
                  <BossTotem id={currentBoss.artId} className="dossier-eye" />
                  <div className="inscription-health">
                    <meter aria-label="Boss 生命值" min={0} max={currentBoss.maxHp} value={currentBoss.currentHp} />
                    <span>{currentBoss.currentHp} / {currentBoss.maxHp} HP</span>
                  </div>
                </div>
                <div className="boss-round-guide">
                <h3>本回合反擊</h3>
                {puzzle?.weakEntry && <p>{describeWeakEntry(puzzle.weakEntry)}</p>}
                {currentBoss.halfHealthPatterns && <p>生命降至一半後，從下一回合起會改用終關招式。</p>}
                {!tutorialStep && currentBoss.artId === 'forest' && (
                  <p>依反擊預告安排線長。路線太短會讓後續反擊增傷；可在酸雨前上盾，或在酸雨後安排治療。</p>
                )}
                {currentBoss.artId === 'gear' && (
                  <p>看到雷光破滅線時，讓線長至少達到它的結算步數，單體傷害就維持 60。若線更短，傷害會升到 90。護盾要在雷射前一步或更早結算，也可以提前擊倒 Boss。</p>
                )}
                <ul className="sheet-list">
                  {currentBoss.currentRoundMoves.map(move => (
                    <li key={move.resolveStep}><strong>第 {move.resolveStep} 步 · {move.name}</strong>
                      {move.nextRoundEffect && <p>{move.description}</p>}
                    </li>
                  ))}
                </ul>
                {bossGuide && <div className="boss-guide-explanation">
                  <p>看這裡的步數。石壇震擊會在你筆畫的第 3 步結算。</p>
                  <button type="button" className="prologue-command tutorial-confirm" onClick={() => setTutorialStep('boss-detail-close')}>我知道了</button>
                </div>}
                </div>
                <details className="enemy-skill-book">
                  <summary><BookOpen aria-hidden="true" size={18} />技能說明</summary>
                  <ul className="sheet-list">
                    {currentBoss.movesPool.map(move => (
                      <li key={`${move.name}/${move.damage}`}>
                        <strong className="skill-label"><SkillIcon kind={move.kind} side="boss" scope={move.scope} />{move.name}</strong>
                        <p>{describeEnemyDamage(move, false)}</p>
                        {move.description && <p>{move.description}</p>}
                      </li>
                    ))}
                  </ul>
                </details>
              </section>
            )}
            {detail === 'party' && (
              <PartyRoster heroes={heroes} streak={streak} shield={partyShield} bonus={Math.round((roundDamageMultiplier - 1) * 100)}
                inspect={id => showDetail(id, 'party')} edit={() => showDetail('reteam', 'party')} />
            )}
            {detail === 'menu' && <RitualMenu hasReport={Boolean(report)} open={destination => showDetail(destination, 'menu')} />}
            {detail === 'rules' && <RuleScroll />}
            {detail === 'leave' && <SealConfirmation mode="leave" confirm={() => { setStreak(0); showMap(levelIndex); }} cancel={() => showDetail('menu')} />}
            {detail === 'reteam' && <SealConfirmation mode="reteam" confirm={() => openTeam('edit')} cancel={() => showDetail(detailParent ?? 'menu')} />}
            {detail === 'report' && (
              <section className="field-report">
                <div className="report-tabs" aria-label="戰報來源">
                  {([['all', '全部'], ['party', '我方'], ['boss', 'Boss']] as const).map(([key, label]) => (
                    <button type="button" key={key} aria-pressed={reportFilter === key} onClick={() => setReportFilter(key)}>{label}</button>
                  ))}
                </div>
                {visibleReport.length ? (
                  <ol className="report-records" key={reportFilter}>
                    {visibleReport.map(({ step, events }) => (
                      <li key={step} className="report-step">
                        <span className="report-step-badge"><strong>{step}</strong><small>步</small></span>
                        <ul>
                          {events.map((event, index) => (
                            <li key={index} className={'report-event report-' + event.kind}>
                              {eventMark(event)}<span>{eventText(event)}</span>
                            </li>
                          ))}
                        </ul>
                      </li>
                    ))}
                  </ol>
                ) : <p className="report-empty">{report?.length ? '這個來源沒有事件。' : '本回合沒有傷害、治療或狀態變動。'}</p>}
              </section>
            )}
          </div>
        </div>
      </dialog>
      </>}
    </main>
  );
}
