import { useCallback, useEffect, useRef } from 'react';
import campaignUrl from '../assets/music/cathedral-in-the-forest.mp3?url';
import bossUrl from '../assets/music/epic-boss-battle.mp3?url';
import twoBells from '../assets/art/story/two-bells.wav';
import lastBell from '../assets/art/story/last-bell.wav';

type Track = 'campaign' | 'boss';
export type StoryBell = 'opening' | 'ending';

const tracks = [
  { id: 'campaign', url: campaignUrl, volume: 0.24 },
  { id: 'boss', url: bossUrl, volume: 0.19 },
] as const;
const bellUrls = { opening: twoBells, ending: lastBell };

export function useCampaignMusic(track: Track | null, volume: number) {
  const desiredTrack = useRef(track);
  const desiredVolume = useRef(volume);
  const controller = useRef<{
    update: () => void;
    unlock: () => void;
    playBell: (bell: StoryBell) => (() => void) | undefined;
  } | null>(null);

  useEffect(() => {
    desiredTrack.current = track;
    desiredVolume.current = volume;
    controller.current?.update();
  }, [track, volume]);

  useEffect(() => {
    let context: AudioContext | undefined;
    let master: GainNode | undefined;
    let disposed = false;
    let loading = false;
    let playing: Track | null = null;
    const channels = new Map<Track, { gain: GainNode; source: AudioBufferSourceNode; started: boolean }>();
    const bells = new Map<StoryBell, AudioBuffer>();

    const update = () => {
      if (!context || !master || context.state !== 'running') return;
      const now = context.currentTime;
      master.gain.setTargetAtTime(desiredVolume.current, now, 0.04);
      const requested = desiredTrack.current;
      const next = requested && channels.has(requested) ? requested : null;
      if (next === playing) return;

      for (const { id, volume: trackVolume } of tracks) {
        const channel = channels.get(id);
        if (!channel) continue;
        if (id === next && !channel.started) {
          channel.source.start();
          channel.started = true;
        }
        channel.gain.gain.setTargetAtTime(id === next ? trackVolume : 0, now, 0.22);
      }
      playing = next;
    };

    const decode = async (audio: AudioContext, url: string) => {
      const response = await fetch(url, { priority: 'low' });
      if (!response.ok) throw new Error('Audio download failed');
      return audio.decodeAudioData(await response.arrayBuffer());
    };

    const loadAudio = (audio: AudioContext, output: GainNode) => {
      for (const { id, url } of tracks) {
        void decode(audio, url).then(buffer => {
          if (disposed) return;
          const gain = audio.createGain();
          gain.gain.value = 0;
          gain.connect(output);
          const source = audio.createBufferSource();
          source.buffer = buffer;
          source.loop = true;
          source.connect(gain);
          channels.set(id, { gain, source, started: false });
          update();
        }).catch(() => { /* Optional audio should never block a scene. */ });
      }
      for (const id of ['opening', 'ending'] as const) {
        void decode(audio, bellUrls[id]).then(buffer => {
          if (!disposed) bells.set(id, buffer);
        }).catch(() => { /* Optional audio should never block a scene. */ });
      }
    };

    const unlock = () => {
      if (!window.AudioContext) return;
      try {
        const audio = context ??= new AudioContext();
        if (!master) {
          master = audio.createGain();
          master.gain.value = 0;
          master.connect(audio.destination);
        }
        const output = master;
        void audio.resume().then(() => {
          if (disposed || audio.state !== 'running') return;
          if (!loading) {
            loading = true;
            loadAudio(audio, output);
          }
          update();
        }).catch(() => { /* A later interaction can retry playback. */ });
      } catch {
        // Audio initialization must never interrupt the game.
      }
    };

    controller.current = {
      update,
      unlock,
      playBell(bell) {
        const buffer = bells.get(bell);
        if (!context || !master || !buffer || !desiredVolume.current || context.state !== 'running') return;
        const gain = context.createGain();
        gain.gain.value = 0.65;
        gain.connect(master);
        const source = context.createBufferSource();
        source.buffer = buffer;
        source.connect(gain);
        source.onended = () => {
          source.disconnect();
          gain.disconnect();
        };
        source.start();
        return () => source.stop();
      },
    };
    const retry = () => {
      if (context && context.state !== 'running' && desiredVolume.current > 0) unlock();
    };
    window.addEventListener('pointerup', retry, true);
    window.addEventListener('keydown', retry, true);
    return () => {
      disposed = true;
      controller.current = null;
      window.removeEventListener('pointerup', retry, true);
      window.removeEventListener('keydown', retry, true);
      void context?.close().catch(() => {});
    };
  }, []);

  return {
    unlock: useCallback(() => controller.current?.unlock(), []),
    playBell: useCallback((bell: StoryBell) => controller.current?.playBell(bell), []),
  };
}
