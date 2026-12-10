import { isStorySurfaceTap, StoryCue, useStoryExit } from './StoryCue';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import mountain from '../assets/art/story/opening.webp';
import fogLeft from '../assets/art/screens/map-layers/large-mist-left.webp';
import fogRight from '../assets/art/screens/map-layers/large-mist-right.webp';
import temple from '../assets/art/screens/title-layers/temple.webp';
import gear from '../assets/art/boss/gear-banner.webp';
import keeper from '../assets/art/boss/future/10-temple-seal-keeper/banner.webp';
import closedEye from '../assets/art/screens/title-layers/eye-closed.webp';
import gate from '../assets/art/story/gate.webp';
import victory from '../assets/art/screens/ink-victory.jpg';
import tea from '../assets/art/story/tea.webp';
import stele from '../assets/art/story/stele.webp';
import ending from '../assets/art/story/ending.webp';
import finalCg from '../assets/art/story/finale.jpg';

import type { StoryBell } from '../utils/useCampaignMusic';

const openingKey = 'chengfu-opening-v1';

export function hasSeenOpening() {
  try { return localStorage.getItem(openingKey) === '1'; }
  catch { return false; }
}

export function rememberOpening() {
  try { localStorage.setItem(openingKey, '1'); }
  catch { /* The current session can still enter the title. */ }
}

type ChapterStory = 3 | 6 | 10 | 11;
export type StoryId = 'opening' | 'foothill' | ChapterStory;
type Shot = {
  title: string;
  text: string | readonly string[];
  art: string;
  look?: 'lamps' | 'sealed' | 'stele' | 'gate' | 'ending' | 'finale';
};

const stories: Record<StoryId, { exit: string; shots: Shot[] }> = {
  opening: { exit: '進入主畫面', shots: [
    { title: '山路有燈', text: ['從前，最後一盞茶棚的燈，總會等夜行人過了轉角才熄。', '山路靠一座座石壇守護。神廟每晚敲三下鐘。聽到第三下，守山人就知道沿途平安，可以下山。'], art: mountain, look: 'lamps' },
    { title: '最後一響', text: ['那夜，第一下鐘照常響了。第二下過後，渡口的水忽然往山上流。', '黑霧從渡口漫上山路。有人沿石階往下走，卻一次又一次走回同一盞燈旁。', '山腳的人等了很久。第三下鐘始終沒響。'], art: mountain, look: 'sealed' },
    { title: '一夜封山', text: ['守山人下令封山，把還在山上的人送出去，免得再有人困在霧裡。', '最後一隊人剛過橋，橋就斷了。連著各座石壇的符線也斷了，山腳從此收不到神廟的消息。', '後來山腳又有人開茶棚。那盞借給夜行人的燈，卻再也沒掛回去。'], art: mountain, look: 'sealed' },
  ] },
  foothill: { exit: '上山', shots: [
    { title: '山腳茶棚', text: ['你來到茶棚，想找一條上山的路。老人倒了茶，說山路還在，卻被黑霧堵死了。', '「先去找山腳的石壇。」他把第二隻杯子倒扣。「讓石壇重新亮起來，霧就會退開一段。」'], art: tea },
  ] },
  3: { exit: '繼續', shots: [
    { title: '巨偶停槌', text: ['巨偶的槌落在石槽裡。槽邊還卡著爛木，像是從前給人過門用的踏板。', '你等回音散盡，才聽見牠胸口的齒輪還在轉。每到同一個位置，便空響一聲。'], art: gear },
    { title: '斷線', text: ['你把光伸進裂縫。齒輪旁有一枚和山腳石壇一樣的印記。這道石門也聽從石壇的命令。', '幽林的符線本來一路接到石門。線一斷，巨偶就一直守著門，再沒收到讓人通過的命令。'], art: gear, look: 'gate' },
    { title: '門開半尺', text: ['你順著磨亮的地方補上一筆。這一回，齒輪咬住了。', '石門只挪開半尺。你側身擠過去，山風迎面吹來。'], art: gate },
  ] },
  6: { exit: '繼續', shots: [
    { title: '霧退', text: ['獸影倒下，坡上忽然靜了。你先聽見一滴水落進石縫，又一滴。', '水往山下流。你等霧退了一些，才看見牠一直伏在一面裂碑旁。'], art: stele, look: 'stele' },
    { title: '封山令', text: ['你蹲下來，用撿來的燈繩擦掉碑面上的泥。', '「封山，直到災厄過去。」', '你摸到裂縫下還有刻痕。封山令原來還有下半句。'], art: stele, look: 'stele' },
    { title: '碑上的下半句', text: ['「諸壇盡驗，方可開山。」', '碑上說，要等每座石壇都回報平安，神廟才會開山。橋斷後，回報送不到山頂。災厄過去了，封山令卻一直在。', '你得把剩下的符線接到神廟。等沿路石壇都能回報平安，山頂才能下令開山。'], art: stele, look: 'stele' },
  ] },
  10: { exit: '返回地圖', shots: [
    { title: '門楣認印', text: ['執印使攤開手。那枚原本朝著你的印，低了下去。', '你修過的石壇一座座送來訊息。山腳、石廊、渡口都回報了平安。'], art: keeper, look: 'gate' },
    { title: '山頂回應', text: ['符線到了殿門，卻停在門檻。神廟還沒收到整條山路的回報，只差把最後一段接進去。', '山頂那隻眼還閉著。你回頭看，來時留下的符光正朝殿門聚過來。'], art: temple, look: 'gate' },
  ] },
  11: { exit: '返回地圖', shots: [
    { title: '最後收筆', text: ['你把最後一筆從門檻牽進殿內，接上神廟的主壇。', '沿途修好的石壇依序亮起。渡口、石門、幽林，連山腳那座最小的石壇，也送回了一聲平安。'], art: victory },
    { title: '第三下鐘聲', text: ['無相天瞳驗完了最後一座石壇。殿前封山令的刻痕逐字熄滅，山門緩緩敞開。', '黑霧從石階和渡口散盡。神廟敲響第三下鐘，這一次，山腳的人也聽見了。'], art: ending, look: 'ending' },
    { title: '山路重新開放', text: ['幾天後，你在茶棚看見第一隊行人跨過修好的橋。他們傍晚才下山，還捎來一壺神廟的泉水。', '老人把倒扣多年的杯子翻過來，替你斟滿茶。天快黑了，他起身把那盞借給夜行人的燈掛回門邊。'], art: ending, look: 'ending' },
    { title: '《成符》・全劇終', text: '封山令已解除，黑霧已散。全十一關通關。', art: finalCg, look: 'finale' },
  ] },
};

