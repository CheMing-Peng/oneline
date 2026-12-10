/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Hero, EnemyBoss, EnemyMoveInstance, EnemyMoveTemplate, BossArtId } from '../types';
import { getCampaignBoss } from './campaignBosses';

export const HEROES_TEMPLATES: Hero[] = [
  {
    id: 0,
    name: "日輪螺紋獸",
    skillName: "螺旋衝擊",
    skillType: "PHYSICAL",
    maxHp: 120,
    currentHp: 120,
    desc: "螺旋巨力！一筆畫連接愈長蓄能愈深。六格起額外每多一格增傷 20%。",
    avatarColor: "bg-zinc-100 border-zinc-900 text-zinc-900",
    skills: [
      { name: "螺旋輕擊 • 釋能", minCells: 1, icon: "physical", scope: 'single', desc: "【基礎律】定額對 shadow 造成 30 點物理碎裂傷害" },
      { name: "雙波螺旋迴擊", minCells: 4, icon: "physical", scope: 'single', desc: "【進階律】定額對 shadow 造成 45 點物理碎裂傷害" },
      { name: "極曜螺旋破滅爆", minCells: 6, icon: "physical", scope: 'single', desc: "【極限律】基礎 60 點傷害，6格以上每多一格暴增 20% 高強度衝擊威力" }
    ]
  },
  {
    id: 1,
    name: "三冠原木獸",
    skillName: "天冠鳴徹",
    skillType: "MAGIC",
    maxHp: 80,
    currentHp: 80,
    desc: "符文轟鳴！吟唱遠古法陣，六格終極朝引爆巨大奧秘範圍衝擊。",
    avatarColor: "bg-zinc-100 border-zinc-900 text-zinc-900",
    skills: [
      { name: "天冠射線", minCells: 1, icon: "magic", scope: 'single', desc: "【基礎律】定額造成 40 點古法奧能崩解法術傷害" },
      { name: "三原雷怒霆擊", minCells: 4, icon: "magic", scope: 'single', desc: "【進階律】定額造成 60 點古法奧能崩解法術傷害" },
      { name: "萬樹終焉天罰劫", minCells: 6, icon: "magic", scope: 'single', desc: "【極限律】對黑影基礎 80 點高額傷害，6格以上每多一格超幅增壓 20% 法能" }
    ]
  },
  {
    id: 2,
    name: "風祈勾波獸",
    skillName: "聖源灌汪",
    skillType: "HEAL",
    maxHp: 95,
    currentHp: 95,
    desc: "風源救濟！引導生命之水灌入受創最重者之圖騰中，能吟唱極限群療修護全隊。",
    avatarColor: "bg-zinc-100 border-zinc-900 text-zinc-900",
    skills: [
      { name: "勾波暖流救急", minCells: 1, icon: "recovery", scope: 'single', desc: "【基礎律】本回合自動為「生命比率最低的隊友」修補並恢復 28 點生命" },
      { name: "風鳴聖印重力治癒", minCells: 4, icon: "recovery", scope: 'single', desc: "【進階律】本回合自動為「生命比率最低的隊友」修補並恢復 45 點生命" },
      { name: "風神祭禮 • 繁星聖歌", minCells: 6, icon: "recovery", scope: 'all', desc: "【極限律】為「全體存活圖騰隊友」基礎灌注 70 點群療，6格以上額外每多一格修護成效 +20%" }
    ]
  },
  {
    id: 3,
    name: "雙儀裂角獸",
    skillName: "影折崩裂",
    skillType: "CRIT",
    maxHp: 75,
    currentHp: 75,
    desc: "裂角死刺！爆擊刺客，5格以上累積高強爆發，暴擊機率高達 100% 造成穿刺。",
    avatarColor: "bg-zinc-100 border-zinc-900 text-zinc-900",
    skills: [
      { name: "裂角單突刺", minCells: 1, icon: "physical", scope: 'single', desc: "【基礎律】定額 20 點傷害，30% 機率強效爆擊成 1.5 倍威力 (>=5格時 100% 触发)" },
      { name: "雙儀瞬身穿心殺", minCells: 4, icon: "physical", scope: 'single', desc: "【進階律】定額 30 點傷害，45% 機率強效爆擊成 1.8 倍威力 (>=5格時 100% 触发)" },
      { name: "死神折角天誅瞬裂", minCells: 6, icon: "physical", scope: 'single', desc: "【極限律】基礎 40 點傷害，六格以上每多一格增傷 20%，必定暴擊，傷害為 2 倍。" }
    ]
  },
  {
    id: 4,
    name: "曜石菱盾獸",
    skillName: "曜光壁壘",
    skillType: "TANK",
    maxHp: 150,
    currentHp: 150,
    desc: "大地護核！製造堅不可摧之岩沙盾陣，全額抵擋吸收 BOSS 的蓄力反擊。",
    avatarColor: "bg-zinc-100 border-zinc-900 text-zinc-900",
    skills: [
      { name: "菱光石盾防線", minCells: 1, icon: "defense", scope: 'all', desc: "【基礎律】製造 25 點全隊防禦岩障盾牌（優先扣除王傷害）" },
      { name: "金剛黑砂曜障護膜", minCells: 4, icon: "defense", scope: 'all', desc: "【進階律】製造 38 點全隊防禦岩障盾牌（優先扣除王傷害）" },
      { name: "不碎荒古鐵璧之守", minCells: 6, icon: "defense", scope: 'all', desc: "【極限律】基礎石盾 50 點，6格以上每多一格增厚 20% 岩障厚度" }
    ]
  },
  {
    id: 5,
    name: "迴響潮汐獸",
    skillName: "潮音激盪",
    skillType: "BUFFER",
    maxHp: 85,
    currentHp: 85,
    desc: "律動共鳴！音波傳染。雖不擅直接攻擊，但迴增之音促使下一名隊友造成超額殺傷力。",
    avatarColor: "bg-zinc-100 border-zinc-900 text-zinc-900",
    skills: [
      { name: "潮音細響", minCells: 1, icon: "magic", scope: 'all', desc: "【基礎律】小幅削弱黑影 5 點生命，並激勵其他隊友使後續傷害 +20% (僅此回合)" },
      { name: "迴響狂災號角", minCells: 4, icon: "magic", scope: 'all', desc: "【進階律】小幅削弱黑影 10 點生命，並激勵其他隊友使後續傷害 +30% (僅此回合)" },
      { name: "太古巨潮重力狂歌", minCells: 6, icon: "magic", scope: 'all', desc: "【極限律】小幅削弱 15 點生命，提供基礎 +40% 全隊傷害激發，每多一格再 +5%" }
    ]
  }
];

