/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { X, Skull } from 'lucide-react';
import { BossTotem } from './TotemIcon';

interface BossSkillsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentBossName?: string;
}

export default function BossSkillsModal({ isOpen, onClose, currentBossName }: BossSkillsModalProps) {
  if (!isOpen) return null;

  const bosses_data = [
    {
      name: "幽林影魅 • 百目之主 Depth Gunk Silhouette (關卡 1~2)",
      artId: "forest" as const,
      alias: "Depth Gunk Silhouette",
      avatar: "👁️‍🗨️",
      tier: "初生暗影 Lvl 1~2",
      desc: "潛藏在古林深處的液化陰影聚合體。擅長以影子衝擊和高強度陰影酸雨對侵入的圖騰群落實施慢性溶解。",
      skills: [
        { name: "暗域凝蝕 Shadow Burn", duration: 4, damage: 18, description: "影身重踏冥土，流瀉大範圍高溫黏稠液體，持續削損生存隊友生命值。", icon: "🔥" },
        { name: "深虛極腐酸雨 Burst Melt", duration: 6, damage: 28, description: "向上空噴射高度重酸，形成酸蝕風暴大面積突襲，威脅程度極高。", icon: "🌧️" }
      ]
    },
    {
      name: "禁忌巨偶 • 齒輪黑影 Ancient Gear Silhouette (關卡 3~5)",
      artId: "gear" as const,
      alias: "Ancient Gear Silhouette",
      avatar: "⚙️",
      tier: "機械暗影 Lvl 3~5",
      desc: "失落遺蹟中的巨型守護重兵，現已徹底被古老暗影侵蝕、蒸汽超載運轉。其雷射死光與鐵拳可隨時轟平防線。",
      skills: [
        { name: "重鋼影槌 Crushing Fist", duration: 4, damage: 25, description: "巨型沉重的陰影鋼手臂瘋狂砸向正前，具備點對點粉碎性殺傷。優先打擊生存圖騰。", icon: "🔨" },
        { name: "高溫黑霧蒸汽 Overload Steam", duration: 6, damage: 40, description: "傾瀉極高壓的水結晶沸水蒸騰黑霧，引爆全場高溫沸煮燒灼威脅。", icon: "💨" },
        { name: "雷光破滅線 Disintegrate Beam", duration: 10, damage: 60, description: "長時間凝縮核心粒子，向前方呈線性橫穿發散其破壞絕光，殺傷力極限。", icon: "⚡" }
      ]
    },
    {
      name: "終界災獸 • 蝕世獸影 Eclipse Colossus Wyrm (關卡 6+)",
      artId: "eclipse" as const,
      alias: "Eclipse Colossus Wyrm",
      avatar: "🐉",
      tier: "終焉暗影 Lvl 6+",
      desc: "焚界火山中孵化的古老災星影獸。口含沸騰的熔岩影牙，雙翼一振即是千里焦土，終焉巨星可瞬間毀滅全域。",
      skills: [
        { name: "蝕骨影牙 Lava Bite Strike", duration: 5, damage: 35, description: "由岩漿黏汁凝成的影牙嘶咬，狂暴碎裂首位威脅最大的圖騰生命。", icon: "🌋" },
        { name: "影翼風劫 Tempest of Void", duration: 8, damage: 55, description: "雙翼重重鼓盪出充滿破碎暗核與焦灼風暴的狂空餘波，重擊全體生存者。", icon: "🌪" },
        { name: "終焉影隕 Doomsday Eclipse", duration: 12, damage: 100, description: "撕裂虛空維度引導死寂星體墜落地面，一旦砸下直接觸發毀天滅地的終極葬歌。", icon: "💥" }
      ]
    }
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/70 backdrop-blur-md select-none">
      <div className="w-full max-w-2xl bg-zinc-900 border border-zinc-800 rounded-none shadow-2xl overflow-hidden max-h-[85vh] flex flex-col text-zinc-100">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-805 bg-black text-white">
          <div className="flex items-center gap-2">
            <Skull className="w-5 h-5 text-zinc-400 animate-pulse" />
            <h2 className="text-sm font-bold tracking-widest font-mono uppercase text-zinc-100">
              古老編年史 • 敵方黑影技能圖鑑 SOURCE SHADOW MOVEPOOL
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-none hover:bg-zinc-800 text-zinc-400 hover:text-white transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6 overflow-y-auto bg-zinc-950 flex-1">
          <div className="bg-zinc-900 border-l-2 border-zinc-500 p-3 text-[10px] text-zinc-400 font-mono tracking-wide leading-relaxed">
            ℹ️ <strong className="text-zinc-200">滯留反制系統 (STAY COUNTERACTION)</strong>：<br/>
            圖騰連鎖一筆畫排程最大極限為 16 秒（步）。若你的連鎖路徑秒數短於此限，Boss 在該局剩餘步進時間內（留在BOSS領地）所發動的所有反擊，將自動獲得「1.5x 倍終極破壞加值」！請竭力用最長線條串聯行動！
          </div>

          <div className="space-y-6">
            {bosses_data.map((boss, idx) => {
              const isCurrent = currentBossName && (
                currentBossName.includes(boss.alias.split(" ")[0]) || 
                currentBossName.includes(boss.name.split(" ")[0])
              );
              return (
                <div 
                  key={idx} 
                  className={`border bg-zinc-900/60 p-4 transition-all ${
                    isCurrent 
                      ? "border-zinc-400 ring-2 ring-zinc-500/20 bg-zinc-900" 
                      : "border-zinc-800/80"
                  }`}
                >
                  {/* Boss detail header */}
                  <div className="flex justify-between items-center border-b border-zinc-800 pb-2 mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-black border border-zinc-800 flex items-center justify-center p-1 shrink-0">
                        <BossTotem id={boss.artId} className="w-10 h-10" />
                      </div>
                      <div>
                        <span className="text-xs font-bold text-zinc-100 flex items-center gap-2">
                          {boss.name}
                          {isCurrent && (
                            <span className="bg-zinc-100 text-zinc-950 text-[8px] font-black px-1.5 py-0.5 animate-pulse uppercase tracking-wider">
                              當前宿敵 SHADOW TARGET
                            </span>
                          )}
                        </span>
                        <span className="text-[9px] text-zinc-500 font-bold tracking-widest block mt-1 uppercase leading-none">{boss.tier}</span>
                      </div>
                    </div>
                  </div>

                  <p className="text-[11px] text-zinc-450 leading-relaxed mb-4 italic">
                    {boss.desc}
                  </p>

                  {/* Skills Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {boss.skills.map((sk, skIdx) => (
                      <div key={skIdx} className="bg-zinc-950 border border-zinc-900 p-3 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center gap-1.5 font-bold text-xs text-zinc-200">
                            <span>{sk.icon}</span>
                            <span className="tracking-wide text-[11px] font-mono">{sk.name}</span>
                          </div>
                          <p className="text-[10px] text-zinc-450 mt-1.5 leading-relaxed font-sans">
                            {sk.description}
                          </p>
                        </div>
                        
                        <div className="flex justify-between items-center text-[9px] font-mono font-bold mt-3 pt-2 border-t border-zinc-900 text-zinc-300">
                          <span className="bg-zinc-900 text-zinc-400 px-2 py-0.5 border border-zinc-800">時序蓄能 {sk.duration}s</span>
                          <span className="text-zinc-100 uppercase">殺傷: {sk.damage} HP</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-zinc-950 border-t border-zinc-850 text-right">
          <button
            onClick={onClose}
            className="w-full py-2.5 bg-zinc-100 hover:bg-white text-zinc-950 text-[9px] uppercase tracking-[0.25em] font-black transition shadow-sm rounded-none cursor-pointer"
          >
            關閉圖鑑 CLOSE CHRONICLE
          </button>
        </div>
      </div>
    </div>
  );
}
