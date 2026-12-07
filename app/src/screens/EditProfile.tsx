import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft } from 'lucide-react-native';
import { colors, radius } from '../theme';
import { Chip, Txt } from '../components/ui';
import { Failure, Loading } from '../components/states';
import { api, useAction, useResource } from '../api';
import { interests } from '../data';
import type { RootProps } from '../navigation';

export default function EditProfile({ navigation }: RootProps<'EditProfile'>) {
  const meRes = useResource(() => api.getMe(), []);
  const [name, setName] = useState<string | null>(null);
  const [bio, setBio] = useState<string | null>(null);
  const [tags, setTags] = useState<string[] | null>(null);

  const me = meRes.data;
  const draftName = name ?? me?.name ?? '';
  const draftBio = bio ?? me?.bio ?? '';
  const draftTags = tags ?? me?.tags ?? [];

  const save = useAction(async () => {
    await api.updateMe({ name: draftName.trim(), bio: draftBio.trim(), tags: draftTags });
    navigation.goBack();
  });

  const toggle = (tag: string) =>
    setTags((prev) => {
      const current = prev ?? me?.tags ?? [];
      return current.includes(tag) ? current.filter((t) => t !== tag) : [...current, tag];
    });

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
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <View style={styles.nav}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={12} accessibilityLabel="返回">
          <ChevronLeft size={26} color={colors.ink} />
        </Pressable>
        <Txt size={15} weight="600">
          编辑资料
        </Txt>
        <Pressable onPress={() => save.run()} hitSlop={12} accessibilityRole="button">
          <Txt size={13} weight="500" color={colors.primaryDeep}>
            {save.pending ? '保存中' : '保存'}
          </Txt>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        {save.error ? (
          <Txt size={12} color={colors.danger}>
            {save.error}
          </Txt>
        ) : null}

        <View style={{ gap: 8 }}>
          <Txt size={12} weight="600" color={colors.ink3}>
            昵称
          </Txt>
          <TextInput
            value={draftName}
            onChangeText={setName}
            placeholder="怎么称呼你"
            placeholderTextColor={colors.ink3}
            maxLength={12}
            style={styles.input}
            accessibilityLabel="昵称"
          />
        </View>

        <View style={{ gap: 8 }}>
          <Txt size={12} weight="600" color={colors.ink3}>
            简介
          </Txt>
          <TextInput
            value={draftBio}
            onChangeText={setBio}
            placeholder="写点让人想接话的东西"
            placeholderTextColor={colors.ink3}
            multiline
            maxLength={120}
            style={[styles.input, styles.textarea]}
            accessibilityLabel="简介"
          />
          <Txt size={10} color={colors.ink3}>
            {draftBio.length} / 120
          </Txt>
        </View>

        <View style={{ gap: 9 }}>
          <Txt size={12} weight="600" color={colors.ink3}>
            兴趣（最多 8 个）
          </Txt>
          <View style={styles.tags}>
            {interests.map((tag) => (
              <Pressable key={tag} onPress={() => toggle(tag)}>
                <Chip
                  label={tag}
                  active={draftTags.includes(tag)}
                  showCheck
                />
              </Pressable>
            ))}
          </View>
        </View>
      </ScrollView>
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
  body: { padding: 24, gap: 20, paddingBottom: 40 },
  input: {
    minHeight: 48,
    borderRadius: radius.chip,
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: colors.ink,
  },
  textarea: { minHeight: 96, textAlignVertical: 'top' },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
});
