import React, { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import {
  ArrowUp,
  Mic,
  CheckCheck,
  ChevronLeft,
  Ellipsis,
  Play,
  Plus,
  RefreshCw,
  Smile,
  Sparkles,
} from 'lucide-react-native';
import { colors, gradients } from '../theme';
import { Avatar, Txt } from '../components/ui';
import { api, realtimeUrl, useResource, type ChatMessage } from '../api';
import { uploadVoice } from '../api/upload';
import { AudioModule, createAudioPlayer, RecordingPresets, useAudioRecorder } from 'expo-audio';
import { accessTokenValue } from '../api/tokens';
import { Failure, Loading } from '../components/states';
import type { RootProps } from '../navigation';

const voiceBars = [6, 12, 18, 10, 16, 22, 14, 8, 12, 18, 10, 6];

export default function Chat({ navigation, route }: RootProps<'Chat'>) {
  const insets = useSafeAreaInsets();
  const matchId = route.params.matchId;
  const match = useResource(() => api.getMatch(matchId), [matchId]);
  const her = match.data?.user;

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const startedAt = useRef<number>(0);
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);

  const toggleRecord = async () => {
    setSendError(null);
    if (!recording) {
      const permission = await AudioModule.requestRecordingPermissionsAsync?.();
      if (permission && permission.status !== 'granted') {
        setSendError('没有麦克风权限');
        return;
      }
      await recorder.prepareToRecordAsync();
      recorder.record();
      startedAt.current = Date.now();
      setRecording(true);
      return;
    }

    setRecording(false);
    const seconds = Math.max(1, Math.round((Date.now() - startedAt.current) / 1000));
    await recorder.stop();
    const uri = recorder.uri;
    if (!uri) {
      setSendError('录音失败');
      return;
    }
    try {
      const key = await uploadVoice(uri);
      const message = await api.sendVoice(matchId, key, seconds);
      setMessages((prev) => [...prev, message]);
    } catch (e) {
      setSendError(e instanceof Error ? e.message : '语音发送失败');
    }
  };

  const playVoice = (message: ChatMessage) => {
    if (!message.mediaUrl) return;
    const player = createAudioPlayer({ uri: message.mediaUrl });
    player.play();
  };

  useEffect(() => {
    if (match.data) setMessages(match.data.messages);
  }, [match.data]);

  // 实时：对方发来的消息直接重拉会话（reload 走 ref，避免每次数据变化都重连）
  const reloadRef = useRef(match.reload);
  reloadRef.current = match.reload;

  useEffect(() => {
    if (!realtimeUrl) return;
    let socket: WebSocket | null = null;
    let disposed = false;

    void (async () => {
      const token = await accessTokenValue();
      if (!token || disposed) return;
      socket = new WebSocket(`${realtimeUrl}?token=${encodeURIComponent(token)}`);
      socket.onmessage = (event) => {
        try {
          const payload = JSON.parse(String(event.data)) as { event: string; data?: { matchId?: string } };
          if (payload.event === 'message.new' && payload.data?.matchId === matchId) reloadRef.current();
        } catch {
          // 忽略非法帧
        }
      };
    })();

    return () => {
      disposed = true;
      socket?.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matchId]);

  const send = async () => {
    const text = draft.trim();
    if (!text || sending) return;
    setDraft('');
    setSending(true);
    setSendError(null);
    try {
      const message = await api.sendMessage(matchId, text);
      setMessages((prev) => [...prev, message]);
    } catch (e) {
      setSendError(e instanceof Error ? e.message : '发送失败，请重试');
      setDraft(text);
    } finally {
      setSending(false);
    }
  };

  const openWithTopic = () =>
    setDraft('如果周末突然多出一天完全空着，你会怎么过？');

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.nav}>
          <Pressable onPress={() => navigation.goBack()} hitSlop={12} accessibilityLabel="返回">
            <ChevronLeft size={26} color={colors.ink} />
          </Pressable>
          <View style={styles.navCenter}>
            <Avatar size={32} photo={her?.photo} />
            <View style={{ gap: 1 }}>
              <Txt size={15} weight="600">
                {route.params.name ?? her?.name ?? '对方'}
              </Txt>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <View style={styles.onlineDot} />
                <Txt size={10} color={colors.ink3}>
                  {her?.online ? '在线' : '离线'}
                  {her?.distanceKm != null ? ` · ${her.distanceKm}km` : ''}
                </Txt>
              </View>
            </View>
          </View>
          <Ellipsis size={22} color={colors.ink2} />
        </View>

        <View style={styles.navDivider} />

        {match.loading ? (
          <Loading />
        ) : match.error ? (
          <Failure message={match.error} onRetry={match.reload} />
        ) : (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.thread}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.dateRow}>
            <View style={styles.dateChip}>
              <Txt size={10} color={colors.ink3}>
                今天 14:02
              </Txt>
            </View>
          </View>

          <View style={styles.icebreaker}>
            <View style={styles.iceTop}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Sparkles size={13} color={colors.accent} />
                <Txt size={11} weight="600" color={colors.accent}>
                  同频话题
                </Txt>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                <RefreshCw size={11} color={colors.ink3} />
                <Txt size={10} color={colors.ink3}>
                  换一个
                </Txt>
              </View>
            </View>
            <Txt size={14} color={colors.ink} style={{ lineHeight: 22 }}>
              如果周末突然多出一天完全空着，你会怎么过？
            </Txt>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable style={styles.topicCta} onPress={openWithTopic}>
                <Txt size={11} weight="600" color={colors.accent}>
                  用它开场
                </Txt>
              </Pressable>
              <Pressable style={styles.topicGhost}>
                <Txt size={11} color={colors.ink2}>
                  自己写
                </Txt>
              </Pressable>
            </View>
          </View>

          {messages.map((m) => {
            if (m.kind === 'voice') {
              return (
                <View key={m.id} style={styles.leftRow}>
                  <Avatar size={28} photo={her?.photo} />
                  <Pressable style={styles.voiceBubble} onPress={() => playVoice(m)} accessibilityRole="button">
                    <View style={styles.playCircle}>
                      <Play size={13} color={colors.accent} />
                    </View>
                    <View style={styles.waveform}>
                      {voiceBars.map((h, i) => (
                        <View key={i} style={[styles.waveBar, { height: h }]} />
                      ))}
                    </View>
                    <Txt size={10} color={colors.ink3}>
                      {m.duration}
                    </Txt>
                  </Pressable>
                </View>
              );
            }

            if (m.mine) {
              return (
                <View key={m.id} style={styles.rightRow}>
                  <LinearGradient
                    colors={gradients.brand}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.rightBubble}
                  >
                    <Txt size={14} color="#FFFFFF" style={{ lineHeight: 21 }}>
                      {m.text}
                    </Txt>
                  </LinearGradient>
                </View>
              );
            }

            return (
              <View key={m.id} style={styles.leftRow}>
                <Avatar size={28} photo={her?.photo} />
                <View style={styles.leftBubble}>
                  <Txt size={14} color={colors.ink} style={{ lineHeight: 21 }}>
                    {m.text}
                  </Txt>
                </View>
              </View>
            );
          })}

          <View style={styles.readRow}>
            <CheckCheck size={11} color={colors.ink3} />
            <Txt size={10} color={colors.ink3}>
              已读
            </Txt>
          </View>
        </ScrollView>
        )}

        <View style={[styles.composer, { paddingBottom: Math.max(insets.bottom, 8) }]}>
          <View style={styles.composerDivider} />
          {sendError ? (
            <Txt size={11} color={colors.danger} style={{ paddingHorizontal: 16, paddingTop: 8 }}>
              {sendError}
            </Txt>
          ) : null}
          <View style={styles.composerRow}>
            <Pressable onPress={toggleRecord} accessibilityRole="button" accessibilityLabel={recording ? '结束录音' : '按住说话'}>
              <View style={[styles.mic, recording && { backgroundColor: colors.primarySoft }]}>
                <Mic size={20} color={recording ? colors.primary : colors.ink2} />
              </View>
            </Pressable>
            <View style={styles.inputWrap}>
              <TextInput
                value={draft}
                onChangeText={setDraft}
                placeholder="说点什么…"
                placeholderTextColor={colors.ink3}
                style={styles.input}
                onSubmitEditing={send}
                returnKeyType="send"
                accessibilityLabel="消息输入框"
              />
              <Smile size={18} color={colors.ink3} />
            </View>
            <Pressable onPress={send} accessibilityLabel="发送">
              <LinearGradient
                colors={gradients.brand}
                style={[styles.sendBtn, { opacity: draft.trim() ? 1 : 0.45 }]}
              >
                <ArrowUp size={18} color="#FFFFFF" />
              </LinearGradient>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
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
  navCenter: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  onlineDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.success },
  navDivider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.line },
  thread: { padding: 16, gap: 14 },
  dateRow: { alignItems: 'center' },
  dateChip: { backgroundColor: colors.page, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  icebreaker: { backgroundColor: colors.page, borderRadius: 18, padding: 16, gap: 10 },
  iceTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  topicCta: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 13, backgroundColor: colors.accentSoft },
  topicGhost: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 13, backgroundColor: '#F1F1F5' },
  leftRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-end' },
  leftBubble: {
    maxWidth: '72%',
    backgroundColor: colors.page,
    borderRadius: 16,
    borderTopLeftRadius: 5,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  rightRow: { flexDirection: 'row', justifyContent: 'flex-end' },
  rightBubble: {
    maxWidth: '78%',
    borderRadius: 16,
    borderTopRightRadius: 5,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  voiceBubble: {
    width: 168,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.page,
    borderRadius: 16,
    borderTopLeftRadius: 5,
    paddingLeft: 10,
    paddingRight: 14,
    paddingVertical: 10,
  },
  playCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  waveform: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 2.5 },
  waveBar: { width: 2.5, borderRadius: 1.5, backgroundColor: '#C9C9D4' },
  readRow: { flexDirection: 'row', alignItems: 'center', gap: 4, justifyContent: 'center', marginTop: 2 },
  composer: { backgroundColor: colors.page },
  composerDivider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.line },
  composerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingTop: 10,
  },
  inputWrap: {
    flex: 1,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    gap: 8,
  },
  input: { flex: 1, fontSize: 13, color: colors.ink, padding: 0 },
  sendBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  mic: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
});
