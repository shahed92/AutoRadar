// The frame around every page once someone is signed in: the menu and the bar at the top.
import { router, usePathname } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { backend } from '../backend';
import { messageFor } from '../backend/types';
import { kinds } from '../reminders';
import { useAppState } from '../state/app-state';
import { themed, useTheme } from '../theme';
import { CarIcon, Icon, Logo, type IconName } from './icons';
import { ErrorText, ThemeButton } from './ui';

/** Wide enough to keep the menu open beside the page. */
export const useWide = () => useWindowDimensions().width >= 900;

function go(path: string, from: string) {
  if (path === from) return;
  // Always one step away from the dashboard, so the back button stays simple.
  if (from !== '/') router.dismissTo('/');
  if (path !== '/') router.push(path as '/');
}

/** The design's menu is 374 wide on a computer. Sizes are from it, times u. */
function Menu({ u, phone, onDone }: { u: number; phone?: boolean; onDone?: () => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const path = usePathname();
  const [error, setError] = useState('');

  const item = (
    label: string,
    target: string,
    icon: IconName | 'car',
    active = path === target,
  ) => {
    const color = active ? colors.accent : colors.ink;
    return (
      <Pressable
        key={label}
        accessibilityRole="link"
        aria-current={active ? 'page' : undefined}
        onPress={() => {
          onDone?.();
          go(target, path);
        }}
        style={({ pressed }) => [
          styles.item,
          {
            height: (target === '/' ? (phone ? 58 : 63) : phone ? 66 : 61.5) * u,
            paddingLeft: 24 * u,
            borderRadius: 10 * u,
          },
          active && styles.active,
          pressed && { opacity: 0.6 },
        ]}
      >
        <View style={{ width: 44 * u, alignItems: 'center' }}>
          {icon === 'car' ? (
            <CarIcon width={40 * u} color={color} thick={8} />
          ) : (
            <Icon name={icon} size={37 * u} color={color} />
          )}
        </View>
        <Text
          numberOfLines={1}
          style={[
            styles.itemText,
            { color, fontSize: Math.max(17, 24 * u), marginLeft: (phone ? 18 : 26) * u },
          ]}
        >
          {label}
        </Text>
      </Pressable>
    );
  };

  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{
        flexGrow: 1,
        paddingTop: insets.top + (phone ? 12 : 22) * u,
        paddingBottom: insets.bottom + 24 * u,
        paddingHorizontal: (phone ? 13 : 19) * u,
      }}
    >
      <View style={[styles.brandRow, { height: 80 * u, paddingLeft: (phone ? 12 : 22) * u }]}>
        <Logo size={(phone ? 49 : 62) * u} />
        <Text
          style={[
            styles.brandName,
            { fontSize: (phone ? 33 : 40) * u, marginLeft: (phone ? 13 : 16) * u },
          ]}
        >
          AutoRadar
        </Text>
        {onDone ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close menu"
            onPress={onDone}
            style={styles.close}
          >
            <Icon name="close" size={25} color={colors.ink} thick={2} />
          </Pressable>
        ) : null}
      </View>
      <View style={{ height: (phone ? 16 : 27) * u }} />
      {item('Dashboard', '/', 'dashboard')}
      {item('My Vehicles', '/vehicles', 'car', /^\/(vehicle|add-vehicle)/.test(path))}
      <Text
        style={[
          styles.label,
          {
            fontSize: Math.max(14, 19 * u),
            marginLeft: 22 * u,
            marginTop: 32 * u,
            marginBottom: 8 * u,
          },
        ]}
      >
        REMINDERS
      </Text>
      {item('Tickets & Violations', '/tickets', 'ticket')}
      {item('Tolls & E-ZPass', '/reminders/tolls', 'road')}
      {kinds.map((k) => item(k.label, `/reminders/${k.kind}`, k.icon))}
      <View style={{ flexGrow: 1, minHeight: 24 }} />
      {item('Account & Privacy', '/account', 'gear')}
      <Pressable
        accessibilityRole="button"
        onPress={async () => {
          setError('');
          try {
            await backend.signOut();
          } catch (problem) {
            setError(messageFor(problem));
          }
        }}
        style={({ pressed }) => [
          styles.item,
          { height: 58 * u, paddingLeft: 24 * u },
          pressed && { opacity: 0.6 },
        ]}
      >
        <View style={{ width: 44 * u, alignItems: 'center' }}>
          <Icon name="leave" size={35 * u} color={colors.ink} />
        </View>
        <Text
          style={[
            styles.itemText,
            { fontSize: Math.max(17, 24 * u), marginLeft: (phone ? 18 : 26) * u },
          ]}
        >
          Sign Out
        </Text>
      </Pressable>
      <ErrorText>{error}</ErrorText>
    </ScrollView>
  );
}

