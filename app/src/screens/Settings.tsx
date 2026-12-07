import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { colors } from '../theme';
import { Txt } from '../components/ui';
import { api, useAction, useResource, type Prefs } from '../api';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation';
import { Failure, Loading } from '../components/states';
import type { RootProps } from '../navigation';

const AGE_MIN = 18;
const AGE_MAX = 45;
const DIST_MAX = 50;

function DualSlider({
  low,
  high,
  onChange,
}: {
  low: number;
  high: number;
  onChange: (low: number, high: number) => void;
}) {
  const [width, setWidth] = useState(0);
  const toX = (v: number) => (width ? ((v - AGE_MIN) / (AGE_MAX - AGE_MIN)) * width : 0);

  const pick = (px: number) => {
    if (!width) return;
    const clamped = Math.min(Math.max(px, 0), width);
    const value = Math.round(AGE_MIN + (clamped / width) * (AGE_MAX - AGE_MIN));
    if (Math.abs(value - low) <= Math.abs(value - high)) onChange(Math.min(value, high), high);
    else onChange(low, Math.max(value, low));
  };

  return (
    <View style={styles.sliderBlock}>
      <View
        style={styles.track}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={(e) => pick(e.nativeEvent.locationX)}
        onResponderMove={(e) => pick(e.nativeEvent.locationX)}
      >
        <View style={styles.trackBg} />
        <View style={[styles.trackActive, { left: toX(low), width: Math.max(toX(high) - toX(low), 0) }]} />
        <View style={[styles.thumb, { left: toX(low) - 11 }]} />
        <View style={[styles.thumb, { left: toX(high) - 11 }]} />
      </View>
      <View style={styles.sliderLabels}>
        <Txt size={11} color={colors.ink3}>
          {AGE_MIN} 岁
        </Txt>
        <Txt size={11} color={colors.ink3}>
          {AGE_MAX} 岁
        </Txt>
      </View>
    </View>
  );
}

function SingleSlider({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const [width, setWidth] = useState(0);
  const x = width ? (value / DIST_MAX) * width : 0;

  const pick = (px: number) => {
    if (!width) return;
    const clamped = Math.min(Math.max(px, 0), width);
    onChange(Math.round((clamped / width) * DIST_MAX));
  };

  return (
    <View style={styles.sliderBlock}>
      <View
        style={styles.track}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={(e) => pick(e.nativeEvent.locationX)}
        onResponderMove={(e) => pick(e.nativeEvent.locationX)}
      >
        <View style={styles.trackBg} />
        <View style={[styles.trackActive, { left: 0, width: x }]} />
        <View style={[styles.thumb, { left: x - 11 }]} />
      </View>
    </View>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ paddingTop: 15 }}>
      <Txt size={11} weight="600" color={colors.ink3} style={{ letterSpacing: 1, paddingHorizontal: 24, paddingBottom: 8 }}>
        {title}
      </Txt>
      <View style={{ paddingHorizontal: 24 }}>
        <View style={styles.card}>{children}</View>
      </View>
    </View>
  );
}

function Row({
  label,
  hint,
  right,
  last,
}: {
  label: string;
  hint?: string;
  right?: React.ReactNode;
  last?: boolean;
}) {
  return (
    <View>
      <View style={styles.row}>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt size={14}>{label}</Txt>
          {hint ? (
            <Txt size={11} color={colors.ink3}>
              {hint}
            </Txt>
          ) : null}
        </View>
        {right}
      </View>
      {last ? null : <View style={styles.rowDivider} />}
    </View>
  );
}

