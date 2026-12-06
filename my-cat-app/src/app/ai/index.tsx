import {
  Redirect,
  router,
  useFocusEffect,
  useLocalSearchParams,
} from 'expo-router';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackButton } from '@/components/cat-ui';
import {
  CatColors,
  CatShadows,
} from '@/constants/cat-theme';
import {
  getAiConversation,
  sendAiMessage,
} from '@/lib/ai-api';
import { formatConversationTime } from '@/lib/ai-format';
import { getFriendlyError } from '@/lib/api';
import { listCats } from '@/lib/cats-api';
import type {
  AiConversationSummary,
  AiMessage,
  Cat,
} from '@/lib/types';
import { useAuth } from '@/providers/auth-provider';

const suggestions = [
  '今天需要重点观察什么？',
  '猫咪不爱喝水怎么办？',
  '如何判断猫咪压力大？',
];

type LocalMessage = AiMessage & {
  pending?: boolean;
};

export default function AiChatScreen() {
  const params = useLocalSearchParams<{
    conversationId?: string;
    catId?: string;
  }>();
  const { token, isLoading: isAuthLoading } = useAuth();
  const listRef = useRef<FlatList<LocalMessage>>(null);
  const [conversationId, setConversationId] = useState<string | null>(
    params.conversationId || null,
  );
  const [conversation, setConversation] =
    useState<AiConversationSummary | null>(null);
  const [messages, setMessages] = useState<LocalMessage[]>([]);
  const [cats, setCats] = useState<Cat[]>([]);
  const [selectedCatId, setSelectedCatId] = useState<string | null>(
    params.catId || null,
  );
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setConversationId(params.conversationId || null);
    setSelectedCatId(params.catId || null);
  }, [params.catId, params.conversationId]);

  useFocusEffect(
    useCallback(() => {
      if (!token) {
        return;
      }

      let isActive = true;
      setIsLoading(true);
      setError(null);

      const load = conversationId
        ? getAiConversation(token, conversationId).then((detail) => {
            if (!isActive) {
              return;
            }
            setConversation(detail);
            setMessages(detail.messages);
            setSelectedCatId(detail.catId);
          })
        : listCats(token, { pageSize: 100 }).then((response) => {
            if (isActive) {
              setCats(response.items);
            }
          });

      void load
        .catch((loadError: unknown) => {
          if (isActive) {
            setError(getFriendlyError(loadError));
          }
        })
        .finally(() => {
          if (isActive) {
            setIsLoading(false);
          }
        });

      return () => {
        isActive = false;
      };
    }, [conversationId, token]),
  );

  function scrollToEnd() {
    requestAnimationFrame(() => {
      listRef.current?.scrollToEnd({ animated: true });
    });
  }

  function startNewConversation() {
    setConversationId(null);
    setConversation(null);
    setMessages([]);
    setInput('');
    setError(null);
    router.replace('/ai');
  }

  async function sendMessage(messageText = input) {
    const cleanMessage = messageText.trim();
    if (!token || !cleanMessage || isSending) {
      return;
    }

    const temporaryMessage: LocalMessage = {
      id: `pending-${Date.now()}`,
      role: 'user',
      content: cleanMessage,
      model: null,
      createdAt: new Date().toISOString(),
      pending: true,
    };

    setError(null);
    setInput('');
    setIsSending(true);
    setMessages((current) => [...current, temporaryMessage]);
    scrollToEnd();

    try {
      const response = await sendAiMessage(token, {
        message: cleanMessage,
        conversationId: conversationId || undefined,
        catId:
          conversationId || !selectedCatId
            ? undefined
            : selectedCatId,
      });

      setConversationId(response.conversation.id);
      setConversation(response.conversation);
      setMessages((current) => [
        ...current.filter(
          (message) => message.id !== temporaryMessage.id,
        ),
        response.userMessage,
        response.assistantMessage,
      ]);
      scrollToEnd();
    } catch (sendError) {
      setMessages((current) =>
        current.filter(
          (message) => message.id !== temporaryMessage.id,
        ),
      );
      setInput(cleanMessage);
      setError(getFriendlyError(sendError));
    } finally {
      setIsSending(false);
    }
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

  const selectedCat = cats.find((cat) => cat.id === selectedCatId);

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={8}
        style={styles.keyboardView}>
        <View style={styles.topBar}>
          <BackButton onPress={() => router.back()} />
          <View style={styles.topBarCopy}>
            <Text numberOfLines={1} style={styles.topBarTitle}>
              PawCare AI
            </Text>
            <Text style={styles.topBarSubtitle}>
              {conversation?.catName
                ? `正在了解 ${conversation.catName}`
                : selectedCat
                  ? `正在了解 ${selectedCat.name}`
                  : '通用养猫咨询'}
            </Text>
          </View>
          <View style={styles.topBarActions}>
            <Pressable
              accessibilityLabel="对话历史"
              onPress={() => router.push('/ai/history')}
              style={styles.smallButton}>
              <Text style={styles.smallButtonText}>记录</Text>
            </Pressable>
            <Pressable
              accessibilityLabel="开始新对话"
              onPress={startNewConversation}
              style={styles.newChatButton}>
              <Text style={styles.newChatText}>＋</Text>
            </Pressable>
          </View>
        </View>

        {isLoading ? (
          <View style={styles.centered}>
            <ActivityIndicator color={CatColors.primary} />
            <Text style={styles.loadingText}>正在整理对话…</Text>
          </View>
        ) : (
          <FlatList
            ref={listRef}
            contentContainerStyle={styles.messageContent}
            data={messages}
            keyboardDismissMode="interactive"
            keyboardShouldPersistTaps="handled"
            keyExtractor={(message) => message.id}
            ListEmptyComponent={
              <View style={styles.welcome}>
                <View style={styles.aiAvatar}>
                  <Text style={styles.aiAvatarText}>✦</Text>
                </View>
                <Text style={styles.welcomeTitle}>
                  今天想了解猫咪的什么？
                </Text>
                <Text style={styles.welcomeText}>
                  选择一只猫，我会结合它的档案回答；也可以直接进行通用咨询。
                </Text>

                <View style={styles.selectorSection}>
                  <Text style={styles.selectorLabel}>
                    {conversationId ? '本次对话对象' : '选择对话对象'}
                  </Text>
                  {conversationId ? (
                    <View style={styles.lockedCat}>
                      <Text style={styles.lockedCatIcon}>🐾</Text>
                      <Text style={styles.lockedCatText}>
                        {conversation?.catName || '通用养猫咨询'}
                      </Text>
                    </View>
                  ) : (
                    <ScrollView
                      contentContainerStyle={styles.catChips}
                      horizontal
                      showsHorizontalScrollIndicator={false}>
                      <Pressable
                        onPress={() => setSelectedCatId(null)}
                        style={[
                          styles.catChip,
                          !selectedCatId && styles.catChipActive,
                        ]}>
                        <Text
                          style={[
                            styles.catChipText,
                            !selectedCatId && styles.catChipTextActive,
                          ]}>
                          通用问答
                        </Text>
                      </Pressable>
                      {cats.map((cat) => (
                        <Pressable
                          key={cat.id}
                          onPress={() => setSelectedCatId(cat.id)}
                          style={[
                            styles.catChip,
                            selectedCatId === cat.id &&
                              styles.catChipActive,
                          ]}>
                          <Text
                            style={[
                              styles.catChipText,
                              selectedCatId === cat.id &&
                                styles.catChipTextActive,
                            ]}>
                            {cat.name}
                          </Text>
                        </Pressable>
                      ))}
                    </ScrollView>
                  )}
                </View>

                <View style={styles.suggestions}>
                  {suggestions.map((suggestion) => (
                    <Pressable
                      key={suggestion}
                      onPress={() => void sendMessage(suggestion)}
                      style={({ pressed }) => [
                        styles.suggestion,
                        pressed && styles.suggestionPressed,
                      ]}>
                      <Text style={styles.suggestionText}>
                        {suggestion}
                      </Text>
                      <Text style={styles.suggestionArrow}>›</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            }
            ListFooterComponent={
              isSending ? (
                <View style={styles.typingBubble}>
                  <ActivityIndicator
                    color={CatColors.primary}
                    size="small"
                  />
                  <Text style={styles.typingText}>
                    PawCare 正在思考…
                  </Text>
                </View>
              ) : (
                <View style={styles.disclaimer}>
                  <Text style={styles.disclaimerText}>
                    AI 建议仅供日常护理参考，不能替代兽医诊断。
                  </Text>
                </View>
              )
            }
            onContentSizeChange={scrollToEnd}
            renderItem={({ item }) => (
              <View
                style={[
                  styles.messageRow,
                  item.role === 'user'
                    ? styles.userRow
                    : styles.assistantRow,
                ]}>
                {item.role === 'assistant' ? (
                  <View style={styles.messageAvatar}>
                    <Text style={styles.messageAvatarText}>✦</Text>
                  </View>
                ) : null}
                <View
                  style={[
                    styles.messageBubble,
                    item.role === 'user'
                      ? styles.userBubble
                      : styles.assistantBubble,
                    item.pending && styles.pendingBubble,
                  ]}>
                  <Text
                    style={[
                      styles.messageText,
                      item.role === 'user' && styles.userMessageText,
                    ]}>
                    {item.content}
                  </Text>
                  <Text
                    style={[
                      styles.messageTime,
                      item.role === 'user' && styles.userMessageTime,
                    ]}>
                    {item.pending
                      ? '发送中…'
                      : formatConversationTime(item.createdAt)}
                  </Text>
                </View>
              </View>
            )}
            showsVerticalScrollIndicator={false}
          />
        )}

        {error ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable onPress={() => setError(null)}>
              <Text style={styles.dismissError}>×</Text>
            </Pressable>
          </View>
        ) : null}

        <View style={styles.composer}>
          <TextInput
            editable={!isSending}
            maxLength={4000}
            multiline
            onChangeText={setInput}
            placeholder="问问 PawCare…"
            placeholderTextColor={CatColors.textMuted}
            selectionColor={CatColors.primary}
            style={styles.composerInput}
            value={input}
          />
          <Pressable
            accessibilityLabel="发送消息"
            disabled={!input.trim() || isSending}
            onPress={() => void sendMessage()}
            style={[
              styles.sendButton,
              (!input.trim() || isSending) && styles.sendButtonDisabled,
            ]}>
            {isSending ? (
              <ActivityIndicator color={CatColors.white} size="small" />
            ) : (
              <Text style={styles.sendButtonText}>↑</Text>
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: CatColors.background,
  },
  keyboardView: {
    flex: 1,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: CatColors.background,
  },
  loadingText: {
    color: CatColors.textMuted,
    fontSize: 13,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: CatColors.border,
    backgroundColor: CatColors.background,
  },
  topBarCopy: {
    flex: 1,
    gap: 1,
  },
  topBarTitle: {
    color: CatColors.text,
    fontSize: 17,
    fontWeight: '900',
  },
  topBarSubtitle: {
    color: CatColors.textMuted,
    fontSize: 10,
    fontWeight: '600',
  },
  topBarActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  smallButton: {
    minHeight: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 11,
    backgroundColor: CatColors.surface,
    borderWidth: 1,
    borderColor: CatColors.border,
  },
  smallButtonText: {
    color: CatColors.textMuted,
    fontSize: 11,
    fontWeight: '700',
  },
  newChatButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: CatColors.primary,
  },
  newChatText: {
    color: CatColors.white,
    fontSize: 24,
    lineHeight: 26,
  },
  messageContent: {
    flexGrow: 1,
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 18,
    gap: 14,
  },
  welcome: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 18,
    gap: 12,
  },
  aiAvatar: {
    width: 70,
    height: 70,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: CatColors.primary,
    marginBottom: 3,
    ...CatShadows.card,
  },
  aiAvatarText: {
    color: CatColors.white,
    fontSize: 34,
  },
  welcomeTitle: {
    color: CatColors.text,
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.7,
    textAlign: 'center',
  },
  welcomeText: {
    maxWidth: 310,
    color: CatColors.textMuted,
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
  },
  selectorSection: {
    alignSelf: 'stretch',
    gap: 9,
    marginTop: 10,
  },
  selectorLabel: {
    color: CatColors.textMuted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  catChips: {
    gap: 8,
    paddingRight: 16,
  },
  catChip: {
    minHeight: 40,
    paddingHorizontal: 15,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: CatColors.surface,
    borderWidth: 1,
    borderColor: CatColors.border,
  },
  catChipActive: {
    backgroundColor: CatColors.primary,
    borderColor: CatColors.primary,
  },
  catChipText: {
    color: CatColors.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  catChipTextActive: {
    color: CatColors.white,
  },
  lockedCat: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: CatColors.primarySoft,
  },
  lockedCatIcon: {
    fontSize: 15,
  },
  lockedCatText: {
    color: CatColors.primaryDark,
    fontSize: 13,
    fontWeight: '700',
  },
  suggestions: {
    alignSelf: 'stretch',
    gap: 8,
    marginTop: 8,
  },
  suggestion: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 16,
    borderRadius: 18,
    backgroundColor: CatColors.surface,
    borderWidth: 1,
    borderColor: CatColors.border,
  },
  suggestionPressed: {
    opacity: 0.72,
  },
  suggestionText: {
    flex: 1,
    color: CatColors.text,
    fontSize: 13,
    fontWeight: '600',
  },
  suggestionArrow: {
    color: CatColors.accent,
    fontSize: 24,
  },
  messageRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  assistantRow: {
    alignSelf: 'flex-start',
    maxWidth: '92%',
  },
  userRow: {
    alignSelf: 'flex-end',
    justifyContent: 'flex-end',
    maxWidth: '88%',
  },
  messageAvatar: {
    width: 28,
    height: 28,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: CatColors.primary,
  },
  messageAvatarText: {
    color: CatColors.white,
    fontSize: 14,
  },
  messageBubble: {
    flexShrink: 1,
    gap: 5,
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderRadius: 20,
  },
  assistantBubble: {
    backgroundColor: CatColors.surface,
    borderWidth: 1,
    borderColor: CatColors.border,
    borderBottomLeftRadius: 7,
  },
  userBubble: {
    backgroundColor: CatColors.primary,
    borderBottomRightRadius: 7,
  },
  pendingBubble: {
    opacity: 0.68,
  },
  messageText: {
    color: CatColors.text,
    fontSize: 15,
    lineHeight: 23,
  },
  userMessageText: {
    color: CatColors.white,
  },
  messageTime: {
    color: CatColors.textMuted,
    fontSize: 9,
    alignSelf: 'flex-end',
  },
  userMessageTime: {
    color: '#C6E0D9',
  },
  typingBubble: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 15,
    paddingVertical: 12,
    marginLeft: 36,
    borderRadius: 18,
    backgroundColor: CatColors.surface,
    borderWidth: 1,
    borderColor: CatColors.border,
  },
  typingText: {
    color: CatColors.textMuted,
    fontSize: 12,
  },
  disclaimer: {
    paddingTop: 8,
    paddingBottom: 2,
  },
  disclaimerText: {
    color: CatColors.textMuted,
    fontSize: 9,
    lineHeight: 15,
    textAlign: 'center',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 16,
    marginBottom: 8,
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: CatColors.dangerSoft,
  },
  errorText: {
    flex: 1,
    color: CatColors.danger,
    fontSize: 12,
    lineHeight: 18,
  },
  dismissError: {
    color: CatColors.danger,
    fontSize: 20,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 9,
    marginHorizontal: 14,
    marginBottom: 8,
    padding: 6,
    paddingLeft: 15,
    borderRadius: 24,
    backgroundColor: CatColors.surface,
    borderWidth: 1,
    borderColor: CatColors.border,
    ...CatShadows.card,
  },
  composerInput: {
    flex: 1,
    maxHeight: 112,
    minHeight: 42,
    paddingTop: 11,
    paddingBottom: 10,
    color: CatColors.text,
    fontSize: 15,
    lineHeight: 21,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: CatColors.accent,
  },
  sendButtonDisabled: {
    opacity: 0.4,
  },
  sendButtonText: {
    color: CatColors.white,
    fontSize: 24,
    lineHeight: 27,
    fontWeight: '800',
  },
});
