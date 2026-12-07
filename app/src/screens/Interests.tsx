import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft } from 'lucide-react-native';
import { colors } from '../theme';
import { Chip, GradientButton, Txt } from '../components/ui';
import { defaultInterests, interests } from '../data';
import { api } from '../api';
import type { RootProps } from '../navigation';

const MIN = 3;
const MAX = 8;

export default function Interests({ navigation }: RootProps<'Interests'>) {
  const [picked, setPicked] = useState<string[]>(defaultInterests);

  const toggle = (tag: string) =>
    setPicked((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : prev.length >= MAX ? prev : [...prev, tag],
    );

  const ready = picked.length >= MIN;

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={12} accessibilityLabel="返回">
          <ChevronLeft size={26} color={colors.ink} />
        </Pressable>
        <Txt size={12} weight="500" color={colors.ink3}>
          2 / 3
        </Txt>
      </View>

      <View style={styles.progress}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={[styles.segment, { backgroundColor: i < 2 ? colors.primary : colors.line }]} />
        ))}
      </View>

      <View style={styles.titleBlock}>
        <Txt size={27} weight="700" style={styles.title}>
          你在寻找
        </Txt>
        <Txt size={27} weight="700" style={styles.title}>
          什么样的同频？
        </Txt>
        <Txt size={13} color={colors.ink2} style={styles.subtitle}>
          选择 {MIN}–{MAX} 个兴趣，我们会优先推荐同好。人数越多，共鸣越少，别贪心。
        </Txt>
      </View>

      <ScrollView contentContainerStyle={styles.chips} showsVerticalScrollIndicator={false}>
        {interests.map((tag) => (
          <Pressable key={tag} onPress={() => toggle(tag)}>
            <Chip label={tag} active={picked.includes(tag)} showCheck />
          </Pressable>
        ))}
      </ScrollView>

      <View style={styles.footer}>
        <View style={styles.countRow}>
          <Txt size={12} weight="500" color={colors.ink3}>
            已选 {picked.length} / {MAX}
          </Txt>
          <Txt size={12} weight="500" color={colors.ink3}>
            {ready ? '可以继续' : `至少再选 ${MIN - picked.length} 个`}
          </Txt>
        </View>
        <GradientButton
          label="继续"
          onPress={async () => {
            await api.updateMe({ tags: picked });
            navigation.navigate('Main');
          }}
          style={{ opacity: ready ? 1 : 0.5 }}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.page },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 22,
    paddingTop: 6,
  },
  progress: { flexDirection: 'row', gap: 6, paddingHorizontal: 26, paddingTop: 14 },
  segment: { flex: 1, height: 4, borderRadius: 2 },
  titleBlock: { paddingHorizontal: 26, paddingTop: 30, gap: 12 },
  title: { lineHeight: 38 },
  subtitle: { lineHeight: 20 },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    paddingHorizontal: 26,
    paddingTop: 24,
    paddingBottom: 16,
  },
  footer: { paddingHorizontal: 26, paddingBottom: 12, gap: 14 },
  countRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
