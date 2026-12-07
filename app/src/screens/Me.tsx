import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import {
  BadgeCheck,
  BellRing,
  ChevronRight,
  Crown,
  Lock,
  Settings as SettingsIcon,
  ShieldCheck,
} from 'lucide-react-native';
import { colors, gradients, shadow } from '../theme';
import { Avatar, Txt } from '../components/ui';
import { api, useRefreshOnFocus, useResource } from '../api';
import { Failure, Loading } from '../components/states';
import type { TabProps } from '../navigation';

const items = [
  { key: 'verify', Icon: ShieldCheck, label: '实名认证', badge: '已完成', tint: colors.successSoft },
  { key: 'privacy', Icon: Lock, label: '隐私与安全' },
  { key: 'notify', Icon: BellRing, label: '通知设置' },
];

export default function Me({ navigation }: TabProps<'Me'>) {
  const meRes = useResource(() => api.getMe(), []);
  const me = meRes.data;
  useRefreshOnFocus(meRes.reload);

  if (meRes.loading) {
    return (
      <SafeAreaView style={styles.root} edges={['top']}>
        <Loading />
      </SafeAreaView>
    );
  }
  if (!me) {
    return (
      <SafeAreaView style={styles.root} edges={['top']}>
        <Failure message={meRes.error ?? '加载失败'} onRetry={meRes.reload} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 12 }}>
        <LinearGradient
          colors={gradients.hero}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.cover}
        >
          <Txt size={21} weight="700" color="#FFFFFF" style={{ letterSpacing: 1 }}>
            我的
          </Txt>
          <Pressable style={styles.gear} onPress={() => navigation.navigate('Settings')} accessibilityLabel="设置">
            <SettingsIcon size={18} color="#FFFFFF" />
          </Pressable>
        </LinearGradient>

        <View style={styles.identity}>
          <Avatar size={92} photo={me.photo} ringWidth={4} style={styles.avatar} />
          <View style={styles.identityRow}>
            <View style={{ gap: 5 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
                <Txt size={20} weight="700">
                  {me.name}
                </Txt>
                <Txt size={13} color={colors.ink3}>
                  {me.age}
                </Txt>
                <BadgeCheck size={16} color={colors.primary} />
              </View>
              <Txt size={12} color={colors.ink3}>
                {me.city} · {me.job} · {me.mbti}
              </Txt>
            </View>
            <Pressable
              style={styles.editBtn}
              onPress={() => navigation.navigate('EditProfile')}
              accessibilityRole="button"
            >
              <Txt size={12} weight="500" color={colors.ink2}>
                编辑资料
              </Txt>
            </Pressable>
          </View>
        </View>

        <View style={styles.stats}>
          {[
            [String(me.likesReceived), '喜欢我'],
            [String(me.matches), '匹配'],
            [String(me.visitors), '访客'],
          ].map(([value, label], i) => (
            <React.Fragment key={label}>
              {i > 0 ? <View style={styles.statDivider} /> : null}
              <View style={styles.statItem}>
                <Txt size={17} weight="700">
                  {value}
                </Txt>
                <Txt size={11} color={colors.ink3}>
                  {label}
                </Txt>
              </View>
            </React.Fragment>
          ))}
        </View>

        <Pressable onPress={() => navigation.navigate('Settings')} style={{ paddingHorizontal: 24, marginTop: 14 }}>
          <LinearGradient
            colors={gradients.member}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.member}
          >
            <View style={styles.crown}>
              <Crown size={17} color={colors.gold} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Txt size={13} weight="600" color="#FFFFFF">
                {me.memberUntil ? `同频会员 · ${me.memberUntil} 到期` : '开通同频会员'}
              </Txt>
              <Txt size={11} color="rgba(255,255,255,0.6)">
                无限喜欢 · 查看访客 · 优先推荐
              </Txt>
            </View>
            <View style={styles.renew}>
              <Txt size={11} weight="600" color="#3B2A0A">
                续费
              </Txt>
            </View>
          </LinearGradient>
        </Pressable>

        <View style={{ paddingTop: 10 }}>
          {items.map(({ key, Icon, label, badge, tint }) => (
            <Pressable
              key={key}
              style={styles.item}
              onPress={() => navigation.navigate('Settings')}
              android_ripple={{ color: '#F1F1F5' }}
            >
              <View style={[styles.itemIcon, tint ? { backgroundColor: tint } : null]}>
                <Icon size={16} color={colors.ink2} />
              </View>
              <Txt size={14} style={{ flex: 1 }}>
                {label}
              </Txt>
              {badge ? (
                <View style={styles.badge}>
                  <Txt size={10} weight="600" color="#0B7D50">
                    {badge}
                  </Txt>
                </View>
              ) : null}
              <ChevronRight size={16} color="#C4C4CF" />
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.page },
  cover: {
    height: 172,
    paddingHorizontal: 24,
    paddingTop: 12,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  gear: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 30,
  },
  identity: { paddingHorizontal: 24 },
  avatar: { marginTop: -46, ...shadow.card },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  editBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 16, backgroundColor: colors.surface },
  stats: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 24,
    marginTop: 18,
    paddingVertical: 14,
    borderRadius: 18,
    backgroundColor: colors.surface,
  },
  statItem: { flex: 1, alignItems: 'center', gap: 2 },
  statDivider: { width: 1, height: 26, backgroundColor: colors.line },
  member: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderRadius: 18,
  },
  crown: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  renew: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 13, backgroundColor: colors.gold },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 24,
    paddingVertical: 13,
  },
  itemIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 9, backgroundColor: colors.successSoft },
});
