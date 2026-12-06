import {
  Redirect,
  router,
  useFocusEffect,
  useLocalSearchParams,
} from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  AppButton,
  BackButton,
  CatAvatar,
  StateCard,
} from '@/components/cat-ui';
import { HealthRecordCard } from '@/components/health/health-record-card';
import {
  CatColors,
  CatShadows,
} from '@/constants/cat-theme';
import { getFriendlyError } from '@/lib/api';
import { formatAge, formatSex } from '@/lib/cat-format';
import { deleteCat, getCat } from '@/lib/cats-api';
import { listHealthRecords } from '@/lib/health-api';
import type { Cat, HealthRecord } from '@/lib/types';
import { useAuth } from '@/providers/auth-provider';

export default function CatDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token, isLoading: isAuthLoading } = useAuth();
  const [cat, setCat] = useState<Cat | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [healthRecords, setHealthRecords] = useState<HealthRecord[]>([]);
  const [isHealthLoading, setIsHealthLoading] = useState(true);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useFocusEffect(
    useCallback(() => {
      if (!token || !id) {
        return;
      }

      let isActive = true;
      setIsLoading(true);
      setIsHealthLoading(true);
      setError(null);
      setHealthError(null);

      void Promise.allSettled([
        getCat(token, id),
        listHealthRecords(token, id),
      ])
        .then(([catResult, healthResult]) => {
          if (!isActive) {
            return;
          }
          if (catResult.status === 'fulfilled') {
            setCat(catResult.value);
          } else {
            setError(getFriendlyError(catResult.reason));
          }
          if (healthResult.status === 'fulfilled') {
            setHealthRecords(healthResult.value.items);
          } else {
            setHealthError(getFriendlyError(healthResult.reason));
          }
        })
        .finally(() => {
          if (isActive) {
            setIsLoading(false);
            setIsHealthLoading(false);
          }
        });

      return () => {
        isActive = false;
      };
    }, [id, reloadKey, token]),
  );

  function confirmDelete() {
    if (!cat || !token) {
      return;
    }

    Alert.alert(
      `删除${cat.name}的档案？`,
      '档案会被移出列表，已记录的数据将暂时保留在数据库中。',
      [
        { text: '取消', style: 'cancel' },
        {
          text: '删除',
          style: 'destructive',
          onPress: () => {
            setIsDeleting(true);
            void deleteCat(token, cat.id)
              .then(() => router.replace('/cats'))
              .catch((deleteError: unknown) => {
                Alert.alert('删除失败', getFriendlyError(deleteError));
              })
              .finally(() => setIsDeleting(false));
          },
        },
      ],
    );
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
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        <View style={styles.topBar}>
          <BackButton onPress={() => router.back()} />
          <Text style={styles.topBarLabel}>猫咪档案</Text>
          {cat ? (
            <Pressable
              onPress={() =>
                router.push({
                  pathname: '/cats/[id]/edit',
                  params: { id: cat.id },
                })
              }
              style={styles.editButton}>
              <Text style={styles.editText}>编辑</Text>
            </Pressable>
          ) : (
            <View style={styles.topBarSpacer} />
          )}
        </View>

        {isLoading && !cat ? (
          <View style={styles.loadingBlock}>
            <ActivityIndicator color={CatColors.primary} />
            <Text style={styles.loadingText}>正在翻开猫咪档案…</Text>
          </View>
        ) : error && !cat ? (
          <StateCard
            action={
              <AppButton
                label="重新加载"
                onPress={() => setReloadKey((value) => value + 1)}
              />
            }
            icon="🙀"
            message={error}
            title="暂时没拿到档案"
          />
        ) : cat ? (
          <>
            <View style={styles.heroCard}>
              <View style={styles.heroTop}>
                <CatAvatar
                  imageUrl={cat.avatarUrl}
                  name={cat.name}
                  size={104}
                />
                <View style={styles.heroCopy}>
                  <Text style={styles.name}>{cat.name}</Text>
                  <Text style={styles.breed}>
                    {cat.breed || '品种暂未记录'}
                  </Text>
                  <View style={styles.badgeRow}>
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>
                        {formatSex(cat.sex)}
                      </Text>
                    </View>
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>
                        {cat.isNeutered ? '已绝育' : '未绝育'}
                      </Text>
                    </View>
                  </View>
                </View>
              </View>

              <View style={styles.heroDivider} />

              <View style={styles.statRow}>
                <View style={styles.stat}>
                  <Text style={styles.statValue}>
                    {formatAge(cat.birthDate)}
                  </Text>
                  <Text style={styles.statLabel}>年龄</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.stat}>
                  <Text style={styles.statValue}>
                    {cat.birthDate || '未记录'}
                  </Text>
                  <Text style={styles.statLabel}>生日</Text>
                </View>
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>关于 {cat.name}</Text>
              <View style={styles.noteCard}>
                <Text
                  style={[
                    styles.noteText,
                    !cat.notes && styles.emptyNote,
                  ]}>
                  {cat.notes || '还没有写下关于猫咪的备注。'}
                </Text>
              </View>
            </View>

            <View style={styles.section}>
              <View style={styles.sectionHeading}>
                <View>
                  <Text style={styles.sectionTitle}>健康时间线</Text>
                  <Text style={styles.sectionSubtitle}>
                    疫苗、看病和日常变化
                  </Text>
                </View>
                <Pressable
                  onPress={() =>
                    router.push({
                      pathname: '/cats/[id]/health/new',
                      params: { id: cat.id },
                    })
                  }
                  style={styles.addHealthButton}>
                  <Text style={styles.addHealthText}>＋ 添加</Text>
                </Pressable>
              </View>

              {isHealthLoading ? (
                <View style={styles.healthLoading}>
                  <ActivityIndicator color={CatColors.primary} />
                </View>
              ) : healthError ? (
                <View style={styles.healthErrorCard}>
                  <Text style={styles.healthErrorText}>
                    {healthError}
                  </Text>
                  <Pressable
                    onPress={() => setReloadKey((value) => value + 1)}>
                    <Text style={styles.healthRetryText}>重试</Text>
                  </Pressable>
                </View>
              ) : healthRecords.length ? (
                <View style={styles.timelineList}>
                  {healthRecords.map((record) => (
                    <HealthRecordCard
                      key={record.id}
                      record={record}
                      onPress={() =>
                        router.push({
                          pathname: '/health/[id]',
                          params: { id: record.id },
                        })
                      }
                    />
                  ))}
                </View>
              ) : (
                <View style={styles.healthEmpty}>
                  <Text style={styles.healthEmptyIcon}>🩺</Text>
                  <Text style={styles.healthEmptyTitle}>
                    还没有健康记录
                  </Text>
                  <Text style={styles.healthEmptyText}>
                    从疫苗、看病或一次体重变化开始记录。
                  </Text>
                  <Pressable
                    onPress={() =>
                      router.push({
                        pathname: '/cats/[id]/health/new',
                        params: { id: cat.id },
                      })
                    }
                    style={styles.healthEmptyButton}>
                    <Text style={styles.healthEmptyButtonText}>
                      添加第一条记录
                    </Text>
                  </Pressable>
                </View>
              )}
            </View>

            <View style={styles.actions}>
              <AppButton
                label={`问问 AI 关于${cat.name}的事`}
                onPress={() =>
                  router.push({
                    pathname: '/ai',
                    params: { catId: cat.id },
                  })
                }
              />
              <AppButton
                label="编辑档案"
                onPress={() =>
                  router.push({
                    pathname: '/cats/[id]/edit',
                    params: { id: cat.id },
                  })
                }
                variant="secondary"
              />
              <AppButton
                label="删除档案"
                loading={isDeleting}
                onPress={confirmDelete}
                variant="danger"
              />
            </View>
          </>
        ) : null}
      </ScrollView>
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
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 36,
    gap: 24,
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
  topBarSpacer: {
    width: 54,
  },
  editButton: {
    minWidth: 54,
    minHeight: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: CatColors.primarySoft,
  },
  editText: {
    color: CatColors.primaryDark,
    fontSize: 13,
    fontWeight: '800',
  },
  loadingBlock: {
    alignItems: 'center',
    gap: 12,
    paddingVertical: 80,
  },
  loadingText: {
    color: CatColors.textMuted,
    fontSize: 13,
  },
  heroCard: {
    padding: 22,
    borderRadius: 30,
    backgroundColor: CatColors.primary,
    gap: 20,
    ...CatShadows.card,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
  },
  heroCopy: {
    flex: 1,
    gap: 5,
  },
  name: {
    color: CatColors.white,
    fontSize: 32,
    lineHeight: 37,
    fontWeight: '900',
    letterSpacing: -1.2,
  },
  breed: {
    color: '#C6E0D9',
    fontSize: 13,
    fontWeight: '600',
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginTop: 6,
  },
  badge: {
    borderRadius: 9,
    paddingHorizontal: 9,
    paddingVertical: 5,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  badgeText: {
    color: CatColors.white,
    fontSize: 10,
    fontWeight: '700',
  },
  heroDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  stat: {
    flex: 1,
    gap: 4,
  },
  statValue: {
    color: CatColors.white,
    fontSize: 14,
    fontWeight: '800',
  },
  statLabel: {
    color: '#C6E0D9',
    fontSize: 10,
  },
  statDivider: {
    width: 1,
    marginHorizontal: 18,
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  section: {
    gap: 12,
  },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    color: CatColors.text,
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  sectionSubtitle: {
    color: CatColors.textMuted,
    fontSize: 11,
    marginTop: 3,
  },
  noteCard: {
    padding: 18,
    borderRadius: 22,
    backgroundColor: CatColors.surface,
    borderWidth: 1,
    borderColor: CatColors.border,
  },
  noteText: {
    color: CatColors.text,
    fontSize: 15,
    lineHeight: 24,
  },
  emptyNote: {
    color: CatColors.textMuted,
    fontStyle: 'italic',
  },
  addHealthButton: {
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: CatColors.primarySoft,
  },
  addHealthText: {
    color: CatColors.primaryDark,
    fontSize: 11,
    fontWeight: '800',
  },
  healthLoading: {
    alignItems: 'center',
    paddingVertical: 28,
  },
  healthErrorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    padding: 14,
    borderRadius: 16,
    backgroundColor: CatColors.dangerSoft,
  },
  healthErrorText: {
    flex: 1,
    color: CatColors.danger,
    fontSize: 12,
  },
  healthRetryText: {
    color: CatColors.danger,
    fontSize: 12,
    fontWeight: '800',
  },
  timelineList: {
    gap: 9,
  },
  healthEmpty: {
    alignItems: 'center',
    gap: 7,
    padding: 24,
    borderRadius: 23,
    backgroundColor: CatColors.surface,
    borderWidth: 1,
    borderColor: CatColors.border,
  },
  healthEmptyIcon: {
    fontSize: 34,
  },
  healthEmptyTitle: {
    color: CatColors.text,
    fontSize: 16,
    fontWeight: '800',
  },
  healthEmptyText: {
    color: CatColors.textMuted,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
  healthEmptyButton: {
    marginTop: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: CatColors.primary,
  },
  healthEmptyButtonText: {
    color: CatColors.white,
    fontSize: 11,
    fontWeight: '800',
  },
  actions: {
    gap: 10,
  },
});
