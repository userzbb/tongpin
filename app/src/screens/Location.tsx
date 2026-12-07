import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import { MapPin, Navigation, ShieldCheck } from 'lucide-react-native';
import { colors, radius } from '../theme';
import { GradientButton, Txt } from '../components/ui';
import { api, useAction } from '../api';
import type { RootProps } from '../navigation';

const CITIES = ['北京', '上海', '广州', '深圳', '杭州', '成都'];

/**
 * 位置采集的唯一入口。
 * 拿到的经纬度只用来算一次 geohash，服务端不落经纬度；
 * 拒绝授权也能继续用，只是拿不到距离。
 */
export default function LocationScreen({ navigation }: RootProps<'Location'>) {
  const [city, setCity] = useState('北京');
  const [status, setStatus] = useState<string | null>(null);

  const save = useAction(async (lat: number, lng: number, name?: string) => {
    await api.updateLocation({ lat, lng, city: name ?? city });
    navigation.replace('Interests');
  });

  const askPermission = async () => {
    setStatus(null);
    const { status: permission } = await Location.requestForegroundPermissionsAsync();
    if (permission !== 'granted') {
      setStatus('没有拿到定位权限，可以先手动选城市');
      return;
    }
    const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    await save.run(position.coords.latitude, position.coords.longitude);
  };

  const pickCity = async () => {
    // 手动选城市：用城市中心点作为粗略位置，只影响同城筛选与大致距离
    const center: Record<string, [number, number]> = {
      北京: [39.9042, 116.4074],
      上海: [31.2304, 121.4737],
      广州: [23.1291, 113.2644],
      深圳: [22.5431, 114.0579],
      杭州: [30.2741, 120.1551],
      成都: [30.5728, 104.0668],
    };
    const [lat, lng] = center[city];
    await save.run(lat, lng, city);
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.badge}>
          <MapPin size={22} color={colors.primary} />
        </View>

        <Txt size={22} weight="700" style={{ textAlign: 'center' }}>
          找到同城的人
        </Txt>
        <Txt size={13} color={colors.ink2} style={{ lineHeight: 21, textAlign: 'center' }}>
          同频用你的位置计算距离、推荐同城的人。位置会先转成约 1.2km 的网格再保存，
          <Txt size={13} weight="600" color={colors.ink}>
            服务端不存你的经纬度
          </Txt>
          ，也随时能在设置里隐藏距离。
        </Txt>

        <View style={styles.points}>
          {[
            [Navigation, '只在前台取一次位置，不后台追踪'],
            [ShieldCheck, '只保存网格编码，精度约 1.2km'],
            [MapPin, '拒绝授权也能用，只是看不到距离'],
          ].map(([Icon, label]) => {
            const IconComponent = Icon as typeof MapPin;
            return (
              <View key={String(label)} style={styles.point}>
                <IconComponent size={15} color={colors.ink2} />
                <Txt size={12} color={colors.ink2} style={{ flex: 1 }}>
                  {label as string}
                </Txt>
              </View>
            );
          })}
        </View>

        <View style={{ gap: 8 }}>
          <Txt size={12} weight="600" color={colors.ink3}>
            不在授权？手动选城市
          </Txt>
          <View style={styles.cities}>
            {CITIES.map((item) => {
              const active = city === item;
              return (
                <Pressable
                  key={item}
                  onPress={() => setCity(item)}
                  accessibilityRole="button"
                  style={[
                    styles.city,
                    { backgroundColor: active ? colors.primarySoft : colors.surface, borderColor: active ? colors.primary : 'transparent' },
                  ]}
                >
                  <Txt size={13} weight={active ? '600' : '400'} color={active ? colors.primaryDeep : colors.ink2}>
                    {item}
                  </Txt>
                </Pressable>
              );
            })}
          </View>
        </View>

        {status ? (
          <Txt size={12} color={colors.danger}>
            {status}
          </Txt>
        ) : null}

        <GradientButton
          label={save.pending ? '正在定位' : '开启定位'}
          onPress={askPermission}
          icon={<Navigation size={16} color="#FFFFFF" />}
        />
        <Pressable onPress={pickCity} accessibilityRole="button" style={styles.secondary}>
          <Txt size={14} weight="500" color={colors.ink2}>
            用「{city}」继续
          </Txt>
        </Pressable>
        <Pressable onPress={() => navigation.replace('Interests')} accessibilityRole="button" style={styles.skip}>
          <Txt size={12} color={colors.ink3}>
            暂不开启，先看看
          </Txt>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.page },
  body: { padding: 24, gap: 18, paddingTop: 40 },
  badge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  points: { gap: 10, paddingVertical: 4 },
  point: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cities: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  city: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.chip, borderWidth: 1 },
  secondary: {
    height: 50,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skip: { alignItems: 'center', paddingVertical: 6 },
});
