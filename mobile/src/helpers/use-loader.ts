import { useIsFocused } from 'expo-router';
import { useEffect, useEffectEvent, useRef, useState } from 'react';

import { errorMessage } from '@/helpers/error-message';

type Snapshot<T> = { key: string; data?: T; error?: string; attempt: number };

export type Loaded<T> = {
  data: T | undefined;
  error: string | undefined;
  loading: boolean;
  reload: () => void;
};

export function useLoader<T>(key: string, load: () => Promise<T>): Loaded<T> {
  const [attempt, setAttempt] = useState(0);
  const [snapshot, setSnapshot] = useState<Snapshot<T>>({ key, attempt: -1 });
  const latest = useRef(0);

  const run = useEffectEvent((requestKey: string, requestAttempt: number) => {
    const request = ++latest.current;
    load().then(
      (data) => {
        if (request === latest.current) {
          setSnapshot({ key: requestKey, data, attempt: requestAttempt });
        }
      },
      (failure: unknown) => {
        if (request === latest.current) {
          setSnapshot((current) => ({
            key: requestKey,
            data: current.key === requestKey ? current.data : undefined,
            error: errorMessage(failure),
            attempt: requestAttempt,
          }));
        }
      },
    );
  });

  // A tab that is not open still loads once, so it is ready when it is swiped into view.
  const neverLoaded = useEffectEvent((requestKey: string) => snapshot.key !== requestKey || snapshot.attempt < 0);

  const focused = useIsFocused();
  useEffect(() => {
    if (focused || neverLoaded(key)) {
      run(key, attempt);
    }
  }, [focused, key, attempt]);

  const current = snapshot.key === key;
  return {
    data: current ? snapshot.data : undefined,
    error: current ? snapshot.error : undefined,
    loading: !current || snapshot.attempt !== attempt,
    reload: () => setAttempt((value) => value + 1),
  };
}
