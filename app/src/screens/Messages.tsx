import React from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Bell, ChevronRight, Search, SquarePen } from 'lucide-react-native';
import { colors } from '../theme';
import { Avatar, Txt } from '../components/ui';
import { api, conversationPreview, useRefreshOnFocus, useResource } from '../api';
import { Failure, Loading } from '../components/states';
import type { TabProps } from '../navigation';

export default function Messages({ navigation }: TabProps<'Messages'>) {
  const list = useResource(() => api.getConversations(), []);
  useRefreshOnFocus(list.reload);
  const rows = (list.data ?? []).map((c) => ({
    id: c.matchId,
    name: c.user.name,
    photo: c.user.photo,
    time: c.updatedAt,
    preview: conversationPreview(c),
    unread: c.unread,
    tag: c.lastMessage?.kind === 'voice' ? '语音' : undefined,
  }));

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.header}>
        <Txt size={23} weight="700">
          消息
        </Txt>
        <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}>
          <SquarePen size={20} color={colors.ink2} />
          <Pressable onPress={() => navigation.navigate('Notifications')} accessibilityRole="button" accessibilityLabel="通知">
            <Bell size={21} color={colors.ink2} />
          </Pressable>
        </View>
      </View>

      <View style={styles.search}>
        <Search size={16} color={colors.ink3} />
        <Txt size={13} color={colors.ink3}>
          搜索昵称或聊天记录
        </Txt>
      </View>

      <View style={styles.newMatches}>
        <View style={styles.sectionRow}>
          <Txt size={12} weight="600" style={{ letterSpacing: 1 }}>
            新匹配
          </Txt>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Txt size={11} color={colors.ink3}>
              5 位
            </Txt>
            <ChevronRight size={13} color={colors.ink3} />
          </View>
        </View>
        <View style={styles.avatars}>
          {rows.slice(0, 5).map((row) => (
            <Avatar key={row.id} size={54} photo={row.photo} />
          ))}
        </View>
      </View>

      <View style={styles.separator} />

      {list.loading ? (
        <Loading />
      ) : list.error ? (
        <Failure message={list.error} onRetry={list.reload} />
      ) : (
        <FlatList
        data={rows}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingTop: 6, paddingBottom: 8 }}
        ItemSeparatorComponent={() => <View style={{ height: 0 }} />}
        renderItem={({ item }) => (
          <Pressable
            style={styles.row}
            onPress={() => navigation.navigate('Chat', { name: item.name, matchId: item.id })}
            android_ripple={{ color: '#F1F1F5' }}
          >
            <View>
              <Avatar size={54} photo={item.photo} />
              <View style={styles.online} />
            </View>

            <View style={styles.rowBody}>
              <View style={styles.rowTop}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Txt size={15} weight="600">
                    {item.name}
                  </Txt>
                  {item.tag ? (
                    <View style={styles.tag}>
                      <Txt size={9} weight="600" color={colors.accent}>
                        {item.tag}
                      </Txt>
                    </View>
                  ) : null}
                </View>
                <Txt size={11} color={colors.ink3}>
                  {item.time}
                </Txt>
              </View>

              <View style={styles.rowBottom}>
                <Txt size={13} color={colors.ink2} numberOfLines={1} style={{ flex: 1 }}>
                  {item.preview}
                </Txt>
                {item.unread ? (
                  <View style={styles.unread}>
                    <Txt size={10} weight="600" color="#FFFFFF">
                      {item.unread}
                    </Txt>
                  </View>
                ) : null}
              </View>
            </View>
          </Pressable>
        )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.page },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 6,
    paddingBottom: 14,
  },
  search: {
    height: 40,
    marginHorizontal: 24,
    borderRadius: 13,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    gap: 8,
  },
  newMatches: { paddingTop: 20, paddingBottom: 14, gap: 10 },
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  avatars: { flexDirection: 'row', gap: 14, paddingHorizontal: 24 },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: colors.line },
  row: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 24,
    paddingVertical: 10,
    alignItems: 'center',
  },
  online: {
    position: 'absolute',
    right: 0,
    bottom: 2,
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: colors.success,
    borderWidth: 2,
    borderColor: colors.page,
  },
  rowBody: { flex: 1, gap: 5 },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  tag: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, backgroundColor: colors.accentSoft },
  unread: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
});
