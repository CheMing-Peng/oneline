import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';

export function isStorySurfaceTap(event: MouseEvent<HTMLElement>) {
  const target = event.target;
  if (!(target instanceof Element) || target.closest('button, a')) return false;
  const cue = event.currentTarget.querySelector<HTMLButtonElement>('.story-tap');
  return cue !== null && !cue.disabled && getComputedStyle(cue).visibility === 'visible';
}

export function StoryCue({ label, onAdvance, disabled, children }: {
  label: string;
  onAdvance: () => void;
  disabled: boolean;
  children: ReactNode;
}) {
  return (
    <div className="story-cue">
      <div aria-live="polite">{children}</div>
      <button type="button" className="story-tap" aria-label={label} disabled={disabled} onClick={onAdvance}>
        <span className="story-arrow" aria-hidden="true" />
      </button>
    </div>
  );
}

export function useStoryExit(duration: number) {
  const [leaving, setLeaving] = useState(false);
  const exitTimer = useRef<number | null>(null);
  useEffect(() => () => {
    if (exitTimer.current !== null) window.clearTimeout(exitTimer.current);
  }, []);

  function leave(finish: () => void) {
    if (exitTimer.current !== null) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      finish();
      return;
    }
    setLeaving(true);
    exitTimer.current = window.setTimeout(finish, duration);
  }

  return { leaving, leave };
}
