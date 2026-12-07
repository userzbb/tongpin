import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { Heart, Flame, MessageCircle, User } from 'lucide-react-native';
import { colors } from '../theme';
import { Txt } from './ui';

const items = {
  Discover: { Icon: Flame, label: '发现' },
  Likes: { Icon: Heart, label: '喜欢' },
  Messages: { Icon: MessageCircle, label: '消息' },
  Me: { Icon: User, label: '我的' },
} as const;

export function TabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
      <View style={styles.divider} />
      <View style={styles.row}>
        {state.routes.map((route, index) => {
          const meta = items[route.name as keyof typeof items];
          if (!meta) return null;
          const focused = state.index === index;
          const tint = focused ? colors.primary : colors.ink3;

          return (
            <Pressable
              key={route.key}
              accessibilityRole="button"
              accessibilityState={focused ? { selected: true } : {}}
              accessibilityLabel={meta.label}
              onPress={() => {
                const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!focused && !event.defaultPrevented) navigation.navigate(route.name);
              }}
              style={styles.tab}
            >
              <meta.Icon size={23} color={tint} strokeWidth={focused ? 2.4 : 2} />
              <Txt size={10} weight={focused ? '600' : '400'} color={tint}>
                {meta.label}
              </Txt>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { backgroundColor: colors.page },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.line },
  row: { flexDirection: 'row', paddingHorizontal: 8 },
  tab: { flex: 1, alignItems: 'center', gap: 4, paddingTop: 9 },
});
