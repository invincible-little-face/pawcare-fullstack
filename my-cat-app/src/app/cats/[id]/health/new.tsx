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
import { getCat } from '@/lib/cats-api';
import { createHealthRecord } from '@/lib/health-api';
import type { Cat, HealthRecordInput } from '@/lib/types';
import { useAuth } from '@/providers/auth-provider';

export default function NewHealthRecordScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token, isLoading: isAuthLoading } = useAuth();
  const [cat, setCat] = useState<Cat | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token || !id) {
      return;
    }

    let isActive = true;
    void getCat(token, id)
      .then((response) => {
        if (isActive) {
          setCat(response);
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

  async function handleCreate(input: HealthRecordInput) {
    if (!token || !id) {
      return;
    }
    const record = await createHealthRecord(token, id, input);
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
  if (error || !cat) {
    return (
      <View style={styles.stateContainer}>
        <StateCard
          action={
            <AppButton label="返回" onPress={() => router.back()} />
          }
          icon="⚕️"
          message={error || '没有找到这只猫咪'}
          title="无法添加记录"
        />
      </View>
    );
  }

  return (
    <HealthRecordForm
      catName={cat.name}
      onBack={() => router.back()}
      onSubmit={handleCreate}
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
