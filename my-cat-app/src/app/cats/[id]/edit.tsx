import {
  Redirect,
  router,
  useLocalSearchParams,
} from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { CatForm } from '@/components/cats/cat-form';
import { AppButton, StateCard } from '@/components/cat-ui';
import { CatColors } from '@/constants/cat-theme';
import { getFriendlyError } from '@/lib/api';
import {
  getCat,
  updateCat,
  uploadCatAvatar,
} from '@/lib/cats-api';
import type {
  Cat,
  CatInput,
  PickedAvatar,
} from '@/lib/types';
import { useAuth } from '@/providers/auth-provider';

export default function EditCatScreen() {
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
    setError(null);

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

  async function handleUpdate(
    input: CatInput,
    avatar?: PickedAvatar,
  ) {
    if (!token || !cat) {
      return;
    }

    await updateCat(token, cat.id, input);
    if (avatar) {
      await uploadCatAvatar(token, cat.id, avatar);
    }
    router.replace({
      pathname: '/cats/[id]',
      params: { id: cat.id },
    });
  }

  if (isAuthLoading) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: CatColors.background,
        }}>
        <ActivityIndicator color={CatColors.primary} />
      </View>
    );
  }
  if (!token) {
    return <Redirect href="/login" />;
  }

  if (isLoading) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: CatColors.background,
        }}>
        <ActivityIndicator color={CatColors.primary} />
      </View>
    );
  }

  if (error || !cat) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          padding: 24,
          backgroundColor: CatColors.background,
        }}>
        <StateCard
          action={
            <AppButton label="返回" onPress={() => router.back()} />
          }
          icon="📝"
          message={error || '没有找到这只猫咪'}
          title="无法编辑档案"
        />
      </View>
    );
  }

  return (
    <CatForm
      eyebrow="UPDATE PROFILE"
      initialCat={cat}
      onBack={() => router.back()}
      onSubmit={handleUpdate}
      submitLabel="保存修改"
      subtitle="更新后的资料会立即同步到猫咪列表。"
      title={`编辑 ${cat.name}`}
    />
  );
}
