// A page that scrolls and refreshes when pulled down. Websites saved to a phone's home screen do
// not get this from the phone, so it is made here.
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, Animated, ScrollView, View } from 'react-native';

import { useRefresh, type PageScrollProps } from '../refresh';
import { themed, useTheme } from '../theme';
import { Icon } from './icons';

const FAR_ENOUGH = 64;
const FARTHEST = 96;
const SIZE = 44;

export function PageScroll({ onRefresh, keepOpen, ref, ...props }: PageScrollProps) {
  const styles = useStyles();
  const { colors } = useTheme();
  const [refreshing, refresh] = useRefresh(onRefresh, keepOpen);
  const [ready, setReady] = useState(false);
  const [pulled] = useState(() => new Animated.Value(0));
  const box = useRef<ComponentRef<typeof View>>(null);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  // The listeners below stay in place, so they read the newest values from here.
  const now = useRef({ refresh, refreshing });
  useEffect(() => {
    now.current = { refresh, refreshing };
  });

  useEffect(() => {
    const area = box.current as unknown as HTMLElement;
    let start: { x: number; y: number } | null = null;
    let pulling = false;
    let distance = 0;

    const settle = (to: number) =>
      Animated.timing(pulled, { toValue: to, duration: 180, useNativeDriver: false }).start();

    const onStart = (event: TouchEvent) => {
      const page = scroll.current?.getScrollableNode() as HTMLElement | undefined;
      const atTop = !!page && page.scrollTop <= 0;
      const [finger] = event.touches;
      pulling = false;
      distance = 0;
      start =
        atTop && event.touches.length === 1 && !now.current.refreshing
          ? { x: finger.clientX, y: finger.clientY }
          : null;
    };
    const onMove = (event: TouchEvent) => {
      if (!start) return;
      const down = event.touches[0].clientY - start.y;
      if (!pulling) {
        const across = Math.abs(event.touches[0].clientX - start.x);
        // Scrolling, zooming and sideways swipes stay as they are.
        if (event.touches.length > 1 || down < 0 || across > down) {
          start = null;
          return;
        }
        if (down === 0) return;
        pulling = true;
      }
      // Otherwise the browser would bounce the page, or start its own refresh as well.
      if (event.cancelable) event.preventDefault();
      distance = Math.max(0, Math.min(FARTHEST, down * 0.5));
      pulled.setValue(distance);
      setReady(distance >= FAR_ENOUGH);
    };
    const finish = (enough: boolean) => {
      if (!pulling) return;
      start = null;
      pulling = false;
      setReady(false);
      if (!enough) return settle(0);
      settle(FAR_ENOUGH);
      now.current.refresh().finally(() => settle(0));
    };
    const onEnd = () => finish(distance >= FAR_ENOUGH);
    const onCancel = () => finish(false);

    area.addEventListener('touchstart', onStart, { passive: true });
    area.addEventListener('touchmove', onMove, { passive: false });
    area.addEventListener('touchend', onEnd);
    area.addEventListener('touchcancel', onCancel);
    return () => {
      area.removeEventListener('touchstart', onStart);
      area.removeEventListener('touchmove', onMove);
      area.removeEventListener('touchend', onEnd);
      area.removeEventListener('touchcancel', onCancel);
    };
  }, [pulled]);

  return (
    <View ref={box} style={styles.box}>
      <ScrollView
        {...props}
        ref={(node) => {
          scroll.current = node;
          if (typeof ref === 'function') ref(node);
          else if (ref) ref.current = node;
        }}
      />
      <Animated.View
        role="status"
        aria-label={refreshing ? 'Refreshing' : undefined}
        style={[
          styles.bubble,
          {
            opacity: pulled.interpolate({ inputRange: [0, 24], outputRange: [0, 1] }),
            transform: [{ translateY: Animated.subtract(pulled, SIZE + 4) }],
          },
        ]}
      >
        {refreshing ? (
          <ActivityIndicator color={colors.ink} />
        ) : (
          <View style={{ transform: [{ rotate: ready ? '90deg' : '-90deg' }] }}>
            <Icon name="back" size={22} color={colors.ink} thick={2.2} />
          </View>
        )}
      </Animated.View>
    </View>
  );
}

const useStyles = themed((colors) => ({
  box: { flex: 1, overflow: 'hidden' },
  bubble: {
    position: 'absolute',
    top: 0,
    alignSelf: 'center',
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.raised,
    pointerEvents: 'none',
  },
}));
