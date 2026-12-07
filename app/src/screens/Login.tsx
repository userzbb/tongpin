import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { FontAwesome } from '@expo/vector-icons';
import { Heart, Smartphone } from 'lucide-react-native';
import { colors, gradients, shadow } from '../theme';
import { Glow, GradientButton, Txt } from '../components/ui';
import { api, useAction } from '../api';
import type { RootProps } from '../navigation';

const bars = [10, 18, 26, 38, 30, 46, 58, 44, 36, 52, 40, 28, 20, 12];

export default function Login({ navigation }: RootProps<'Login'>) {
  const [agreed, setAgreed] = useState(false);
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);

  const requestCode = useAction(() => api.requestCode(phone));
  const verifyCode = useAction(async () => api.verifyCode(phone, code));

  const submit = async () => {
    if (!agreed) setAgreed(true);
    if (!sent) {
      const res = await requestCode.run();
      if (res?.sent) {
        setSent(true);
        if (res.devCode) setCode(res.devCode);
      }
      return;
    }
    if (await verifyCode.run()) navigation.navigate('Consent');
  };

  const error = requestCode.error ?? verifyCode.error;

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <LinearGradient colors={['#FFF1F4', '#FFFFFF']} style={styles.hero}>
        <Glow size={380} color="#FF7C96" opacity={0.34} style={{ top: -150, left: -120 }} />
        <Glow size={340} color="#8B6CFF" opacity={0.3} style={{ top: 190, right: -110 }} />

        <LinearGradient colors={gradients.hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.mark}>
          <Heart size={42} color="#FFFFFF" strokeWidth={2} />
        </LinearGradient>

        <Txt size={46} weight="700" color={colors.ink} style={styles.wordmark}>
          同频
        </Txt>
        <Txt size={14} color={colors.ink2} style={styles.tagline}>
          聊得来，才心动
        </Txt>

        <View style={styles.wave}>
          {bars.map((h, i) => (
            <View
              key={i}
              style={{
                width: 4,
                height: h,
                borderRadius: 2,
                backgroundColor: colors.primary,
                opacity: 0.35 + (h / 58) * 0.65,
              }}
            />
          ))}
        </View>
      </LinearGradient>

      <ScrollView contentContainerStyle={styles.panel} keyboardShouldPersistTaps="handled">
        <View style={styles.field}>
          <Txt size={15} weight="600">
            +86
          </Txt>
          <View style={styles.fieldDivider} />
          <TextInput
            value={phone}
            onChangeText={setPhone}
            placeholder="请输入手机号"
            placeholderTextColor={colors.ink3}
            keyboardType="number-pad"
            maxLength={11}
            style={styles.fieldInput}
            accessibilityLabel="手机号"
          />
          <Smartphone size={18} color={colors.ink3} />
        </View>

        {sent ? (
          <View style={styles.field}>
            <TextInput
              value={code}
              onChangeText={setCode}
              placeholder="验证码（测试码 123456）"
              placeholderTextColor={colors.ink3}
              keyboardType="number-pad"
              maxLength={6}
              style={styles.fieldInput}
              accessibilityLabel="验证码"
            />
          </View>
        ) : null}

        {error ? (
          <Txt size={11} color={colors.danger}>
            {error}
          </Txt>
        ) : null}

        <GradientButton
          label={sent ? '登录' : '获取验证码'}
          onPress={submit}
          style={{ opacity: agreed || !sent ? 1 : 0.55 }}
        />

        <Txt size={11} color={colors.ink3} style={{ textAlign: 'center' }}>
          {sent
            ? `验证码已发送${code ? `（开发码 ${code}）` : ''}，5 分钟内有效`
            : '获取验证码即表示你已阅读并同意下方协议'}
        </Txt>

        <View style={styles.orRow}>
          <View style={styles.orLine} />
          <Txt size={11} color={colors.ink3}>
            其他方式登录
          </Txt>
          <View style={styles.orLine} />
        </View>

        <View style={styles.socials}>
          {(['weixin', 'qq', 'apple'] as const).map((brand) => (
            <Pressable key={brand} style={styles.social} accessibilityLabel={brand}>
              <FontAwesome name={brand} size={24} color={colors.ink2} />
            </Pressable>
          ))}
        </View>

        <Pressable style={styles.agree} onPress={() => setAgreed((v) => !v)}>
          <View style={[styles.checkbox, agreed && { backgroundColor: colors.primary, borderColor: colors.primary }]} />
          <View style={{ flex: 1 }}>
            <Txt size={11} color={colors.ink3} style={{ lineHeight: 16 }}>
              登录即表示同意
              <Txt size={11} color={colors.primaryDeep}>
                《用户协议》
              </Txt>
              与
              <Txt size={11} color={colors.primaryDeep}>
                《隐私政策》
              </Txt>
            </Txt>
            <Txt size={11} color={colors.ink3} style={{ lineHeight: 16 }}>
              未满 18 周岁禁止注册，平台实名制运营
            </Txt>
          </View>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.page },
  hero: { height: 470, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  mark: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center', ...shadow.primary },
  wordmark: { marginTop: 28, letterSpacing: 6 },
  tagline: { marginTop: 10, letterSpacing: 3 },
  wave: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 60, marginTop: 34 },
  panel: { paddingHorizontal: 26, paddingBottom: 24, gap: 16, flexGrow: 1, justifyContent: 'flex-end' },
  field: {
    height: 56,
    borderRadius: 16,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 12,
  },
  fieldDivider: { width: 1, height: 18, backgroundColor: '#DCDCE4' },
  fieldInput: { flex: 1, fontSize: 15, color: colors.ink, padding: 0 },
  orRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  orLine: { flex: 1, height: 1, backgroundColor: colors.line },
  socials: { flexDirection: 'row', justifyContent: 'center', gap: 16 },
  social: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  agree: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  checkbox: { width: 14, height: 14, borderRadius: 4, borderWidth: 1.5, borderColor: '#D8D8E0', marginTop: 2 },
});