/** The menu beside the page, on wide screens. */
export function SideMenu() {
  const styles = useStyles();
  const width = Math.max(290, Math.min(374, useWindowDimensions().width * 0.302));
  return (
    <View style={[styles.side, { width }]}>
      <Menu u={width / 374} />
    </View>
  );
}

function initials({ name, email }: { name: string; email: string }) {
  const words = name.split(/\s+/).filter(Boolean);
  if (words.length > 1) return words[0][0] + words[words.length - 1][0];
  return (words[0] ?? email).slice(0, 1);
}

export function TopBar({ title, back }: { title: string; back: boolean }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const { me } = useAppState();
  const wide = useWide();
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const drawer = Math.min(280, window.width * 0.78);
  return (
    <View
      style={[
        styles.bar,
        { paddingTop: insets.top },
        wide ? { height: 132 + insets.top, paddingHorizontal: 38 } : { height: 72 + insets.top },
      ]}
    >
      {wide ? null : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open menu"
          onPress={() => setOpen(true)}
          style={styles.barButton}
        >
          <Icon name="menu" size={27} color={colors.ink} thick={2} />
        </Pressable>
      )}
      {back ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() => (router.canGoBack() ? router.back() : router.dismissTo('/'))}
          style={styles.barButton}
        >
          <Icon name="back" size={wide ? 30 : 25} color={colors.ink} thick={2} />
        </Pressable>
      ) : null}
      <Text
        accessibilityRole="header"
        numberOfLines={wide ? 1 : 2}
        // Long names go on two lines on a phone, instead of being cut off.
        style={[styles.title, { fontSize: wide ? 46 : title.length > 16 ? 19 : 23 }]}
      >
        {title}
      </Text>
      <ThemeButton />
      <Pressable
        accessibilityRole="link"
        accessibilityLabel="My account"
        onPress={() => router.navigate('/account')}
        style={[styles.me, wide ? styles.meWide : null]}
      >
        <Text style={[styles.meText, { fontSize: wide ? 23 : 16 }]}>
          {me ? initials(me).toUpperCase() : ''}
        </Text>
      </Pressable>

      <Modal
        visible={open && !wide}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <View style={styles.over}>
          <View style={[styles.side, { width: drawer }]}>
            <Menu u={0.72} phone onDone={() => setOpen(false)} />
          </View>
          <Pressable
            accessibilityLabel="Close menu"
            aria-hidden
            focusable={false}
            onPress={() => setOpen(false)}
            style={{ flex: 1 }}
          />
        </View>
      </Modal>
    </View>
  );
}

const useStyles = themed((colors) => ({
  side: { backgroundColor: colors.side, borderRightWidth: 1, borderRightColor: colors.sideLine },
  brandRow: { flexDirection: 'row', alignItems: 'center' },
  brandName: { flex: 1, fontWeight: '700', letterSpacing: -0.3, color: colors.ink },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  item: { flexDirection: 'row', alignItems: 'center', minHeight: 44 },
  active: { backgroundColor: colors.active },
  itemText: { flexShrink: 1, fontWeight: '500', color: colors.ink },
  label: { fontWeight: '600', letterSpacing: 1, color: colors.muted },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    backgroundColor: colors.surface,
  },
  barButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, fontWeight: '700', letterSpacing: -0.2, color: colors.ink },
  me: {
    width: 44,
    height: 44,
    borderRadius: 29,
    borderWidth: 2.5,
    borderColor: colors.yellow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  meWide: { width: 58, height: 58, borderWidth: 3 },
  meText: { fontWeight: '700', color: colors.ink },
  over: { flex: 1, flexDirection: 'row', backgroundColor: 'rgba(0, 0, 0, 0.55)' },
}));
