// What happens when someone swipes down to refresh.
import { useCallback, useState } from 'react';
import type { ComponentRef, Ref } from 'react';
import type { ScrollView, ScrollViewProps } from 'react-native';

import { useAppState } from './state/app-state';
import { openNewerVersion } from './version';

export type PageScrollProps = ScrollViewProps & {
  ref?: Ref<ComponentRef<typeof ScrollView>>;
  /** What this page shows that is not shared with the other pages. */
  onRefresh?: () => Promise<void>;
  /** For pages where people type, so that nothing they typed can be lost. */
  keepOpen?: boolean;
};

const SHORTEST = 600; // So the spinner can be seen, and a quick refresh does not look ignored.

export function useRefresh(
  onRefresh?: () => Promise<void>,
  keepOpen?: boolean,
): [boolean, () => Promise<void>] {
  const { signedIn, reload, checkViolations } = useAppState();
  const [refreshing, setRefreshing] = useState(false);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.allSettled([
      onRefresh?.(),
      // Saved cars and tickets first, then anything newer from NYC.
      signedIn ? reload().then(checkViolations) : undefined,
      new Promise((resolve) => setTimeout(resolve, SHORTEST)),
    ]);
    if (!keepOpen) await openNewerVersion().catch(() => {});
    setRefreshing(false);
  }, [onRefresh, keepOpen, signedIn, reload, checkViolations]);

  return [refreshing, refresh];
}
