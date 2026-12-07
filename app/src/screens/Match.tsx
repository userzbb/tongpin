import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Heart, X } from 'lucide-react-native';
import { colors, gradients, shadow } from '../theme';
import { Avatar, Glow, GradientButton, Txt } from '../components/ui';
import { api, useResource } from '../api';
import { Failure, Loading } from '../components/states';
import type { RootProps } from '../navigation';

export default function Match({ navigation, route }: RootProps<'Match'>) {
  const { name, matchId, userId } = route.params;
  const people = useResource(() => Promise.all([api.getMe(), api.getUser(userId)]), [userId]);

  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <Glow size={460} color={colors.primary} opacity={0.5} style={{ top: -190, left: -160 }} />
        <Glow size={420} color={colors.accent} opacity={0.45} style={{ bottom: -200, right: -150 }} />

        <Pressable style={styles.close} onPress={() => navigation.goBack()} accessibilityLabel="关闭">
          <X size={19} color="#FFFFFF" />
        </Pressable>

        <View style={styles.body}>
          <Txt size={11} weight="600" color="rgba(255,255,255,0.48)" style={{ letterSpacing: 5 }}>
            IT&apos;S A MATCH
          </Txt>

          <View style={styles.faces}>
            <Avatar size={112} photo={people.data?.[1].photo} ringWidth={3} ringColor="rgba(255,255,255,0.2)" />
            <Avatar
              size={112}
              photo={people.data?.[0].photo}
              ringWidth={3}
              ringColor="rgba(255,255,255,0.2)"
              style={{ marginLeft: -18 }}
            />
            <View style={styles.heartWrap} pointerEvents="none">
              <View style={styles.heartBadge}>
                <Heart size={22} color={colors.primary} fill={colors.primary} />
              </View>
            </View>
          </View>

          <Txt size={29} weight="700" color="#FFFFFF" style={{ letterSpacing: 2, marginTop: 30 }}>
            你们同频了
          </Txt>
          <Txt size={13} color="rgba(255,255,255,0.7)" style={{ marginTop: 12 }}>
            你和 {name} 互相喜欢，现在可以聊天了
          </Txt>

          <View style={styles.actions}>
            <GradientButton
              label="发消息"
              onPress={() => navigation.replace('Chat', { name, matchId })}
            />
            <Pressable style={styles.secondary} onPress={() => navigation.goBack()}>
              <Txt size={15} weight="500" color="#FFFFFF">
                继续看看
              </Txt>
            </Pressable>
          </View>

          <Txt size={11} color="rgba(255,255,255,0.35)" style={{ marginTop: 18 }}>
            7 天内未互动，匹配将自动解除
          </Txt>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#111119' },
  safe: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  close: {
    position: 'absolute',
    top: 56,
    right: 24,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { alignItems: 'center', paddingHorizontal: 24, width: '100%' },
  faces: { flexDirection: 'row', marginTop: 26 },
  heartWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heartBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.card,
  },
  actions: { width: '100%', marginTop: 44, gap: 12 },
  secondary: {
    height: 54,
    borderRadius: 27,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