export default function Settings({ navigation }: RootProps<'Settings'>) {
  const [gender, setGender] = useState<Prefs['gender']>('都可以');
  const [ageLow, setAgeLow] = useState(22);
  const [ageHigh, setAgeHigh] = useState(30);
  const [distance, setDistance] = useState(10);
  const [online, setOnline] = useState(true);
  const [verifiedOnly, setVerifiedOnly] = useState(true);
  const [hideDistance, setHideDistance] = useState(false);
  const [personalized, setPersonalized] = useState(true);
  const [push, setPush] = useState(true);
  const [sameCity, setSameCity] = useState(false);
  const [city, setCity] = useState('未设置');

  const prefs = useResource(() => api.getPrefs(), []);
  const meRes = useResource(() => api.getMe(), []);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const p = prefs.data;
    if (!p || hydrated) return;
    setGender(p.gender);
    setAgeLow(p.ageRange[0]);
    setAgeHigh(p.ageRange[1]);
    setDistance(p.distanceKm);
    setOnline(p.showOnline);
    setVerifiedOnly(p.verifiedOnly);
    setHideDistance(p.hideDistance);
    setPersonalized(p.personalizedFeed);
    setPush(p.pushEnabled);
    setSameCity(p.sameCityOnly);
    setHydrated(true);
  }, [prefs.data, hydrated]);

  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const logout = useAction(async () => {
    await api.logout();
    nav.reset({ index: 0, routes: [{ name: 'Login' }] });
  });

  const [confirmDelete, setConfirmDelete] = useState(false);
  const removeAccount = useAction(async () => {
    await api.deleteAccount();
    nav.reset({ index: 0, routes: [{ name: 'Login' }] });
  });

  const save = useAction(async () => {
    await api.savePrefs({
      gender,
      ageRange: [ageLow, ageHigh],
      distanceKm: distance,
      showOnline: online,
      verifiedOnly,
      hideDistance,
      personalizedFeed: personalized,
      pushEnabled: push,
      sameCityOnly: sameCity,
    });
    navigation.goBack();
  });

  const switchProps = {
    trackColor: { false: '#D9D9E3', true: colors.primary },
    thumbColor: '#FFFFFF',
    ios_backgroundColor: '#D9D9E3',
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <View style={styles.nav}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={12} accessibilityLabel="返回">
          <ChevronLeft size={26} color={colors.ink} />
        </Pressable>
        <Txt size={15} weight="600">
          设置
        </Txt>
        <Pressable onPress={() => save.run()} hitSlop={12} accessibilityRole="button">
          <Txt size={13} weight="500" color={colors.primaryDeep}>
            {save.pending ? '保存中' : '保存'}
          </Txt>
        </Pressable>
      </View>

      {prefs.loading ? (
        <Loading />
      ) : prefs.error ? (
        <Failure message={prefs.error} onRetry={prefs.reload} />
      ) : (
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}>
        <Section title="发现偏好">
          <View style={{ padding: 16, gap: 10 }}>
            <Txt size={13}>想看到</Txt>
            <View style={styles.segment}>
              {(['男生', '女生', '都可以'] as const).map((item) => {
                const active = gender === item;
                return (
                  <Pressable
                    key={item}
                    onPress={() => setGender(item)}
                    style={[styles.segmentItem, active && styles.segmentItemActive]}
                  >
                    <Txt size={12.5} weight={active ? '600' : '400'} color={active ? colors.ink : colors.ink2}>
                      {item}
                    </Txt>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.rowDivider} />

          <View style={styles.row}>
            <Txt size={13} style={{ flex: 1 }}>
              年龄范围
            </Txt>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              {[ageLow, ageHigh].map((v, i) => (
                <React.Fragment key={i}>
                  {i > 0 ? (
                    <Txt size={11} color={colors.ink3}>
                      –
                    </Txt>
                  ) : null}
                  <View style={styles.valuePill}>
                    <Txt size={11} weight="600" color={colors.primaryDeep}>
                      {v}
                    </Txt>
                  </View>
                </React.Fragment>
              ))}
            </View>
          </View>
          <DualSlider low={ageLow} high={ageHigh} onChange={(l, h) => { setAgeLow(l); setAgeHigh(h); }} />

          <View style={styles.rowDivider} />

          <View style={styles.row}>
            <Txt size={13} style={{ flex: 1 }}>
              距离范围
            </Txt>
            <Txt size={11} weight="600" color={colors.ink2}>
              {distance} km 内
            </Txt>
          </View>
          <SingleSlider value={distance} onChange={setDistance} />
        </Section>

        <Section title="展示与隐私">
          <Row label="显示我的在线状态" hint="关闭后对方看不到你是否在线" right={<Switch value={online} onValueChange={setOnline} {...switchProps} />} />
          <Row label="仅展示实名用户" right={<Switch value={verifiedOnly} onValueChange={setVerifiedOnly} {...switchProps} />} />
          <Row label="隐藏我的距离" right={<Switch value={hideDistance} onValueChange={setHideDistance} {...switchProps} />} />
          <Row
            label="个性化推荐"
            hint="关闭后按距离和时间排序，不再用兴趣计算"
            right={<Switch value={personalized} onValueChange={setPersonalized} {...switchProps} />}
          />
          <Row label="推送通知" right={<Switch value={push} onValueChange={setPush} {...switchProps} />} />
          <Row
            label="同城交友"
            hint="打开后只推荐同城的人，距离仍按网格计算"
            right={<Switch value={sameCity} onValueChange={setSameCity} {...switchProps} />}
          />
          <Row
            label="照片可见范围"
            right={
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Txt size={12.5} color={colors.ink3}>
                  仅匹配对象
                </Txt>
                <ChevronRight size={15} color="#C4C4CF" />
              </View>
            }
            last
          />
        </Section>

        <Section title="账号">
          <Row
            label="手机号"
            right={
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Txt size={12.5} color={colors.ink3}>
                  138****6621
                </Txt>
                <ChevronRight size={15} color="#C4C4CF" />
              </View>
            }
          />
          <Row
            label="所在城市"
            hint="由定位或手动选择决定，用于同城推荐"
            right={<Txt size={12.5} color={colors.ink3}>{meRes.data?.city ?? '未设置'}</Txt>}
          />
          <Row
            label={confirmDelete ? '确认注销？不可恢复' : '注销账号'}
            hint={confirmDelete ? '再次点击即删除账号与全部聊天记录' : '将清空所有匹配与聊天记录'}
            right={
              <Pressable
                onPress={() => (confirmDelete ? removeAccount.run() : setConfirmDelete(true))}
                accessibilityRole="button"
              >
                <Txt size={12} weight="600" color={colors.danger}>
                  {removeAccount.pending ? '处理中' : confirmDelete ? '确认注销' : '注销'}
                </Txt>
              </Pressable>
            }
            last
          />
        </Section>
      </ScrollView>
      )}

      <View style={{ paddingHorizontal: 24, paddingBottom: 8 }}>
        <Pressable style={styles.logout} onPress={() => logout.run()} accessibilityRole="button">
          <Txt size={14} weight="500" color={colors.danger}>
            {logout.pending ? '正在退出' : '退出登录'}
          </Txt>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  nav: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    backgroundColor: colors.page,
  },
  card: { backgroundColor: colors.page, borderRadius: 18, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 12 },
  rowDivider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.line },
  segment: { flexDirection: 'row', gap: 4, padding: 4, borderRadius: 14, backgroundColor: colors.surface },
  segmentItem: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 10 },
  segmentItemActive: { backgroundColor: colors.page },
  valuePill: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8, backgroundColor: colors.primarySoft },
  sliderBlock: { paddingHorizontal: 16, paddingBottom: 12 },
  track: { height: 24, justifyContent: 'center' },
  trackBg: { height: 4, borderRadius: 2, backgroundColor: colors.surface },
  trackActive: { position: 'absolute', height: 4, borderRadius: 2, backgroundColor: colors.primary },
  thumb: {
    position: 'absolute',
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.page,
    borderWidth: 2,
    borderColor: colors.primary,
  },
  sliderLabels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  logout: {
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.page,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
