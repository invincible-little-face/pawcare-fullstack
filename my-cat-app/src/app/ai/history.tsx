import {
  Redirect,
  router,
  useFocusEffect,
} from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  AppButton,
  BackButton,
  ScreenTitle,
  StateCard,
} from '@/components/cat-ui';
import { CatColors } from '@/constants/cat-theme';
import {
  deleteAiConversation,
  listAiConversations,
} from '@/lib/ai-api';
import { formatConversationTime } from '@/lib/ai-format';
import { getFriendlyError } from '@/lib/api';
import type { AiConversationSummary } from '@/lib/types';
import { useAuth } from '@/providers/auth-provider';

export default function AiHistoryScreen() {
  const { token, isLoading: isAuthLoading } = useAuth();
  const [conversations, setConversations] = useState<
    AiConversationSummary[]
  >([]);
  const [isLoading, setIsLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadConversations = useCallback(async () => {
    if (!token) {
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      setConversations(await listAiConversations(token));
    } catch (loadError) {
      setError(getFriendlyError(loadError));
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useFocusEffect(
    useCallback(() => {
      void loadConversations();
    }, [loadConversations]),
  );

  function confirmDelete(conversation: AiConversationSummary) {
    if (!token) {
      return;
    }

    Alert.alert('删除这段对话？', '用户问题和 AI 回答会一并删除。', [
      { text: '取消', style: 'cancel' },
      {
        text: '删除',
        style: 'destructive',
        onPress: () => {
          setDeletingId(conversation.id);
          void deleteAiConversation(token, conversation.id)
            .then(() => {
              setConversations((current) =>
                current.filter((item) => item.id !== conversation.id),
              );
            })
            .catch((deleteError: unknown) => {
              Alert.alert(
                '删除失败',
                getFriendlyError(deleteError),
              );
            })
            .finally(() => setDeletingId(null));
        },
      },
    ]);
  }

  if (isAuthLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={CatColors.primary} />
      </View>
    );
  }
  if (!token) {
    return <Redirect href="/login" />;
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <FlatList
        contentContainerStyle={styles.content}
        data={conversations}
        keyExtractor={(conversation) => conversation.id}
        ListEmptyComponent={
          isLoading ? (
            <View style={styles.loadingBlock}>
              <ActivityIndicator color={CatColors.primary} />
              <Text style={styles.loadingText}>正在整理对话…</Text>
            </View>
          ) : (
            <StateCard
              action={
                <AppButton
                  label="开始新对话"
                  onPress={() => router.replace('/ai')}
                />
              }
              icon="💬"
              message={
                error ||
                '和 PawCare AI 聊过的内容会保存在这里。'
              }
              title={error ? '暂时无法加载' : '还没有对话记录'}
            />
          )
        }
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.topBar}>
              <BackButton onPress={() => router.back()} />
              <Text style={styles.topBarLabel}>AI 对话</Text>
              <Pressable
                onPress={() => router.replace('/ai')}
                style={styles.newButton}>
                <Text style={styles.newButtonText}>＋ 新对话</Text>
              </Pressable>
            </View>
            <ScreenTitle
              eyebrow="CONVERSATION HISTORY"
              subtitle="回到之前的咨询，继续围绕同一只猫对话。"
              title="对话记录"
            />
            {error && conversations.length > 0 ? (
              <View style={styles.errorBanner}>
                <Text style={styles.errorText}>{error}</Text>
                <Pressable onPress={() => void loadConversations()}>
                  <Text style={styles.retryText}>重试</Text>
                </Pressable>
              </View>
            ) : null}
          </View>
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Pressable
              onPress={() =>
                router.replace({
                  pathname: '/ai',
                  params: { conversationId: item.id },
                })
              }
              style={({ pressed }) => [
                styles.cardMain,
                pressed && styles.cardPressed,
              ]}>
              <View style={styles.icon}>
                <Text style={styles.iconText}>✦</Text>
              </View>
              <View style={styles.cardCopy}>
                <Text numberOfLines={2} style={styles.title}>
                  {item.title}
                </Text>
                <View style={styles.metadata}>
                  {item.catName ? (
                    <View style={styles.catBadge}>
                      <Text style={styles.catBadgeText}>
                        {item.catName}
                      </Text>
                    </View>
                  ) : (
                    <Text style={styles.metaText}>通用咨询</Text>
                  )}
                  <Text style={styles.metaText}>
                    {formatConversationTime(item.updatedAt)}
                  </Text>
                </View>
              </View>
              <Text style={styles.arrow}>›</Text>
            </Pressable>
            <Pressable
              accessibilityLabel="删除对话"
              disabled={deletingId === item.id}
              onPress={() => confirmDelete(item)}
              style={styles.deleteButton}>
              {deletingId === item.id ? (
                <ActivityIndicator
                  color={CatColors.danger}
                  size="small"
                />
              ) : (
                <Text style={styles.deleteText}>删除</Text>
              )}
            </Pressable>
          </View>
        )}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: CatColors.background,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: CatColors.background,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 36,
    gap: 12,
  },
  header: {
    gap: 20,
    marginBottom: 6,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topBarLabel: {
    color: CatColors.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  newButton: {
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: CatColors.primary,
  },
  newButtonText: {
    color: CatColors.white,
    fontSize: 11,
    fontWeight: '800',
  },
  loadingBlock: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: 50,
  },
  loadingText: {
    color: CatColors.textMuted,
    fontSize: 13,
  },
  separator: {
    height: 11,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'stretch',
    borderRadius: 22,
    backgroundColor: CatColors.surface,
    borderWidth: 1,
    borderColor: CatColors.border,
    overflow: 'hidden',
  },
  cardMain: {
    flex: 1,
    minHeight: 92,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 15,
  },
  cardPressed: {
    opacity: 0.7,
  },
  icon: {
    width: 44,
    height: 44,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: CatColors.primary,
  },
  iconText: {
    color: CatColors.white,
    fontSize: 21,
  },
  cardCopy: {
    flex: 1,
    gap: 8,
  },
  title: {
    color: CatColors.text,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
  },
  metadata: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  catBadge: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 7,
    backgroundColor: CatColors.accentSoft,
  },
  catBadgeText: {
    color: CatColors.accent,
    fontSize: 9,
    fontWeight: '800',
  },
  metaText: {
    color: CatColors.textMuted,
    fontSize: 10,
  },
  arrow: {
    color: CatColors.textMuted,
    fontSize: 27,
  },
  deleteButton: {
    width: 58,
    alignItems: 'center',
    justifyContent: 'center',
    borderLeftWidth: 1,
    borderLeftColor: CatColors.border,
    backgroundColor: '#FFF9F7',
  },
  deleteText: {
    color: CatColors.danger,
    fontSize: 10,
    fontWeight: '700',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    padding: 12,
    borderRadius: 14,
    backgroundColor: CatColors.dangerSoft,
  },
  errorText: {
    flex: 1,
    color: CatColors.danger,
    fontSize: 12,
  },
  retryText: {
    color: CatColors.danger,
    fontSize: 11,
    fontWeight: '800',
  },
});
