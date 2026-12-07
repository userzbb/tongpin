import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { Inbox } from 'lucide-react-native';
import { colors } from '../theme';
import { Txt } from './ui';

export function Loading({ label = '加载中' }: { label?: string }) {
  return (
    <View style={styles.center} accessibilityRole="progressbar" accessibilityLabel={label}>
      <ActivityIndicator color={colors.primary} />
      <Txt size={12} color={colors.ink3}>
        {label}
      </Txt>
    </View>
  );
}

export function Failure({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <View style={styles.center}>
      <Txt size={13} color={colors.ink2}>
        {message}
      </Txt>
      <Pressable onPress={onRetry} style={styles.retry} accessibilityRole="button">
        <Txt size={12} weight="600" color={colors.primaryDeep}>
          重试
        </Txt>
      </Pressable>
    </View>
  );
}

export function Empty({ text }: { text: string }) {
  return (
    <View style={styles.center}>
      <Inbox size={26} color={colors.ink3} />
      <Txt size={12} color={colors.ink3}>
        {text}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, padding: 24 },
  retry: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.primary,
  },
});
