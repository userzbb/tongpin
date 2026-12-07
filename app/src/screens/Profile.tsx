import React, { useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { BadgeCheck, ChevronLeft, Ellipsis, HeartHandshake, MapPin, MessageCircle, Play } from 'lucide-react-native';
import { colors, gradients, radius } from '../theme';
import { GradientButton, Txt } from '../components/ui';
import { api, useAction, useResource } from '../api';
import { Failure, Loading } from '../components/states';
import type { RootProps } from '../navigation';

const waveBars = [8, 14, 20, 12, 18, 24, 16, 10, 14, 20, 12, 8, 16, 22, 10];

export default function Profile({ navigation, route }: RootProps<'Profile'>) {
  const { id } = route.params;
  const personRes = useResource(() => api.getUser(id), [id]);
  const person = personRes.data;
  const [sheet, setSheet] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const report = useAction(async (reason: string) => {
    await api.report(id, reason);
    setSheet(false);
    setNotice('已提交举报，我们会在 24 小时内处理');
  });

  const block = useAction(async () => {
    await api.block(id);
    setSheet(false);
    navigation.goBack();
  });

  if (personRes.loading) {
    return (
      <View style={styles.root}>
        <Loading />
      </View>
    );
  }
  if (!person) {
    return (
      <View style={styles.root}>
        <Failure message={personRes.error ?? '加载失败'} onRetry={personRes.reload} />
      </View>
    );
  }

  const allTags = person.tags;

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={{ paddingBottom: 8 }} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <LinearGradient colors={gradients.portrait} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
          <Image
            source={person.photo}
            style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }}
            resizeMode="cover"
          />
          <LinearGradient colors={['transparent', 'rgba(0,0,0,0.66)']} style={styles.scrim} />

          <View style={styles.dots}>
            <View style={[styles.dot, styles.dotActive]} />
            <View style={styles.dot} />
            <View style={styles.dot} />
            <View style={styles.dot} />
          </View>

          <SafeAreaView edges={['top']} style={styles.heroTop}>
            <Pressable style={styles.circleBtn} onPress={() => navigation.goBack()} accessibilityLabel="返回">
              <ChevronLeft size={20} color="#FFFFFF" />
            </Pressable>
            <Pressable style={styles.circleBtn} accessibilityRole="button" accessibilityLabel="更多" onPress={() => setSheet(true)}>
              <Ellipsis size={20} color="#FFFFFF" />
            </Pressable>
          </SafeAreaView>

          <View style={styles.heroInfo}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Txt size={27} weight="700" color="#FFFFFF" style={{ letterSpacing: 1 }}>
                {person.name}
              </Txt>
              <Txt size={19} color="rgba(255,255,255,0.8)">
                {person.age}
              </Txt>
              <BadgeCheck size={18} color="#FFFFFF" />
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <MapPin size={12} color="rgba(255,255,255,0.7)" />
                <Txt size={12} color="rgba(255,255,255,0.7)">
                  北京 · {person.city}
                </Txt>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <View style={styles.onlineDot} />
                <Txt size={12} color="rgba(255,255,255,0.7)">
                  刚刚活跃
                </Txt>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.sheet}>
          <View style={styles.stats}>
            {[
              [`${person.matchPct}%`, '同频度'],
              [person.distanceKm != null ? `${person.distanceKm}km` : '隐藏', '距离'],
              [person.mbti || '—', '性格'],
            ].map(([value, label]) => (
              <View key={label} style={styles.stat}>
                <Txt size={14} weight="700">
                  {value}
                </Txt>
                <Txt size={10} color={colors.ink3}>
                  {label}
                </Txt>
              </View>
            ))}
          </View>

          <View style={{ gap: 7 }}>
            <Txt size={12} weight="600" color={colors.ink3} style={{ letterSpacing: 1 }}>
              关于我
            </Txt>
            <Txt size={13} style={{ lineHeight: 21 }}>
              {person.bio}
            </Txt>
          </View>

          <View style={{ gap: 9 }}>
            <Txt size={12} weight="600" color={colors.ink3} style={{ letterSpacing: 1 }}>
              兴趣
            </Txt>
            <View style={styles.tags}>
              {allTags.map((tag) => (
                <View key={tag} style={styles.tag}>
                  <Txt size={12} color={colors.ink2}>
                    {tag}
                  </Txt>
                </View>
              ))}
            </View>
          </View>

          {person.photos?.length ? (
            <View style={{ gap: 9 }}>
              <Txt size={12} weight="600" color={colors.ink3} style={{ letterSpacing: 1 }}>
                照片
              </Txt>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                {person.photos.slice(0, 3).map((uri) => (
                  <Image key={uri} source={{ uri }} style={styles.galleryPhoto} resizeMode="cover" />
                ))}
              </View>
            </View>
          ) : null}

          <View style={{ gap: 9 }}>
            <Txt size={12} weight="600" color={colors.ink3} style={{ letterSpacing: 1 }}>
              语音介绍
            </Txt>
            <View style={styles.voice}>
              <View style={styles.playBtn}>
                <Play size={15} color="#FFFFFF" />
              </View>
              <View style={styles.waveform}>
                {waveBars.map((h, i) => (
                  <View key={i} style={[styles.waveBar, { height: h }]} />
                ))}
              </View>
              <Txt size={11} color={colors.ink3}>
                0:12
              </Txt>
            </View>
          </View>
        </View>
      </ScrollView>

      {notice ? (
        <View style={styles.notice}>
          <Txt size={12} color={colors.ink}>
            {notice}
          </Txt>
        </View>
      ) : null}

      <Modal transparent visible={sheet} animationType="fade" onRequestClose={() => setSheet(false)}>
        <Pressable style={styles.sheetBackdrop} onPress={() => setSheet(false)}>
          <View style={styles.actionsSheet}>
            <Txt size={12} color={colors.ink3} style={{ paddingHorizontal: 16, paddingBottom: 8 }}>
              对 {person.name} 的操作
            </Txt>
            <Pressable style={styles.sheetItem} accessibilityRole="button" onPress={() => report.run('fake_profile')}>
              <Txt size={14}>举报：资料造假</Txt>
            </Pressable>
            <Pressable style={styles.sheetItem} accessibilityRole="button" onPress={() => report.run('harassment')}>
              <Txt size={14}>举报：骚扰</Txt>
            </Pressable>
            <Pressable style={styles.sheetItem} accessibilityRole="button" onPress={() => block.run()}>
              <Txt size={14} color={colors.danger}>
                拉黑并解除匹配
              </Txt>
            </Pressable>
            <Pressable style={[styles.sheetItem, { borderBottomWidth: 0 }]} accessibilityRole="button" onPress={() => setSheet(false)}>
              <Txt size={14} color={colors.ink3}>
                取消
              </Txt>
            </Pressable>
          </View>
        </Pressable>
      </Modal>

      <SafeAreaView edges={['bottom']} style={styles.actionBar}>
        <View style={styles.actionDivider} />
        <View style={styles.actionRow}>
          <Pressable style={styles.handshake} accessibilityLabel="心动">
            <HeartHandshake size={22} color={colors.ink2} />
          </Pressable>
          <GradientButton
            label="发消息"
            style={{ flex: 1 }}
            icon={<MessageCircle size={17} color="#FFFFFF" />}
            onPress={async () => {
              const { matchId } = await api.ensureMatch(person.id);
              navigation.navigate('Chat', { name: person.name, matchId });
            }}
          />
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.page },
  hero: { height: 410 },
  glow: {
    position: 'absolute',
    top: -90,
    left: -70,
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  head: {
    position: 'absolute',
    top: 104,
    left: '32%',
    width: 134,
    height: 140,
    borderRadius: 67,
    backgroundColor: 'rgba(58,39,48,0.24)',
  },
  shoulders: {
    position: 'absolute',
    bottom: 0,
    left: 62,
    width: 266,
    height: 230,
    borderTopLeftRadius: 133,
    borderTopRightRadius: 133,
    backgroundColor: 'rgba(58,39,48,0.2)',
  },
  scrim: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 234 },
  dots: { position: 'absolute', top: 56, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 5 },
  dot: { width: 6, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.5)' },
  dotActive: { width: 22, backgroundColor: '#FFFFFF' },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 20,
  },
  circleBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroInfo: { position: 'absolute', left: 22, bottom: 20, gap: 8 },
  onlineDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.success },
  sheet: { paddingHorizontal: 24, paddingTop: 20, gap: 16 },
  stats: { flexDirection: 'row', gap: 10 },
  stat: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: colors.surface,
  },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tag: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: radius.chip, backgroundColor: colors.surface },
  galleryPhoto: { width: 98, height: 112, borderRadius: 14, backgroundColor: colors.surface },
  voice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 16,
    backgroundColor: colors.surface,
  },
  playBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  waveform: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 3 },
  waveBar: { width: 3, borderRadius: 1.5, backgroundColor: '#CFCFDA' },
  notice: {
    position: 'absolute',
    left: 24,
    right: 24,
    bottom: 150,
    padding: 12,
    borderRadius: 14,
    backgroundColor: colors.surface,
    alignItems: 'center',
  },
  sheetBackdrop: { flex: 1, backgroundColor: 'rgba(17,17,25,0.55)', justifyContent: 'flex-end' },
  actionsSheet: {
    backgroundColor: colors.page,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingTop: 16,
    paddingBottom: 28,
  },
  sheetItem: { paddingHorizontal: 16, paddingVertical: 15, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  actionBar: { backgroundColor: colors.page },
  actionDivider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.line },
  actionRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 24, paddingTop: 12 },
  handshake: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