export function storyImages(id: StoryId) {
  return [
    ...stories[id].shots.map(shot => shot.art),
    ...(id === 'opening' || id === 6 ? [fogLeft, fogRight] : []),
    ...(id === 10 ? [closedEye] : []),
  ];
}

export function isChapterStory(stage: number): stage is ChapterStory {
  return stage === 3 || stage === 6 || stage === 10 || stage === 11;
}

export const victoryLines: Partial<Record<number, string>> = {
  1: '泥裡露出一截燈繩。山腳的人，以前真的走過這條路。',
  2: '根下的螺紋和石壇一樣。它原本還往山上延伸。',
  4: '落石停了。廊的另一頭，傳來入山後第一陣風。',
  5: '僧影留下的那盞燈又亮了。這一次，山路沒有繞回原處。',
  7: '槐根鬆開石階。舊印見了水光，往山下回亮一格。',
  8: '橋還斷著。你把符線接過橋基，對岸的守印立刻回了光。',
  9: '灰底露出登殿的印。那些面具，每一張都刻著它。',
};

const lamps = [[62, 13], [66, 22], [59, 30], [67, 37], [53, 44], [47, 52], [42, 60], [51, 65]];

export function CampaignStory({ id, finish, skip, playBell }: {
  id: StoryId;
  finish: () => void;
  skip: () => void;
  playBell: (bell: StoryBell) => (() => void) | undefined;
}) {
  const [index, setIndex] = useState(0);
  const [beat, setBeat] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const stopBell = useRef<(() => void) | undefined>(undefined);
  const story = stories[id];
  const shot = story.shots[index];
  const isFinale = shot.look === 'finale';
  const next = story.shots[index + 1];
  const lines = typeof shot.text === 'string' ? [shot.text] : shot.text;
  const exitDuration = id === 'opening' ? 560 : id === 10 ? 640 : id === 11 ? 790 : 420;
  const { leaving, leave } = useStoryExit(exitDuration);
  const hasNextLine = beat + 1 < lines.length;
  const cueLabel = hasNextLine ? '繼續閱讀' : next ? '下一幕' : story.exit;
  const hasFog = shot.look === 'sealed' || (shot.look === 'stele' && index === 0);

  useEffect(() => {
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, [index]);

  useEffect(() => () => stopBell.current?.(), []);

  function advance() {
    if (hasNextLine) {
      setBeat(previous => Math.min(lines.length - 1, previous + 1));
      return;
    }
    if (!next) {
      leave(finish);
      return;
    }
    if (index === 0 && (id === 'opening' || id === 11)) {
      stopBell.current = playBell(id === 'opening' ? 'opening' : 'ending');
    }
    setBeat(0);
    setIndex(previous => previous + 1);
  }

  return (
    <section className="campaign-story" onClick={event => { if (!isFinale && isStorySurfaceTap(event)) advance(); }} aria-labelledby="story-title" data-story={id} data-shot={index + 1} data-beat={beat + 1} data-look={shot.look} style={{ '--scene-out': exitDuration + 'ms' } as CSSProperties}>
      <div className="campaign-story-art" aria-hidden="true">
        <img key={shot.art} className="story-scene-image" src={shot.art} alt="" fetchPriority="high" />
        {(shot.look === 'lamps' || shot.look === 'sealed') && <div className="story-lamps">
          {lamps.map(([x, y], order) => <i key={y} style={{ left: x + '%', top: y + '%', '--lamp-order': order } as CSSProperties} />)}
        </div>}
        {id === 10 && index === 1 && <img className="story-closed-eye" src={closedEye} alt="" />}
        {hasFog && <div className="story-weather" data-retreat={shot.look === 'stele'}>
          <img src={fogLeft} alt="" /><img src={fogRight} alt="" />
        </div>}
      </div>
      {!isFinale && <button type="button" className="story-skip" disabled={leaving} onClick={() => leave(skip)}>略過</button>}
      <div className="story-entry-veil" aria-hidden="true" />
      {leaving && <div className="story-exit-veil" aria-hidden="true" />}
      <div className="campaign-story-copy" key={index}>
        <h1 id="story-title" ref={heading} tabIndex={-1}>{shot.title}</h1>
        {isFinale ? (
          <>
            <p>{lines[beat]}</p>
            <button type="button" className="prologue-command finale-return" disabled={leaving} onClick={advance}>{cueLabel}</button>
          </>
        ) : <StoryCue disabled={leaving} onAdvance={advance} label={cueLabel}>
          <p className="story-beat" key={beat}>{lines[beat]}</p>
        </StoryCue>}
      </div>
    </section>
  );
}
