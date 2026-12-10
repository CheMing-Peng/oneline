import { useEffect, useRef, type CSSProperties } from 'react';
import { Volume2, VolumeX } from 'lucide-react';

function openSoundDialog(dialog: HTMLDialogElement | null) {
  if (!dialog || dialog.open) return;
  dialog.showModal();
  dialog.querySelector('h2')?.focus({ preventScroll: true });
}

export function SoundControl({ enabled, volume, onEnabled, onVolume }: {
  enabled: boolean | null;
  volume: number;
  onEnabled: (enabled: boolean) => void;
  onVolume: (volume: number) => void;
}) {
  const settings = useRef<HTMLDialogElement>(null);
  const startup = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (enabled === null) openSoundDialog(startup.current);
  }, [enabled]);

  if (enabled === null) {
    return (
      <dialog ref={startup} className="game-system-dialog" aria-labelledby="sound-prompt-title"
        onCancel={event => event.preventDefault()}>
        <header className="game-sound-heading">
          <span className="game-sound-seal"><Volume2 size={21} aria-hidden="true" /></span>
          <div>
            <h2 id="sound-prompt-title" tabIndex={-1}>要開啟聲音嗎？</h2>
            <p>配樂與音效可在遊戲中調整。</p>
          </div>
        </header>
        <div className="game-system-actions">
          <button type="button" onClick={() => onEnabled(false)}>靜音遊玩</button>
          <button className="game-sound-primary" type="button" onClick={() => onEnabled(true)}>開啟聲音</button>
        </div>
      </dialog>
    );
  }

  const audible = enabled && volume > 0;
  const SoundIcon = audible ? Volume2 : VolumeX;
  return (
    <>
      <button className="game-sound-button" type="button" aria-label="聲音設定" aria-haspopup="dialog"
        data-sound-on={audible} onClick={() => openSoundDialog(settings.current)}>
        <span className="game-sound-seal"><SoundIcon size={19} aria-hidden="true" /></span>
      </button>
      <dialog ref={settings} className="game-system-dialog" aria-labelledby="sound-settings-title">
        <header className="game-sound-heading">
          <span className="game-sound-seal" data-sound-on={audible}><SoundIcon size={21} aria-hidden="true" /></span>
          <h2 id="sound-settings-title" tabIndex={-1}>聲音設定</h2>
        </header>
        <div className="game-volume" data-sound-on={audible} style={{ '--volume': volume + '%' } as CSSProperties}>
          <div className="game-volume-label">
            <label htmlFor="game-master-volume">音量</label>
            <output htmlFor="game-master-volume">{volume}%</output>
          </div>
          <input id="game-master-volume" type="range" min="0" max="100" value={volume}
            onChange={event => onVolume(event.target.valueAsNumber)} />
        </div>
        <div className="game-system-actions">
          <button type="button" onClick={() => onEnabled(!enabled)}>{enabled ? '靜音' : '開啟聲音'}</button>
          <form method="dialog"><button className="game-sound-primary" type="submit">完成</button></form>
        </div>
      </dialog>
    </>
  );
}
