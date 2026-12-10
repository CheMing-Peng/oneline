import { useEffect, useState } from 'react';

const readyImages = new Set<string>();
const pendingImages = new Map<string, Promise<void>>();

function prepareImage(url: string) {
  if (readyImages.has(url)) return Promise.resolve();
  const pending = pendingImages.get(url);
  if (pending) return pending;

  const request = new Promise<void>((resolve, reject) => {
    const image = new Image();
    const timeout = window.setTimeout(() => {
      reject(new Error('Image download timed out'));
      image.removeAttribute('src');
    }, 20000);
    image.src = url;
    void image.decode().then(() => {
      window.clearTimeout(timeout);
      resolve();
    }, error => {
      window.clearTimeout(timeout);
      reject(error);
    });
  }).then(() => {
    readyImages.add(url);
  }).finally(() => {
    pendingImages.delete(url);
  });
  pendingImages.set(url, request);
  return request;
}

export function useSceneImages(current: readonly string[], upcoming: readonly string[]) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ scene: readonly string[]; attempt: number; failed: boolean }>();
  const ready = current.every(url => readyImages.has(url));

  useEffect(() => {
    let active = true;
    const currentRequests = current.map(prepareImage);
    void Promise.allSettled(currentRequests).then(results => {
      if (!active) return;
      const failed = results.some(item => item.status === 'rejected');
      setResult({ scene: current, attempt, failed });
      if (!failed) {
        for (const url of upcoming) void prepareImage(url).catch(() => {});
      }
    });
    return () => { active = false; };
  }, [current, upcoming, attempt]);

  return {
    ready,
    failed: result?.scene === current && result.attempt === attempt && result.failed,
    retry: () => setAttempt(value => value + 1),
  };
}
