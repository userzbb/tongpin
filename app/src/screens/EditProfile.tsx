import React, { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft, ImagePlus, X } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { colors, radius } from '../theme';
import { Chip, Txt } from '../components/ui';
import { Failure, Loading } from '../components/states';
import { api, useAction, useResource } from '../api';
import { uploadPhoto } from '../api/upload';
import { interests } from '../data';
import type { RootProps } from '../navigation';

export default function EditProfile({ navigation }: RootProps<'EditProfile'>) {
  const meRes = useResource(() => api.getMe(), []);
  const [name, setName] = useState<string | null>(null);
  const [bio, setBio] = useState<string | null>(null);
  const [tags, setTags] = useState<string[] | null>(null);
  const photos = useResource(() => api.getPhotos(), []);
  const [uploading, setUploading] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const pickPhoto = async () => {
    setPhotoError(null);
    const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
    if (picked.canceled) return;
    setUploading(true);
    try {
      await uploadPhoto(picked.assets[0].uri, picked.assets[0].mimeType ?? 'image/jpeg');
      photos.reload();
    } catch (e) {
      setPhotoError(e instanceof Error ? e.message : '上传失败');
    } finally {
      setUploading(false);
    }
  };

  const removePhoto = async (id: string) => {
    await api.deletePhoto(id);
    photos.reload();
  };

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

        <View style={{ gap: 9 }}>
          <Txt size={12} weight="600" color={colors.ink3}>
            照片（第一张作为头像）
          </Txt>
          <View style={styles.photoGrid}>
            {(photos.data ?? []).map((photo) => (
              <View key={photo.id} style={styles.photoTile}>
                <Image source={{ uri: photo.url }} style={styles.photo} resizeMode="cover" />
                <Pressable style={styles.removePhoto} onPress={() => removePhoto(photo.id)} accessibilityRole="button" accessibilityLabel="删除照片">
                  <X size={12} color="#FFFFFF" />
                </Pressable>
                {photo.state !== 'approved' ? (
                  <View style={styles.photoState}>
                    <Txt size={9} color="#FFFFFF">审核中</Txt>
                  </View>
                ) : null}
              </View>
            ))}
            <Pressable style={styles.addPhoto} onPress={pickPhoto} accessibilityRole="button" accessibilityLabel="添加照片">
              <ImagePlus size={20} color={colors.ink3} />
              <Txt size={10} color={colors.ink3}>{uploading ? '上传中' : '添加'}</Txt>
            </Pressable>
          </View>
          {photoError ? (
            <Txt size={11} color={colors.danger}>
              {photoError}
            </Txt>
          ) : null}
        </View>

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
  photoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  photoTile: { width: 96, height: 120, borderRadius: 12, overflow: 'hidden', backgroundColor: colors.surface },
  photo: { width: '100%', height: '100%' },
  removePhoto: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoState: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingVertical: 3,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
  },
  addPhoto: {
    width: 96,
    height: 120,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
});
