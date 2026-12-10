
import React, { useState } from 'react';
import { ArrowLeft, BookOpen, ChevronRight, Flag, ScrollText, Shield, Swords, UsersRound } from 'lucide-react';
import type { Hero } from '../types';
import { HeroPortrait } from './HeroPortrait';
import partyArt from '../assets/art/screens/party-roster.webp';
import rulesArt from '../assets/art/screens/rules.webp';
import confirmationArt from '../assets/art/screens/confirmation.webp';

function artStyle(asset: string) {
  return { '--ritual-scene': 'url(' + asset + ')' } as React.CSSProperties;
}

export function PartyRoster({ heroes, streak, shield, bonus, inspect, edit }: {
  heroes: Hero[]; streak: number; shield: number; bonus: number;
  inspect: (id: number) => void; edit: () => void;
}) {
  return (
    <section className="ritual-sheet-section party-roster" style={artStyle(partyArt)}>
      <div className="ritual-scene party-standard">
        <dl className="party-banners">
          <div><Flag size={17} aria-hidden="true" /><dt>連勝</dt><dd>{streak}</dd></div>
          <div><Shield size={17} aria-hidden="true" /><dt>護盾</dt><dd>{shield}</dd></div>
          <div><Swords size={17} aria-hidden="true" /><dt>傷害增幅</dt><dd>{bonus}%</dd></div>
        </dl>
      </div>
      <ul className="party-unit-list">
        {heroes.map(hero => (
          <li key={hero.id} className={hero.currentHp === 0 ? 'party-fallen' : undefined}>
            <button type="button" className="party-unit" onClick={() => inspect(hero.id)}>
              <span className="party-token"><HeroPortrait id={hero.id} /></span>
              <span className="party-unit-stats"><strong>{hero.name}</strong><small>{hero.currentHp} / {hero.maxHp} HP{hero.currentHp === 0 ? ' · 陣亡' : ''}</small></span>
              <ChevronRight aria-hidden="true" size={22} />
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className="ritual-command party-command" onClick={edit}><UsersRound aria-hidden="true" size={20} />調整隊伍</button>
    </section>
  );
}

type CodexDestination = 'rules' | 'leave' | 'report' | 'reteam';

export function RitualMenu({ hasReport, open }: { hasReport: boolean; open: (destination: CodexDestination) => void }) {
  const entries = [
    ['rules','畫線規則',BookOpen],
    ['reteam','調整隊伍',UsersRound],
    ['leave','返回地圖',ArrowLeft],
    ...(hasReport ? [['report','回合戰報',ScrollText] as const] : []),
  ] as const;
  return (
    <nav className="ritual-sheet-section ritual-codex" aria-label="遊戲選單">
      <div className="codex-pages">
        {entries.map(([destination, label, Icon]) => (
          <button type="button" key={destination} onClick={() => open(destination)}>
            <Icon size={22} aria-hidden="true" /><span>{label}</span><ChevronRight size={16} aria-hidden="true" />
          </button>
        ))}
      </div>
    </nav>
  );
}

const lessons = [
  { title: '起筆', path: 'M50 50 H150 V150 H250', text: '從存活英雄格起筆。沿上下左右的相鄰格移動，拖回上一格即可撤銷一步。' },
  { title: '限制', path: 'M50 150 H150 V50 H250', text: '障礙格不可進入。通道格只能從指定方向進出，Boss 格的箭頭會標示入口。' },
  { title: '收筆', path: 'M50 150 H150 V150 H250 V50', text: '連到 Boss 後仍可回拖，鬆手才會出招。短點 Boss 查看反擊步數。若線長短於反擊步數，該招會造成 1.5 倍傷害。同一步先結算 Boss，護盾要更早出手。' },
  { title: '封印', path: 'M50 50 H150 V150 H250', text: '封格在下一回合擋住一個空格。半透明的鎮封英雄留在原格，不能起筆或出招，但可穿過，這格算給前一名英雄。' },
  { title: '弱點', path: 'M50 50 H250', text: 'Boss 格邊上的紅箭頭標出弱點入口。從那一側畫入，整回合對 Boss 的傷害增加 25%。從其他側畫入仍會正常出招。' },
];

export function RuleScroll() {
  const [lesson, chooseLesson] = useState(0);
  const selected = lessons[lesson];
  return (
    <section className="ritual-sheet-section rule-scroll" style={artStyle(rulesArt)}>
      <div className="ritual-scene rule-illustration">
        <svg key={lesson} viewBox="0 0 300 200" role="img" aria-label={selected.title + '示意'}>
          <path className="lesson-grid" d="M0 0H300V200H0Z M100 0V200 M200 0V200 M0 100H300" />
          {lesson === 1 && <>
            <path className="lesson-obstacle" d="m33 33 34 34m0-34L33 67m200 66 34 34m0-34-34 34" />
            <path className="lesson-pipe" d="M100 150H150V50H200" />
          </>}
          <path className="lesson-trace" d={selected.path} pathLength="1" />
          {(lesson === 2 || lesson === 4) && <><path className="lesson-eye" d="M218 50Q250 21 282 50Q250 79 218 50Z" /><ellipse cx="250" cy="50" rx="5" ry="13" fill="#321b13" /></>}
          <circle cx="50" cy={lesson === 0 ? 50 : 150} r="11" className="lesson-start" />
        </svg>
      </div>
      <div className="lesson-steps" aria-label="畫線步驟">
        {lessons.map((item, index) => <button type="button" key={item.title} aria-pressed={lesson === index} onClick={() => chooseLesson(index)}>{item.title}</button>)}
      </div>
      <p className="lesson-copy" aria-live="polite">{selected.text}</p>
    </section>
  );
}

export function SealConfirmation({ mode, confirm, cancel }: { mode: 'reteam' | 'leave'; confirm: () => void; cancel: () => void }) {
  const { message, action, Icon } = {
    reteam: { message: '確認新隊伍會重開當前關卡並清除連勝。', action: '進入整備', Icon: UsersRound },
    leave: { message: '返回地圖會結束這場戰鬥。', action: '返回地圖', Icon: ArrowLeft },
  }[mode];
  return (
    <section className={'ritual-sheet-section seal-confirmation seal-' + mode} style={artStyle(confirmationArt)}>
      <div className="ritual-scene confirmation-slab">
        <p>{message}</p>
        <button type="button" className="ritual-command confirmation-command" onClick={confirm}>
          <Icon aria-hidden="true" size={21} />
          {action}
        </button>
      </div>
      <button type="button" className="seal-cancel" onClick={cancel}>{mode === 'leave' ? '繼續戰鬥' : '取消'}</button>
    </section>
  );
}

