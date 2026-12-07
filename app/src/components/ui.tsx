import React from 'react';
import { Image, Pressable, StyleProp, StyleSheet, Text, TextStyle, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Check } from 'lucide-react-native';
import type { Photo } from '../api/types';
import { colors, fontFamily, gradients, radius, shadow } from '../theme';

type Tone = readonly [string, string];

export function Txt({
  children,
  size = 15,
  weight = '400',
  color = colors.ink,
  style,
  numberOfLines,
}: {
  children: React.ReactNode;
  size?: number;
  weight?: TextStyle['fontWeight'];
  color?: string;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
}) {
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[{ fontFamily, fontSize: size, fontWeight: weight, color }, style]}
    >
      {children}
    </Text>
  );
}

/** 人像占位：渐变 + 剪影（真实项目里换成 <Image source={photo} />） */
export function Avatar({
  size,
  tone,
  photo,
  ringWidth = 0,
  ringColor = '#FFFFFF',
  style,
}: {
  size: number;
  tone?: Tone;
  photo?: Photo;
  ringWidth?: number;
  ringColor?: string;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          overflow: 'hidden',
          borderWidth: ringWidth,
          borderColor: ringColor,
        },
        style,
      ]}
    >
      {photo ? (
        <Image source={photo} style={{ width: size, height: size }} resizeMode="cover" />
      ) : (
        <LinearGradient
          colors={tone ?? (['#F1F1F6', '#E4E4EC'] as const)}
          style={StyleSheet.absoluteFill}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        />
      )}
      <View
        style={{
          display: photo ? 'none' : 'flex',
          position: 'absolute',
          left: size * 0.31,
          top: size * 0.16,
          width: size * 0.38,
          height: size * 0.38,
          borderRadius: size * 0.19,
          backgroundColor: 'rgba(255,255,255,0.34)',
        }}
      />
      <View
        style={{
          display: photo ? 'none' : 'flex',
          position: 'absolute',
          left: size * 0.09,
          top: size * 0.63,
          width: size * 0.82,
          height: size * 0.6,
          borderRadius: size * 0.41,
          backgroundColor: 'rgba(255,255,255,0.26)',
        }}
      />
    </View>
  );
}

export function Glow({
  size,
  color,
  opacity = 0.22,
  style,
}: {
  size: number;
  color: string;
  opacity?: number;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View pointerEvents="none" style={[{ position: 'absolute', width: size, height: size }, style]}>
      {Array.from({ length: 24 }, (_, i) => 1 - (i / 24) * 0.74).map((scale) => (
        <View
          key={scale}
          style={{
            position: 'absolute',
            left: (size * (1 - scale)) / 2,
            top: (size * (1 - scale)) / 2,
            width: size * scale,
            height: size * scale,
            borderRadius: (size * scale) / 2,
            backgroundColor: color,
            opacity: opacity * 0.12,
          }}
        />
      ))}
    </View>
  );
}

export function GradientButton({
  label,
  onPress,
  colors: gradient = gradients.brand,
  height = 54,
  style,
  icon,
}: {
  label: string;
  onPress?: () => void;
  colors?: readonly [string, string];
  height?: number;
  style?: StyleProp<ViewStyle>;
  icon?: React.ReactNode;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [{ opacity: pressed ? 0.9 : 1 }, style]}
    >
      <LinearGradient
        colors={gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.cta, { height, borderRadius: height / 2 }, shadow.primary]}
      >
        <View style={styles.ctaInner}>
          {icon}
          <Txt size={16} weight="600" color={colors.onPrimary}>
            {label}
          </Txt>
        </View>
      </LinearGradient>
    </Pressable>
  );
}

export function Chip({
  label,
  active,
  onPress,
  showCheck,
}: {
  label: string;
  active?: boolean;
  onPress?: () => void;
  showCheck?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: active ? colors.primarySoft : colors.surface,
          borderColor: active ? colors.primary : 'transparent',
          opacity: pressed ? 0.85 : 1,
        },
      ]}
    >
      {active && showCheck ? <Check size={12} color={colors.primaryDeep} /> : null}
      <Txt size={13} weight={active ? '600' : '400'} color={active ? colors.primaryDeep : colors.ink2}>
        {label}
      </Txt>
    </Pressable>
  );
}

export const styles = StyleSheet.create({
  cta: { alignItems: 'center', justifyContent: 'center' },
  ctaInner: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: radius.chip,
    borderWidth: 1,
  },
  card: { backgroundColor: colors.page, borderRadius: radius.card },
});
