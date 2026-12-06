import { router, useFocusEffect, Redirect } from 'expo-router';
import {
  useCallback,
  useState,
} from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CatCard } from '@/components/cats/cat-card';
import {
  AppButton,
  ScreenTitle,
  StateCard,
} from '@/components/cat-ui';
import {
  CatColors,
  CatShadows,
} from '@/constants/cat-theme';
import { listCats } from '@/lib/cats-api';
import { getFriendlyError } from '@/lib/api';
import type { Cat } from '@/lib/types';
import { useAuth } from '@/providers/auth-provider';

export default function CatsScreen() {
  const { token, user, isLoading: isAuthLoading, logout } = useAuth();
  const [cats, setCats] = useState<Cat[]>([]);
  const [total, setTotal] = useState(0);
  const [query, setQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!token) {
        return;
      }

      const controller = new AbortController();
      const timer = setTimeout(
        () => {
          setIsLoading(true);
          setError(null);

          void listCats(token, {
            q: query.trim() || undefined,
            signal: controller.signal,
          })
            .then((response) => {
              setCats(response.items);
              setTotal(response.total);
            })
            .catch((loadError: unknown) => {
              if (
                loadError instanceof Error &&
                loadError.name === 'AbortError'
              ) {
                return;
              }
              setError(getFriendlyError(loadError));
            })
            .finally(() => setIsLoading(false));
        },
        query ? 280 : 0,
      );

      return () => {
        clearTimeout(timer);
        controller.abort();
      };
    }, [query, token]),
  );

  async function handleRefresh() {
    if (!token) {
      return;
    }

    setIsRefreshing(true);
    setError(null);
    try {
      const response = await listCats(token, {
        q: query.trim() || undefined,
      });
      setCats(response.items);
      setTotal(response.total);
    } catch (refreshError) {
      setError(getFriendlyError(refreshError));
    } finally {
      setIsRefreshing(false);
    }
  }

  async function handleLogout() {
    await logout();
    router.replace('/login');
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
        data={cats}
        keyExtractor={(cat) => cat.id}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          isLoading ? (
            <View style={styles.loadingBlock}>
              <ActivityIndicator color={CatColors.primary} />
              <Text style={styles.loadingText}>正在接猫咪回家…</Text>
            </View>
          ) : (
            <StateCard
              action={
                <AppButton
                  label="添加第一只猫"
                  onPress={() => router.push('/cats/new')}
                />
              }
              icon="🐱"
              message={
                query
                  ? '换个名字试试，或者清空搜索条件。'
                  : '创建猫咪档案后，就可以开始记录健康日常。'
              }
              title={query ? '没有找到猫咪' : '还没有猫咪档案'}
            />
          )
        }
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.topRow}>
              <View style={styles.brand}>
                <View style={styles.brandIcon}>
                  <Text style={styles.brandIconText}>🐾</Text>
                </View>
                <View>
                  <Text style={styles.brandName}>PawCare</Text>
                  <Text style={styles.greeting}>
                    {user?.displayName || '今天也要照顾好猫咪'}
                  </Text>
                </View>
              </View>
              <Pressable
                accessibilityRole="button"
                hitSlop={8}
                onPress={() => void handleLogout()}
                style={styles.logoutButton}>
                <Text style={styles.logoutText}>退出</Text>
              </Pressable>
            </View>

            <ScreenTitle
              eyebrow="MY CAT FAMILY"
              subtitle="把每一次变化，变成更安心的陪伴。"
              title="我的猫咪"
            />

            <View style={styles.summaryCard}>
              <View style={styles.summaryCopy}>
                <Text style={styles.summaryEyebrow}>家庭成员</Text>
                <Text style={styles.summaryNumber}>
                  {total}
                  <Text style={styles.summaryUnit}> 只猫</Text>
                </Text>
                <Text style={styles.summaryHint}>
                  {total
                    ? '点击猫咪可以查看完整档案'
                    : '从建立第一份档案开始'}
                </Text>
              </View>
              <View style={styles.summaryPaw}>
                <Text style={styles.summaryEmoji}>🐈</Text>
              </View>
            </View>

            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/ai')}
              style={({ pressed }) => [
                styles.aiEntry,
                pressed && styles.aiEntryPressed,
              ]}>
              <View style={styles.aiIcon}>
                <Text style={styles.aiIconText}>✦</Text>
              </View>
              <View style={styles.aiCopy}>
                <Text style={styles.aiTitle}>问问 PawCare AI</Text>
                <Text style={styles.aiText}>
                  结合猫咪档案，聊聊今天的健康观察
                </Text>
              </View>
              <Text style={styles.aiArrow}>›</Text>
            </Pressable>

            <View style={styles.searchBar}>
              <Text style={styles.searchIcon}>⌕</Text>
              <TextInput
                autoCorrect={false}
                onChangeText={setQuery}
                placeholder="搜索猫咪名字"
                placeholderTextColor={CatColors.textMuted}
                returnKeyType="search"
                style={styles.searchInput}
                value={query}
              />
              {isLoading ? (
                <ActivityIndicator
                  color={CatColors.primary}
                  size="small"
                />
              ) : query ? (
                <Pressable
                  accessibilityLabel="清空搜索"
                  hitSlop={8}
                  onPress={() => setQuery('')}>
                  <Text style={styles.clearSearch}>×</Text>
                </Pressable>
              ) : null}
            </View>

            {error ? (
              <View style={styles.errorBanner}>
                <Text style={styles.errorText}>{error}</Text>
                <Pressable onPress={() => void handleRefresh()}>
                  <Text style={styles.retryText}>重试</Text>
                </Pressable>
              </View>
            ) : null}

            {cats.length > 0 ? (
              <Text style={styles.sectionLabel}>猫咪档案</Text>
            ) : null}
          </View>
        }
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            tintColor={CatColors.primary}
            onRefresh={() => void handleRefresh()}
          />
        }
        renderItem={({ item }) => (
          <CatCard
            cat={item}
            onPress={() =>
              router.push({
                pathname: '/cats/[id]',
                params: { id: item.id },
              })
            }
          />
        )}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        showsVerticalScrollIndicator={false}
      />

      <Pressable
        accessibilityLabel="添加猫咪"
        accessibilityRole="button"
        onPress={() => router.push('/cats/new')}
        style={({ pressed }) => [
          styles.addButton,
          pressed && styles.addButtonPressed,
        ]}>
        <Text style={styles.addButtonText}>＋</Text>
      </Pressable>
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
    paddingTop: 12,
    paddingBottom: 120,
    gap: 12,
  },
  header: {
    gap: 20,
    marginBottom: 4,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandIcon: {
    width: 42,
    height: 42,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: CatColors.primary,
  },
  brandIconText: {
    fontSize: 20,
  },
  brandName: {
    color: CatColors.text,
    fontSize: 16,
    fontWeight: '900',
  },
  greeting: {
    color: CatColors.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  logoutButton: {
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: CatColors.surface,
    borderWidth: 1,
    borderColor: CatColors.border,
  },
  logoutText: {
    color: CatColors.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  summaryCard: {
    minHeight: 152,
    borderRadius: 28,
    padding: 22,
    backgroundColor: CatColors.primary,
    flexDirection: 'row',
    overflow: 'hidden',
    ...CatShadows.card,
  },
  summaryCopy: {
    flex: 1,
    justifyContent: 'space-between',
  },
  summaryEyebrow: {
    color: '#C6E0D9',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  summaryNumber: {
    color: CatColors.white,
    fontSize: 44,
    lineHeight: 50,
    fontWeight: '900',
    letterSpacing: -2,
  },
  summaryUnit: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0,
  },
  summaryHint: {
    color: '#DCEBE5',
    fontSize: 12,
  },
  summaryPaw: {
    width: 92,
    height: 92,
    alignSelf: 'center',
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.13)',
    transform: [{ rotate: '6deg' }],
  },
  summaryEmoji: {
    fontSize: 53,
  },
  aiEntry: {
    minHeight: 82,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 22,
    backgroundColor: CatColors.accentSoft,
    borderWidth: 1,
    borderColor: '#F1D3C3',
  },
  aiEntryPressed: {
    opacity: 0.76,
  },
  aiIcon: {
    width: 48,
    height: 48,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: CatColors.accent,
  },
  aiIconText: {
    color: CatColors.white,
    fontSize: 25,
  },
  aiCopy: {
    flex: 1,
    gap: 4,
  },
  aiTitle: {
    color: CatColors.text,
    fontSize: 15,
    fontWeight: '800',
  },
  aiText: {
    color: CatColors.textMuted,
    fontSize: 11,
    lineHeight: 17,
  },
  aiArrow: {
    color: CatColors.accent,
    fontSize: 28,
  },
  searchBar: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    borderRadius: 18,
    backgroundColor: CatColors.surface,
    borderWidth: 1,
    borderColor: CatColors.border,
  },
  searchIcon: {
    color: CatColors.primary,
    fontSize: 25,
    lineHeight: 26,
  },
  searchInput: {
    flex: 1,
    color: CatColors.text,
    fontSize: 15,
    paddingVertical: 12,
  },
  clearSearch: {
    color: CatColors.textMuted,
    fontSize: 25,
    lineHeight: 27,
  },
  sectionLabel: {
    color: CatColors.textMuted,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginTop: 2,
  },
  separator: {
    height: 12,
  },
  loadingBlock: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: 40,
  },
  loadingText: {
    color: CatColors.textMuted,
    fontSize: 13,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    padding: 13,
    borderRadius: 15,
    backgroundColor: CatColors.dangerSoft,
  },
  errorText: {
    flex: 1,
    color: CatColors.danger,
    fontSize: 12,
    lineHeight: 18,
  },
  retryText: {
    color: CatColors.danger,
    fontSize: 12,
    fontWeight: '800',
  },
  addButton: {
    position: 'absolute',
    right: 22,
    bottom: 26,
    width: 62,
    height: 62,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: CatColors.accent,
    ...CatShadows.card,
  },
  addButtonPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.96 }],
  },
  addButtonText: {
    color: CatColors.white,
    fontSize: 36,
    lineHeight: 38,
    marginTop: -2,
  },
});