export function getEnemyBossTemplates(level: number): EnemyBoss {
  const campaignBoss = getCampaignBoss(level);
  if (campaignBoss) return campaignBoss;
  const bosses: { name: string; avatar: string; movesPool: EnemyMoveTemplate[] }[] = [
    {
      name: "幽林影魅 • 百目之主 Depth Gunk Silhouette",
      avatar: "👁️‍🗨️",
      movesPool: [
        { name: "暗域凝蝕 Shadow Burn", duration: 4, kind: 'magic', scope: 'single', damage: 18, description: "以酸能灼蝕一名隨機存活英雄。", icon: "🔥" },
        { name: "深虛極腐酸雨 Burst Melt", duration: 6, kind: 'magic', scope: 'all', damage: 28, description: "朝上噴射高度重酸，形成毀滅酸雨腐蝕全隊", icon: "🌧️" }
      ]
    },
    {
      name: "禁忌巨偶 • 齒輪黑影 Ancient Gear Silhouette",
      avatar: "⚙️",
      movesPool: [
        { name: "重鋼影槌 Crushing Fist", duration: 4, kind: 'physical', scope: 'single', damage: 25, description: "以鋼臂重擊一名隨機存活英雄。", icon: "🔨" },
        { name: "高溫黑霧蒸汽 Overload Steam", duration: 6, kind: 'magic', scope: 'all', damage: 40, description: "蒸汽傷害由存活英雄分攤。四人存活時每人受 10 點傷害，若在滯留時命中則為每人 15 點。", icon: "💨" },
        { name: "雷光破滅線 Disintegrate Beam", duration: 10, kind: 'magic', scope: 'single', damage: 60, description: "長時聚能核心，向前方呈線性橫穿發射死光雷射", icon: "⚡" }
      ]
    },
    {
      name: "終界災獸 • 蝕世獸影 Eclipse Colossus Wyrm",
      avatar: "🐉",
      movesPool: [
        { name: "蝕骨影牙 Lava Bite Strike", duration: 5, kind: 'physical', scope: 'single', damage: 35, description: "高超劇毒液態刃影死死噬咬前排目標", icon: "🌋" },
        { name: "影翼風劫 Tempest of Void", duration: 8, kind: 'magic', scope: 'all', damage: 55, description: "鼓動影翼激盪起無盡黑色裂風肆虐所有人", icon: "🌪️" },
        { name: "終焉影隕 Doomsday Eclipse", duration: 12, kind: 'magic', scope: 'single', damage: 100, description: "引導寂滅星體墜落，引爆世界級滅世浩劫", icon: "💥" }
      ]
    }
  ];

  // 根據當前大關挑選對應的頭目
  let template = bosses[0];
  let artId: BossArtId = 'forest';
  if (level >= 3 && level < 6) {
    template = bosses[1];
    artId = 'gear';
  } else if (level >= 6) {
    template = bosses[2];
    artId = 'eclipse';
  }

  // 隨著關卡精實擴展 Boss 生命值
  const maxHp = 220 + level * 65;

  return {
    artId,
    name: template.name,
    maxHp,
    currentHp: maxHp,
    shield: 0,
    avatar: template.avatar,
    movesPool: template.movesPool,
    currentRoundMoves: []
  };
}

export function generateEnemyRoundMoves(boss: EnemyBoss): EnemyMoveInstance[] {
  const patterns = boss.halfHealthPatterns && boss.currentHp * 2 <= boss.maxHp
    ? boss.halfHealthPatterns : boss.patterns;
  if (patterns?.length) return patterns[Math.floor(Math.random() * patterns.length)];
  const instanceList: EnemyMoveInstance[] = [];
  let currentSum = 0;
  const maxCapacity = 16;

  // 填充隨機行動，且總冷卻時序不超過 16 秒
  for (let trial = 0; trial < 10; trial++) {
    const move = boss.movesPool[Math.floor(Math.random() * boss.movesPool.length)];
    if (currentSum + move.duration <= maxCapacity) {
      currentSum += move.duration;
      instanceList.push({ ...move, resolveStep: currentSum });
    }
    if (currentSum >= maxCapacity - 3) {
      break;
    }
  }

  // 備用防空防錯
  if (instanceList.length === 0) {
    const defaultMove = boss.movesPool[0];
    instanceList.push({ ...defaultMove, resolveStep: defaultMove.duration });
  }

  return instanceList;
}
