import {
  Redirect,
  router,
  useLocalSearchParams,
} from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { AppButton, StateCard } from '@/components/cat-ui';
import { HealthRecordForm } from '@/components/health/health-record-form';
import { CatColors } from '@/constants/cat-theme';
import { getFriendlyError } from '@/lib/api';
import {
  getHealthRecord,
  updateHealthRecord,
} from '@/lib/health-api';
import type { HealthRecord, HealthRecordInput } from '@/lib/types';
import { useAuth } from '@/providers/auth-provider';

export default function EditHealthRecordScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token, isLoading: isAuthLoading } = useAuth();
  const [record, setRecord] = useState<HealthRecord | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token || !id) {
      return;
    }

    let isActive = true;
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
  }, [id, token]);

  async function handleUpdate(input: HealthRecordInput) {
    if (!token || !record) {
      return;
    }
    await updateHealthRecord(token, record.id, input);
    router.replace({
      pathname: '/health/[id]',
      params: { id: record.id },
    });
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
  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={CatColors.primary} />
      </View>
    );
  }
  if (error || !record) {
    return (
      <View style={styles.stateContainer}>
        <StateCard
          action={
            <AppButton label="返回" onPress={() => router.back()} />
          }
          icon="📝"
          message={error || '没有找到这条健康记录'}
          title="无法编辑记录"
        />
      </View>
    );
  }

  return (
    <HealthRecordForm
      initialRecord={record}
      onBack={() => router.back()}
      onSubmit={handleUpdate}
    />
  );
}

const styles = {
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: CatColors.background,
  },
  stateContainer: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    backgroundColor: CatColors.background,
  },
} as const;
