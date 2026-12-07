import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { ShieldCheck } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, radius } from '../theme';
import { Txt } from '../components/ui';
import { api, useAction, useResource } from '../api';
import type { RootProps } from '../navigation';

const PRIVACY_VERSION = '2026-11';

/**
 * 首启合规闸门：先同意隐私政策，再报生日（服务端判 18 岁）。
 * 未通过前整棵树不可用——这是国内上架审核的第一道硬门槛。
 */
export default function Consent({ navigation }: RootProps<'Consent'>) {
  const consents = useResource(() => api.getConsents(), []);
  const [step, setStep] = useState<'privacy' | 'birthday'>('privacy');
  const [birthday, setBirthday] = useState('');

  const [done, setDone] = useState(false);
  const accept = useAction(async () => {
    await api.acceptConsents({ privacyVersion: PRIVACY_VERSION, birthday });
    setDone(true);
  });

  const passed = done || Boolean(consents.data?.accepted && consents.data.ageVerified);

  useEffect(() => {
    if (passed) navigation.replace('Interests');
  }, [passed, navigation]);

  if (passed) return null;

  return (
    <SafeAreaView style={styles.fill} edges={['top', 'bottom']}>
      <View style={styles.center}>
        <View style={styles.card}>
            <View style={styles.badge}>
              <ShieldCheck size={20} color={colors.primary} />
            </View>

            {step === 'privacy' ? (
              <>
                <Txt size={17} weight="700" style={{ textAlign: 'center' }}>
                  欢迎来到同频
                </Txt>
                <Txt size={12} color={colors.ink2} style={styles.para}>
                  我们会收集以下信息用于匹配与安全：手机号（仅存哈希）、生日（校验 18 周岁）、
                  兴趣标签、模糊位置（500 米精度）、你上传的照片。聊天内容会经机器审核，
                  仅用于识别违规。你可以随时在「设置 – 隐私与安全」里关闭个性化推荐并撤回授权。
                </Txt>
                <Txt size={11} color={colors.ink3} style={styles.para}>
                  继续即表示你已阅读并同意
                  <Txt size={11} color={colors.primaryDeep}>
                    《用户协议》
                  </Txt>
                  与
                  <Txt size={11} color={colors.primaryDeep}>
                    《隐私政策》
                  </Txt>
                  （版本 {PRIVACY_VERSION}）。
                </Txt>

                <Pressable style={styles.primary} onPress={() => setStep('birthday')} accessibilityRole="button">
                  <Txt size={15} weight="600" color="#FFFFFF">
                    同意并继续
                  </Txt>
                </Pressable>
                <Pressable style={styles.ghost} onPress={() => setStep('privacy')}>
                  <Txt size={12} color={colors.ink3}>
                    不同意则无法使用同频 —— 可以随时卸载并删除数据
                  </Txt>
                </Pressable>
              </>
            ) : (
              <>
                <Txt size={17} weight="700" style={{ textAlign: 'center' }}>
                  你的生日
                </Txt>
                <Txt size={12} color={colors.ink2} style={styles.para}>
                  同频仅面向 18 周岁以上用户。生日用于年龄校验，不会完整展示给他人。
                </Txt>
                <TextInput
                  value={birthday}
                  onChangeText={setBirthday}
                  placeholder="1998-06-12"
                  placeholderTextColor={colors.ink3}
                  keyboardType="numbers-and-punctuation"
                  maxLength={10}
                  style={styles.input}
                  accessibilityLabel="生日"
                />
                {accept.error ? (
                  <Txt size={11} color={colors.danger}>
                    {accept.error}
                  </Txt>
                ) : null}
                <Pressable
                  style={[styles.primary, { opacity: accept.pending ? 0.6 : 1 }]}
                  onPress={() => accept.run()}
                  accessibilityRole="button"
                >
                  <Txt size={15} weight="600" color="#FFFFFF">
                    {accept.pending ? '校验中' : '开始使用'}
                  </Txt>
                </Pressable>
                <Pressable style={styles.ghost} onPress={() => setStep('privacy')}>
                  <Txt size={12} color={colors.ink3}>
                    返回
                  </Txt>
                </Pressable>
              </>
            )}
          </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.page },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  card: {
    width: '100%',
    backgroundColor: colors.page,
    borderRadius: radius.card,
    padding: 22,
    gap: 12,
  },
  badge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  para: { lineHeight: 19 },
  primary: {
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  ghost: { alignItems: 'center', paddingVertical: 4 },
  input: {
    height: 52,
    borderRadius: radius.chip,
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
    fontSize: 15,
    color: colors.ink,
    textAlign: 'center',
  },
});
