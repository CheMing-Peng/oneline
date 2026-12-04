/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { X, HelpCircle, AlertCircle, ShieldAlert } from 'lucide-react';

interface RulesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function RulesModal({ isOpen, onClose }: RulesModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/40 backdrop-blur-sm">
      <div className="w-full max-w-lg bg-white border border-zinc-200 rounded-none shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-200">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-zinc-900" />
            <h2 className="text-lg font-light tracking-tight text-zinc-900 font-serif">戰術一筆畫 • RPG 戰鬥指南</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-none hover:bg-zinc-100 text-zinc-400 hover:text-zinc-650 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6 overflow-y-auto">
          {/* Base Rule */}
          <div className="space-y-1">
            <div className="flex items-center gap-2 font-bold text-zinc-900 text-xs uppercase tracking-wider">
              <span className="flex items-center justify-center w-5 h-5 bg-zinc-900 text-white text-[10px] font-mono">1</span>
              英雄起點與終點 / HERO STARTS & END
            </div>
            <p className="text-sm text-zinc-600 pl-7 leading-relaxed">
              棋盤上會隨機分布 <span className="text-zinc-900 font-bold">4位英雄的角色格</span> 以及 <span className="text-zinc-900 font-bold underline">一個終點格 (Boss Node)</span>。您可以選擇<strong>任意一個英雄格子</strong>作為路徑的起點，並一筆畫畫到終點。此遊戲模式下<strong>不一定要走遍所有的棋盤格子</strong>，主要宗旨是安全抵達終點！
            </p>
          </div>

          {/* Damage Timeline */}
          <div className="space-y-1">
            <div className="flex items-center gap-2 font-bold text-zinc-900 text-xs uppercase tracking-wider">
              <span className="flex items-center justify-center w-5 h-5 bg-zinc-900 text-white text-[10px] font-mono">2</span>
              路徑連鎖與格數加權 / HERO SEGMENTS
            </div>
            <p className="text-sm text-zinc-600 pl-7 leading-relaxed">
              路徑中經過的其他英雄，也會加入這回合的攻擊隊列！
            </p>
            <ul className="text-xs text-zinc-550 pl-7 space-y-1 list-disc list-inside leading-relaxed bg-zinc-50 p-2.5 border border-zinc-150">
              <li>若路徑從 <strong>角色 A</strong> 點出發，中間經過 <strong>角色 B</strong>、<strong>C</strong>，最後碰觸終點。</li>
              <li>以 1 到 N 格的時間軸，當遇到下一個角色或終點時，前一角色的技能將會進行<strong>「時間結算」</strong>。</li>
              <li>英雄技能的效果值（傷害 / 治療）會隨其所<strong>累積覆蓋的格數</strong>成比例增加！格數越多，技能效果越強！</li>
            </ul>
          </div>

          {/* Enemy Timeline */}
          <div className="space-y-1">
            <div className="flex items-center gap-2 font-bold text-zinc-900 text-xs uppercase tracking-wider">
              <span className="flex items-center justify-center w-5 h-5 bg-zinc-900 text-white text-[10px] font-mono">3</span>
              敵人預謀反擊 / ENEMY INTENT TIMER
            </div>
            <p className="text-sm text-zinc-600 pl-7 leading-relaxed">
              敵人頭頂上會預演本回合隨機挑選出的 <strong className="text-zinc-950">「反擊時間點」</strong>（例如第 6 秒、第 12 秒）。
              請巧妙規劃你的英雄結算時間（例如讓 Priest 的治療落在敵人大招之後進行恢復，或者在敵人施法前打出高額傷害爆發击倒對手）！這是一場時間與空間的雙重戰術博弈！
            </p>
          </div>

          {/* Special Obstacles and Corridors */}
          <div className="space-y-1">
            <div className="flex items-center gap-2 font-bold text-zinc-900 text-xs uppercase tracking-wider">
              <span className="flex items-center justify-center w-5 h-5 bg-zinc-900 text-white text-[10px] font-mono">4</span>
              地形阻礙 / OBSTACLES & CORRIDORS
            </div>
            <p className="text-sm text-zinc-600 pl-7 leading-relaxed">
              在<strong>「進階」與「專家」</strong>中，起終點會有箭頭限制，甚至出現<strong>指定前進管道</strong>。你仍須遵守規則通關，挑戰難度越高，獲得的戰鬥連勝（STREAK）加成越高！
            </p>
          </div>

          {/* Controls Hint */}
          <div className="p-4 bg-zinc-50 border border-zinc-200 rounded-none space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-900 uppercase tracking-wider">
              <AlertCircle className="w-4 h-4" />
              戰鬥提示
            </div>
            <ul className="text-xs text-zinc-500 space-y-1 list-disc list-inside leading-relaxed">
              <li><strong>多點出發</strong>：可以用滑鼠或手指直接在 4 個英雄中的任意一個上按住，並向外拉出線條。</li>
              <li><strong>回退機制</strong>：點擊現有線段的任何先前格子，可無損退回該位置，隨時更換路徑。</li>
              <li><strong>自動演示</strong>：當劃線至終點並在終點「釋放滑鼠或手指」時，系統會立即自動發起一筆畫奇襲，開始 16 秒的時序步進戰鬥演示！</li>
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-zinc-50 border-t border-zinc-200 text-right">
          <button
            onClick={onClose}
            className="w-full py-3 bg-zinc-900 text-white text-[10px] uppercase tracking-[0.2em] font-bold hover:bg-zinc-800 transition shadow-sm rounded-none cursor-pointer"
          >
            好，進入戰場！ UNDERSTOOD
          </button>
        </div>
      </div>
    </div>
  );
}
