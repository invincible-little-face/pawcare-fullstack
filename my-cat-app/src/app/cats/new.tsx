import { router } from 'expo-router';
import { useRef } from 'react';

import { CatForm } from '@/components/cats/cat-form';
import {
  createCat,
  updateCat,
  uploadCatAvatar,
} from '@/lib/cats-api';
import type { CatInput, PickedAvatar } from '@/lib/types';
import { useAuth } from '@/providers/auth-provider';

export default function NewCatScreen() {
  const { token } = useAuth();
  const createdCatId = useRef<string | null>(null);

  async function handleCreate(
    input: CatInput,
    avatar?: PickedAvatar,
  ) {
    if (!token) {
      router.replace('/login');
      return;
    }

    let catId = createdCatId.current;
    if (!catId) {
      const cat = await createCat(token, input);
      catId = cat.id;
      createdCatId.current = cat.id;
    } else {
      await updateCat(token, catId, input);
    }

    if (avatar) {
      await uploadCatAvatar(token, catId, avatar);
    }

    router.replace({
      pathname: '/cats/[id]',
      params: { id: catId },
    });
  }

  return (
    <CatForm
      eyebrow="NEW COMPANION"
      onBack={() => router.back()}
      onSubmit={handleCreate}
      submitLabel="保存猫咪档案"
      subtitle="只需要几个关键信息，以后随时可以补充。"
      title="认识一下新朋友"
    />
  );
}
