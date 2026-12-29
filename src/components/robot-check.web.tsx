// Cloudflare Turnstile checks that a person, not a program, is asking for a login code.
// Supabase then checks the answer, so skipping this step in the browser gets nobody through.
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { View } from 'react-native';

import { useTheme } from '../theme';
import { ErrorText } from './ui';

export const robotKey = process.env.EXPO_PUBLIC_TURNSTILE_SITE_KEY ?? '';

type Turnstile = {
  render: (place: HTMLElement, options: Record<string, unknown>) => string;
  remove: (id: string) => void;
};

let loading: Promise<Turnstile> | undefined;

function loadTurnstile() {
  loading ??= new Promise<Turnstile>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.onload = () => resolve((window as unknown as { turnstile: Turnstile }).turnstile);
    script.onerror = () => {
      loading = undefined; // Lets the next visit to the page try again.
      reject(new Error('Robot check did not load'));
    };
    document.head.append(script);
  });
  return loading;
}

/** Calls back with the answer, or an empty text when there is none. An answer works only once. */
export function RobotCheck({ onAnswer }: { onAnswer: (answer: string) => void }) {
  const { name } = useTheme();
  const place = useRef<ComponentRef<typeof View>>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let stopped = false;
    let remove = () => {};
    loadTurnstile().then(
      (turnstile) => {
        if (stopped) return;
        const id = turnstile.render(place.current as unknown as HTMLElement, {
          sitekey: robotKey,
          theme: name,
          size: 'flexible',
          callback: (answer: string) => {
            setFailed(false);
            onAnswer(answer);
          },
          'expired-callback': () => onAnswer(''),
          'error-callback': () => setFailed(true),
        });
        remove = () => turnstile.remove(id);
      },
      () => setFailed(true),
    );
    return () => {
      stopped = true;
      remove();
    };
  }, [name, onAnswer]);

  return (
    <View>
      <View ref={place} />
      {failed ? (
        <ErrorText>
          The robot check could not load. Turn off your ad blocker for this page and refresh it.
        </ErrorText>
      ) : null}
    </View>
  );
}
