import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Crown, Heart, Lock, SlidersHorizontal } from 'lucide-react-native';
import { colors, gradients, radius, shadow } from '../theme';
import { Txt } from '../components/ui';
import { Image } from 'react-native';
import { api, useAction, useRefreshOnFocus, useResource } from '../api';
import { Failure, Loading } from '../components/states';
import type { TabProps } from '../navigation';

const segments = [
  { key: 'all', label: '全部', badge: '12' },
  { key: 'super', label: '超级喜欢', badge: '3' },
  { key: 'new', label: '新来的', badge: '5' },
];

export default function Likes({ navigation }: TabProps<'Likes'>) {
  const [tab, setTab] = useState('all');
  const likes = useResource(() => api.getReceivedLikes(), []);
  const [notice, setNotice] = useState<string | null>(null);
  const buy = useAction(async () => {
    const order = await api.createOrder('member_month');
    const result = await api.payOrder(order.orderId);
    setNotice(result.isMember ? `已开通会员，有效期至 ${result.memberUntil?.slice(0, 10)}` : '开通失败');
    likes.reload();
  });
  useRefreshOnFocus(likes.reload);
  const incoming = likes.data ?? [];

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.header}>
        <View style={{ gap: 4 }}>
          <Txt size={23} weight="700">
            谁喜欢我
          </Txt>
          <Txt size={12} color={colors.ink3}>
            今天有 3 个人喜欢了你
          </Txt>
        </View>
        <View style={styles.filterBtn}>
          <SlidersHorizontal size={18} color={colors.ink} />
        </View>
      </View>

      <View style={styles.segments}>
        {segments.map((s) => {
          const active = tab === s.key;
          return (
            <Pressable
              key={s.key}
              onPress={() => setTab(s.key)}
              style={[
                styles.segment,
                { backgroundColor: active ? colors.ink : colors.surface },
              ]}
            >
              <Txt size={12} weight={active ? '600' : '400'} color={active ? '#FFFFFF' : colors.ink2}>
                {s.label}
              </Txt>
              <Txt size={11} weight="500" color={active ? 'rgba(255,255,255,0.6)' : colors.ink3}>
                {s.badge}
              </Txt>
            </Pressable>
          );
        })}
      </View>

      {likes.loading ? (
        <Loading />
      ) : likes.error ? (
        <Failure message={likes.error} onRetry={likes.reload} />
      ) : (
      <ScrollView contentContainerStyle={styles.grid} showsVerticalScrollIndicator={false}>
        {incoming
          .filter((l) => !l.locked && l.user)
          .map(({ id, user, at }) => (
          <Pressable
            key={id}
            style={styles.tile}
            onPress={() => navigation.navigate('Profile', { id: user!.id })}
          >
            <Image
              source={user!.photo}
              style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }}
              resizeMode="cover"
            />
            <LinearGradient colors={['transparent', 'rgba(0,0,0,0.66)']} style={styles.tileScrim} />
            <View style={styles.likeBadge}>
              <Heart size={13} color="#FFFFFF" fill="#FFFFFF" />
            </View>
            <View style={styles.tileMeta}>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
                <Txt size={15} weight="600" color="#FFFFFF">
                  {user!.name}
                </Txt>
                <Txt size={12} color="rgba(255,255,255,0.7)">
                  {user!.age}
                </Txt>
              </View>
              <Txt size={10} color="rgba(255,255,255,0.6)">
                {at} · {user!.city}
              </Txt>
            </View>
          </Pressable>
        ))}

        {incoming
          .filter((l) => l.locked)
          .map((item) => (
          <Pressable key={item.id} style={styles.tile} onPress={() => navigation.navigate('Settings')}>
            <LinearGradient
              colors={item.kind === 'super' ? ['#C3B5FD', '#6C4CF1'] : ['#C7B6E0', '#7E6AAE']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.lockedOverlay}>
              <View style={styles.lockCircle}>
                <Lock size={16} color="#FFFFFF" />
              </View>
              <Txt size={11} weight="500" color="rgba(255,255,255,0.8)">
                会员解锁
              </Txt>
            </View>
          </Pressable>
        ))}
      </ScrollView>
      )}

      {notice ? (
        <View style={{ paddingHorizontal: 24, paddingBottom: 8 }}>
          <Txt size={12} color={colors.ink2}>
            {notice}
          </Txt>
        </View>
      ) : null}

      <Pressable style={styles.banner} onPress={() => buy.run()} accessibilityRole="button">
        <LinearGradient colors={gradients.member} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.bannerGradient}>
          <View style={styles.crown}>
            <Crown size={18} color={colors.gold} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Txt size={13} weight="600" color="#FFFFFF">
              同频会员
            </Txt>
            <Txt size={11} color="rgba(255,255,255,0.6)">
              解锁另外 10 位喜欢你的人
            </Txt>
          </View>
          <View style={styles.bannerCta}>
            <Txt size={12} weight="600" color="#3B2A0A">
              {buy.pending ? '处理中' : '开通'}
            </Txt>
          </View>
        </LinearGradient>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.page },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 14,
  },
  filterBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segments: { flexDirection: 'row', gap: 8, paddingHorizontal: 24, paddingBottom: 16 },
  segment: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingHorizontal: 24 },
  tile: {
    width: '47.8%',
    height: 236,
    borderRadius: radius.card,
    overflow: 'hidden',
    ...shadow.card,
  },
  tileScrim: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 120 },
  likeBadge: {
    position: 'absolute',
    top: 13,
    left: 13,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileMeta: { position: 'absolute', left: 14, bottom: 14, gap: 3 },
  lockedOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(20,20,27,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  lockCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  banner: { paddingHorizontal: 24, paddingVertical: 12 },
  bannerGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 20,
  },
  crown: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerCta: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 14, backgroundColor: colors.gold },
});
