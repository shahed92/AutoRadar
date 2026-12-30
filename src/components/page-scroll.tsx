// A page that scrolls and refreshes when pulled down, using the phone's own refresh control.
import { RefreshControl, ScrollView } from 'react-native';

import { useRefresh, type PageScrollProps } from '../refresh';
import { useTheme } from '../theme';

export function PageScroll({ onRefresh, keepOpen, ...props }: PageScrollProps) {
  const { colors } = useTheme();
  const [refreshing, refresh] = useRefresh(onRefresh, keepOpen);
  return (
    <ScrollView
      {...props}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={refresh}
          tintColor={colors.ink}
          colors={[colors.accent]}
          progressBackgroundColor={colors.raised}
        />
      }
    />
  );
}
