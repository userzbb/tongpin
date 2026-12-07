import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  PanResponder,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import {
  BadgeCheck,
  Bell,
  Heart,
  MapPin,
  SlidersHorizontal,
  Sparkles,
  Star,
  X,
} from 'lucide-react-native';
import { colors, gradients, shadow } from '../theme';
import { Txt } from '../components/ui';
import { Empty, Failure, Loading } from '../components/states';
import { api, useResource, type User } from '../api';
import type { TabProps } from '../navigation';

const SWIPE_THRESHOLD = 110;

export default function Discover({ navigation }: TabProps<'Discover'>) {
  const { width, height } = useWindowDimensions();
  const cardW = width - 38;
  const cardH = Math.min(524, Math.round(height * 0.58));

  const feed = useResource(() => api.getFeed(), []);
  const prefs = useResource(() => api.getPrefs(), []);
  const [cards, setCards] = useState<User[]>([]);
  const [sameCity, setSameCity] = useState<boolean | null>(null);
  const scope = sameCity ?? prefs.data?.sameCityOnly ?? false;

  useEffect(() => {
    if (feed.data) setCards(feed.data.items);
  }, [feed.data]);

  const person = cards[0];

  const pan = useRef(new Animated.ValueXY()).current;
  const rotate = pan.x.interpolate({ inputRange: [-200, 0, 200], outputRange: ['-9deg', '0deg', '9deg'] });
  const likedOpacity = pan.x.interpolate({ inputRange: [0, 90], outputRange: [0, 1], extrapolate: 'clamp' });

  const swipe = (dir: 'like' | 'pass' | 'super') => {
    if (!person) return;
    const target = cards[0];
    const run = async () => {
      if (dir === 'like' || dir === 'super') {
        const result = await api.like(target.id, dir === 'super' ? 'super' : 'like');
        if (result.matched && result.matchId) {
          navigation.navigate('Match', { name: target.name, matchId: result.matchId, userId: target.id });
        }
      } else {
        await api.pass(target.id);
      }
    };

    Animated.timing(pan, {
      toValue: { x: dir === 'pass' ? -width * 1.2 : width * 1.2, y: 40 },
      duration: 220,
      useNativeDriver: true,
    }).start(() => {
      pan.setValue({ x: 0, y: 0 });
      setCards((prev) => prev.slice(1));
      void run();
    });
  };

  const responder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 8 || Math.abs(g.dy) > 8,
        onPanResponderMove: Animated.event([null, { dx: pan.x, dy: pan.y }], { useNativeDriver: false }),
        onPanResponderRelease: (_, g) => {
          if (Math.abs(g.dx) > SWIPE_THRESHOLD) swipe(g.dx > 0 ? 'like' : 'pass');
          else if (g.dy < -SWIPE_THRESHOLD) swipe('super');
          else Animated.spring(pan, { toValue: { x: 0, y: 0 }, useNativeDriver: true, friction: 6 }).start();
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [width, cards.length],
  );

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.topBar}>
        <View style={styles.brand}>
          <Heart size={21} color={colors.primary} fill={colors.primary} />
          <Txt size={18} weight="700" style={{ letterSpacing: 2 }}>
            同频
          </Txt>
          <Pressable
            onPress={async () => {
              const next = !scope;
              setSameCity(next);
              await api.savePrefs({ sameCityOnly: next });
              feed.reload();
            }}
            accessibilityRole="button"
            accessibilityLabel={scope ? '切换到全国' : '切换到同城'}
            style={[styles.scope, { backgroundColor: scope ? colors.primarySoft : colors.surface }]}
          >
            <MapPin size={11} color={scope ? colors.primaryDeep : colors.ink3} />
            <Txt size={11} weight="600" color={scope ? colors.primaryDeep : colors.ink3}>
              {scope ? '同城' : '全国'}
            </Txt>
          </Pressable>
        </View>
        <View style={styles.topActions}>
          <Pressable
            onPress={() => navigation.navigate('Settings')}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="筛选"
          >
            <SlidersHorizontal size={22} color={colors.ink} />
          </Pressable>
          <Pressable onPress={() => navigation.navigate('Notifications')} hitSlop={10} accessibilityRole="button" accessibilityLabel="通知">
            <Bell size={22} color={colors.ink} />
            <View style={styles.bellDot} />
          </Pressable>
        </View>
      </View>

      <View style={styles.deck}>
        {feed.loading && cards.length === 0 ? (
          <Loading label="正在为你找同频的人" />
        ) : feed.error && cards.length === 0 ? (
          <Failure message={feed.error} onRetry={feed.reload} />
        ) : !person ? (
          <Empty text="今天的推荐看完了，明天再来" />
        ) : (
          <View style={{ width: cardW, height: cardH, alignItems: 'center', justifyContent: 'center' }}>
            {cards.length > 1 ? (
              <View style={[styles.backCard, { width: cardW - 16, height: cardH - 8, top: 26 }]} />
            ) : null}
            {cards.length > 1 ? (
              <View
                style={[styles.backCard, { width: cardW - 8, height: cardH - 6, top: 13, backgroundColor: '#E4E4ED' }]}
              />
            ) : null}

            <Animated.View
              {...responder.panHandlers}
              style={[
                styles.card,
                {
                  width: cardW,
                  height: cardH,
                  transform: [...pan.getTranslateTransform(), { rotate }],
                },
              ]}
            >
              <LinearGradient
                colors={gradients.portrait}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <View style={[styles.photoMask, { height: cardH }]}>
                <Animated.Image source={person.photo} style={styles.photo} resizeMode="cover" />
              </View>

              <LinearGradient colors={gradients.scrim} style={styles.scrim} />

              <View style={styles.matchPill}>
                <Sparkles size={13} color="#FFFFFF" />
                <Txt size={11} weight="600" color="#FFFFFF">
                  同频 {person.matchPct}%
                </Txt>
              </View>

              <Animated.View style={[styles.likeStamp, { opacity: likedOpacity }]}>
                <Txt size={18} weight="700" color="#FFFFFF">
                  LIKE
                </Txt>
              </Animated.View>

              <View style={styles.info}>
                <View style={styles.nameRow}>
                  <Txt size={26} weight="700" color="#FFFFFF" style={{ letterSpacing: 1 }}>
                    {person.name}
                  </Txt>
                  <Txt size={19} color="rgba(255,255,255,0.85)">
                    {person.age}
                  </Txt>
                  {person.verified ? <BadgeCheck size={17} color="#FFFFFF" /> : null}
                </View>
                <View style={styles.metaRow}>
                  <MapPin size={12} color="rgba(255,255,255,0.75)" />
                  <Txt size={12} color="rgba(255,255,255,0.75)">
                    {person.city}
                    {person.distanceKm != null ? ` · ${person.distanceKm}km` : ' · 距离隐藏'}
                  </Txt>
                  <View style={styles.dot} />
                  <Txt size={12} color="rgba(255,255,255,0.75)">
                    {person.online ? '刚刚活跃' : '今天来过'}
                  </Txt>
                </View>
                <View style={styles.tags}>
                  {person.tags.map((tag) => (
                    <View key={tag} style={styles.tag}>
                      <Txt size={11} weight="500" color="#FFFFFF">
                        {tag}
                      </Txt>
                    </View>
                  ))}
                </View>
              </View>
            </Animated.View>
          </View>
        )}
      </View>

      <Txt size={11} color={colors.ink3} style={styles.hint}>
        左滑跳过 · 右滑喜欢 · 上滑超级喜欢
      </Txt>

      <View style={styles.actions}>
        <Pressable
          style={styles.skip}
          onPress={() => swipe('pass')}
          accessibilityRole="button"
          accessibilityLabel="跳过"
        >
          <X size={26} color={colors.ink2} />
        </Pressable>
        <Pressable
          style={styles.superLike}
          onPress={() => swipe('super')}
          accessibilityRole="button"
          accessibilityLabel="超级喜欢"
        >
          <Star size={24} color={colors.accent} />
        </Pressable>
        <Pressable onPress={() => swipe('like')} accessibilityRole="button" accessibilityLabel="喜欢">
          <LinearGradient colors={gradients.brand} style={styles.like}>
            <Heart size={32} color="#FFFFFF" fill="#FFFFFF" />
          </LinearGradient>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.page },
  topBar: {
    height: 52,
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  scope: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 8, paddingVertical: 5, borderRadius: 11, marginLeft: 2 },
  topActions: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  bellDot: {
    position: 'absolute',
    top: -1,
    right: -2,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
    borderWidth: 1.5,
    borderColor: colors.page,
  },
  deck: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  backCard: { position: 'absolute', borderRadius: 30, backgroundColor: '#EDEDF3' },
  card: {
    borderRadius: 32,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    backgroundColor: '#F3E2DC',
    ...shadow.card,
  },
  photoMask: { position: 'absolute', top: 0, left: 0, right: 0, overflow: 'hidden' },
  photo: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' },
  scrim: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 280 },
  matchPill: {
    position: 'absolute',
    top: 16,
    left: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  likeStamp: {
    position: 'absolute',
    top: 40,
    right: 24,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    transform: [{ rotate: '-12deg' }],
  },
  info: { padding: 20, gap: 8 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.success, marginLeft: 4 },
  tags: { flexDirection: 'row', gap: 7, marginTop: 2 },
  tag: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.18)' },
  hint: { textAlign: 'center', marginBottom: 10 },
  actions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 24, paddingBottom: 8 },
  skip: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.page,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.card,
  },
  superLike: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  like: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.primary,
  },
});
