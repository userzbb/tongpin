import React, { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft, Heart, MessageCircle, ShieldCheck, Sparkles, UserPlus } from 'lucide-react-native';
import { colors, radius } from '../theme';
import { Txt } from '../components/ui';
import { Empty, Failure, Loading } from '../components/states';
import { api, useResource, type NotificationItem } from '../api';
import type { RootProps } from '../navigation';

const ICONS = {
  like: Heart,
  match: UserPlus,
  message: MessageCircle,
  system: Sparkles,
  moderation: ShieldCheck,
} as const;

const TINTS = {
  like: '#FFEDF1',
  match: '#F2EEFF',
  message: '#E9F8F1',
  system: '#FFF6E5',
  moderation: '#F1F1F5',
} as const;

export default function Notifications({ navigation }: RootProps<'Notifications'>) {
  const list = useResource(() => api.getNotifications(), []);

  useEffect(() => {
    if (!list.data?.some((item) => !item.read)) return;
    void api.markNotificationsRead().then(() => list.reload());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list.data]);

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <View style={styles.nav}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={12} accessibilityLabel="返回">
          <ChevronLeft size={26} color={colors.ink} />
        </Pressable>
        <Txt size={15} weight="600">
          通知
        </Txt>
        <View style={{ width: 26 }} />
      </View>

      {list.loading ? (
        <Loading />
      ) : list.error ? (
        <Failure message={list.error} onRetry={list.reload} />
      ) : !list.data?.length ? (
        <Empty text="还没有通知" />
      ) : (
        <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}>
          {list.data.map((item: NotificationItem) => {
            const Icon = ICONS[item.kind] ?? Sparkles;
            return (
              <View key={item.id} style={styles.row}>
                <View style={[styles.icon, { backgroundColor: TINTS[item.kind] ?? colors.surface }]}>
                  <Icon size={16} color={colors.ink2} />
                </View>
                <View style={{ flex: 1, gap: 3 }}>
                  <Txt size={14} weight={item.read ? '400' : '600'}>
                    {item.title}
                  </Txt>
                  {item.body ? (
                    <Txt size={12} color={colors.ink3} numberOfLines={2}>
                      {item.body}
                    </Txt>
                  ) : null}
                </View>
                {item.read ? null : <View style={styles.unread} />}
              </View>
            );
          })}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.page },
  nav: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: radius.chip,
    backgroundColor: colors.surface,
  },
  icon: { width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  unread: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary },
});
