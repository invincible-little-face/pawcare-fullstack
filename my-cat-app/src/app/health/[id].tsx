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
  StateCard,
} from '@/components/cat-ui';
import { CatColors } from '@/constants/cat-theme';
import { getFriendlyError } from '@/lib/api';
import {
  formatHealthDate,
  healthTypeMeta,
} from '@/lib/health-format';
import {
  deleteHealthRecord,
  getHealthRecord,
} from '@/lib/health-api';
import type {
  HealthRecord,
  HealthRecordDetails,
} from '@/lib/types';
import { useAuth } from '@/providers/auth-provider';

function detailRows(record: HealthRecord) {
  const details: HealthRecordDetails = record.details;
  const rows: Array<{ label: string; value: string }> = [];
  const add = (label: string, value: unknown) => {
    if (typeof value === 'string' && value.trim()) {
      rows.push({ label, value });
    }
  };

  if (record.recordType === 'visit') {
    add('医院', details.hospital);
    if (Array.isArray(details.symptoms) && details.symptoms.length) {
      rows.push({
        label: '症状',
        value: details.symptoms.join('、'),
      });
    }
    add('诊断', details.diagnosis);
    add('治疗', details.treatment);
    add('用药', details.medication);
    add('复诊日期', details.followUpOn);
  } else if (record.recordType === 'vaccination') {
    add('疫苗', details.vaccineName);
    add(
      '针次',
      typeof details.doseNumber === 'number'
        ? `第 ${details.doseNumber} 针`
        : undefined,
    );
    add('批次号', details.batchNumber);
    add('医院', details.hospital);
  } else if (record.recordType === 'weight') {
    add(
      '体重',
      record.weightKg ? `${record.weightKg} kg` : undefined,
    );
  } else if (record.recordType === 'deworming') {
    add('驱虫产品', details.productName);
    add('医院或机构', details.hospital);
  } else if (record.recordType === 'medication') {
    add('药品', details.medicationName);
    add('剂量', details.dosage);
    add('频次', details.frequency);
  } else {
    add('内容', details.description);
  }

  if (record.nextDueOn) {
    rows.push({
      label: '下次日期',
      value: formatHealthDate(record.nextDueOn),
    });
  }

  return rows;
}

export default function HealthRecordDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token, isLoading: isAuthLoading } = useAuth();
  const [record, setRecord] = useState<HealthRecord | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useFocusEffect(
    useCallback(() => {
      if (!token || !id) {
        return;
      }

      let isActive = true;
      setIsLoading(true);
      setError(null);
      void getHealthRecord(token, id)
        .then((response) => {
          if (isActive) {
            setRecord(response);
          }
        })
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
    }, [id, reloadKey, token]),
  );

  function confirmDelete() {
    if (!record || !token) {
      return;
    }
    Alert.alert('删除这条健康记录？', '删除后无法恢复。', [
      { text: '取消', style: 'cancel' },
      {
        text: '删除',
        style: 'destructive',
        onPress: () => {
          setIsDeleting(true);
          void deleteHealthRecord(token, record.id)
            .then(() =>
              router.replace({
                pathname: '/cats/[id]',
                params: { id: record.catId },
              }),
            )
            .catch((deleteError: unknown) => {
              Alert.alert(
                '删除失败',
                getFriendlyError(deleteError),
              );
            })
            .finally(() => setIsDeleting(false));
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

  const meta = record ? healthTypeMeta[record.recordType] : null;
  const rows = record ? detailRows(record) : [];

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        <View style={styles.topBar}>
          <BackButton onPress={() => router.back()} />
          <Text style={styles.topBarLabel}>健康记录</Text>
          {record ? (
            <Pressable
              onPress={() =>
                router.push({
                  pathname: '/health/edit/[id]',
                  params: { id: record.id },
                })
              }
              style={styles.editButton}>
              <Text style={styles.editText}>编辑</Text>
            </Pressable>
          ) : (
            <View style={styles.topBarSpacer} />
          )}
        </View>

        {isLoading && !record ? (
          <View style={styles.loadingBlock}>
            <ActivityIndicator color={CatColors.primary} />
          </View>
        ) : error && !record ? (
          <StateCard
            action={
              <AppButton
                label="重新加载"
                onPress={() => setReloadKey((value) => value + 1)}
              />
            }
            icon="🩺"
            message={error}
            title="无法读取记录"
          />
        ) : record && meta ? (
          <>
            <View
              style={[
                styles.hero,
                { backgroundColor: meta.softColor },
              ]}>
              <View
                style={[
                  styles.heroIcon,
                  { backgroundColor: meta.color },
                ]}>
                <Text style={styles.heroIconText}>{meta.icon}</Text>
              </View>
              <Text style={[styles.typeLabel, { color: meta.color }]}>
                {meta.label}
              </Text>
              <Text style={styles.title}>{record.title}</Text>
              <Text style={styles.date}>
                {formatHealthDate(record.recordedOn)}
              </Text>
            </View>

            {rows.length ? (
              <View style={styles.detailCard}>
                {rows.map((row, index) => (
                  <View
                    key={`${row.label}-${index}`}
                    style={[
                      styles.detailRow,
                      index < rows.length - 1 &&
                        styles.detailRowBorder,
                    ]}>
                    <Text style={styles.detailLabel}>{row.label}</Text>
                    <Text style={styles.detailValue}>{row.value}</Text>
                  </View>
                ))}
              </View>
            ) : null}

            {record.notes ? (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>备注</Text>
                <View style={styles.noteCard}>
                  <Text style={styles.noteText}>{record.notes}</Text>
                </View>
              </View>
            ) : null}

            <View style={styles.actions}>
              <AppButton
                label="编辑记录"
                onPress={() =>
                  router.push({
                    pathname: '/health/edit/[id]',
                    params: { id: record.id },
                  })
                }
                variant="secondary"
              />
              <AppButton
                label="删除记录"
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
    gap: 22,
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
    paddingVertical: 80,
  },
  hero: {
    alignItems: 'center',
    gap: 8,
    padding: 26,
    borderRadius: 28,
  },
  heroIcon: {
    width: 68,
    height: 68,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 5,
  },
  heroIconText: {
    fontSize: 31,
  },
  typeLabel: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
  },
  title: {
    color: CatColors.text,
    fontSize: 27,
    lineHeight: 33,
    fontWeight: '900',
    letterSpacing: -0.9,
    textAlign: 'center',
  },
  date: {
    color: CatColors.textMuted,
    fontSize: 12,
  },
  detailCard: {
    paddingHorizontal: 18,
    borderRadius: 23,
    backgroundColor: CatColors.surface,
    borderWidth: 1,
    borderColor: CatColors.border,
  },
  detailRow: {
    gap: 6,
    paddingVertical: 15,
  },
  detailRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: CatColors.border,
  },
  detailLabel: {
    color: CatColors.textMuted,
    fontSize: 10,
    fontWeight: '700',
  },
  detailValue: {
    color: CatColors.text,
    fontSize: 15,
    lineHeight: 23,
  },
  section: {
    gap: 10,
  },
  sectionTitle: {
    color: CatColors.text,
    fontSize: 17,
    fontWeight: '800',
  },
  noteCard: {
    padding: 17,
    borderRadius: 20,
    backgroundColor: CatColors.surface,
    borderWidth: 1,
    borderColor: CatColors.border,
  },
  noteText: {
    color: CatColors.text,
    fontSize: 14,
    lineHeight: 23,
  },
  actions: {
    gap: 10,
  },
});
