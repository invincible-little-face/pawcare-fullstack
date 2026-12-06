import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  AppButton,
  BackButton,
  CatAvatar,
  FormField,
  ScreenTitle
} from '@/components/cat-ui';
import { CatColors } from '@/constants/cat-theme';
import { getFriendlyError } from '@/lib/api';
import type {
  Cat,
  CatInput,
  CatSex,
  PickedAvatar,
} from '@/lib/types';

const sexOptions: Array<{ value: CatSex; label: string }> = [
  { value: 'female', label: '女孩' },
  { value: 'male', label: '男孩' },
  { value: 'unknown', label: '不确定' },
];

type CatFormProps = {
  initialCat?: Cat;
  eyebrow: string;
  title: string;
  subtitle: string;
  submitLabel: string;
  onBack: () => void;
  onSubmit: (
    input: CatInput,
    avatar?: PickedAvatar,
  ) => Promise<void>;
};

function normalizeDate(value: string): string | null {
  const cleanValue = value.trim();
  if (!cleanValue) {
    return null;
  }

  // 1. 校验格式并提取年、月、日
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(cleanValue);
  if (!match) {
    throw new Error('生日格式应为 YYYY-MM-DD，例如 2023-04-12');
  }

  const year = parseInt(match[1], 10);
  const month = parseInt(match[2], 10);
  const day = parseInt(match[3], 10);

  // 2. 基础数值校验
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    throw new Error('生日不是一个有效日期');
  }

  // 3. 校验大小月和闰年（核心逻辑）
  // new Date(year, month, 0) 会返回该年该月的最后一天
  const daysInMonth = new Date(year, month, 0).getDate();
  if (day > daysInMonth) {
    throw new Error('生日不是一个有效日期');
  }

  return cleanValue;
}

export function CatForm({
  initialCat,
  eyebrow,
  title,
  subtitle,
  submitLabel,
  onBack,
  onSubmit,
}: CatFormProps) {
  const [name, setName] = useState('');
  const [sex, setSex] = useState<CatSex>('unknown');
  const [birthDate, setBirthDate] = useState('');
  const [breed, setBreed] = useState('');
  const [isNeutered, setIsNeutered] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState('');
  const [selectedAvatar, setSelectedAvatar] =
    useState<PickedAvatar | null>(null);
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setName(initialCat?.name ?? '');
    setSex(initialCat?.sex ?? 'unknown');
    setBirthDate(initialCat?.birthDate ?? '');
    setBreed(initialCat?.breed ?? '');
    setIsNeutered(initialCat?.isNeutered ?? false);
    setAvatarUrl(initialCat?.avatarUrl ?? '');
    setNotes(initialCat?.notes ?? '');
  }, [initialCat]);

  async function handleSubmit() {
    const cleanName = name.trim();
    if (!cleanName) {
      setError('请给猫咪起一个名字');
      return;
    }

    let parsedBirthDate: string | null;
    try {
      parsedBirthDate = normalizeDate(birthDate);
    } catch (dateError) {
      setError(
        dateError instanceof Error
          ? dateError.message
          : '生日格式不正确',
      );
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      await onSubmit(
        {
          name: cleanName,
          sex,
          birthDate: parsedBirthDate,
          breed: breed.trim() || null,
          isNeutered,
          avatarUrl: avatarUrl.trim() || null,
          notes: notes.trim() || null,
        },
        selectedAvatar ?? undefined,
      );
    } catch (submitError) {
      setError(getFriendlyError(submitError));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function pickAvatar() {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          '需要相册权限',
          '请在系统设置中允许 PawCare 访问相册。',
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
      });
      if (result.canceled) {
        return;
      }

      const asset = result.assets[0];
      setSelectedAvatar({
        uri: asset.uri,
        fileName: asset.fileName,
        mimeType: asset.mimeType,
      });
    } catch {
      Alert.alert('无法选择照片', '请稍后重试。');
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardView}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.topBar}>
            <BackButton onPress={onBack} />
            <Text style={styles.topBarLabel}>猫咪档案</Text>
            <View style={styles.topBarSpacer} />
          </View>

          <ScreenTitle
            eyebrow={eyebrow}
            subtitle={subtitle}
            title={title}
          />

          <View style={styles.avatarSection}>
            <CatAvatar
              imageUrl={selectedAvatar?.uri || avatarUrl || null}
              name={name || '猫咪'}
              size={88}
            />
            <View style={styles.avatarCopy}>
              <Text style={styles.avatarTitle}>
                {name || '还未命名的小猫'}
              </Text>
              <Text style={styles.avatarHint}>
                方形照片显示效果更好
              </Text>
              <Pressable
                onPress={() => void pickAvatar()}
                style={styles.avatarButton}>
                <Text style={styles.avatarButtonText}>
                  {selectedAvatar ? '重新选择照片' : '从相册选择头像'}
                </Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.formCard}>
            <FormField
              autoCapitalize="words"
              label="猫咪名字 *"
              maxLength={50}
              onChangeText={setName}
              placeholder="例如：咪咪"
              value={name}
            />

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>性别</Text>
              <View style={styles.sexRow}>
                {sexOptions.map((option) => (
                  <Pressable
                    key={option.value}
                    onPress={() => setSex(option.value)}
                    style={[
                      styles.sexButton,
                      sex === option.value && styles.sexButtonActive,
                    ]}>
                    <Text
                      style={[
                        styles.sexText,
                        sex === option.value && styles.sexTextActive,
                      ]}>
                      {option.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <FormField
              hint="可留空；格式：2023-04-12"
              keyboardType="numbers-and-punctuation"
              label="生日"
              maxLength={10}
              onChangeText={setBirthDate}
              placeholder="YYYY-MM-DD"
              value={birthDate}
            />

            <FormField
              autoCapitalize="words"
              label="品种"
              maxLength={80}
              onChangeText={setBreed}
              placeholder="例如：中华田园猫"
              value={breed}
            />

            <View style={styles.switchRow}>
              <View style={styles.switchCopy}>
                <Text style={styles.fieldLabel}>已经绝育</Text>
                <Text style={styles.switchHint}>
                  绝育情况会影响部分健康建议
                </Text>
              </View>
              <Switch
                ios_backgroundColor={CatColors.surfaceMuted}
                onValueChange={setIsNeutered}
                thumbColor={CatColors.white}
                trackColor={{
                  false: CatColors.surfaceMuted,
                  true: CatColors.primary,
                }}
                value={isNeutered}
              />
            </View>

            <FormField
              label="备注"
              maxLength={2000}
              multiline
              onChangeText={setNotes}
              placeholder="性格、习惯、过敏信息，或任何想记住的事情"
              value={notes}
            />

            {error ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <AppButton
              label={submitLabel}
              loading={isSubmitting}
              onPress={() => void handleSubmit()}
            />
          </View>
        </ScrollView>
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
  content: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 40,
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
    width: 42,
  },
  avatarSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    padding: 18,
    borderRadius: 24,
    backgroundColor: CatColors.accentSoft,
  },
  avatarCopy: {
    flex: 1,
    gap: 4,
  },
  avatarTitle: {
    color: CatColors.text,
    fontSize: 19,
    fontWeight: '800',
  },
  avatarHint: {
    color: CatColors.textMuted,
    fontSize: 12,
  },
  avatarButton: {
    alignSelf: 'flex-start',
    marginTop: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: CatColors.surface,
    borderWidth: 1,
    borderColor: CatColors.border,
  },
  avatarButtonText: {
    color: CatColors.primary,
    fontSize: 10,
    fontWeight: '800',
  },
  formCard: {
    gap: 18,
    padding: 18,
    borderRadius: 26,
    backgroundColor: CatColors.surface,
    borderWidth: 1,
    borderColor: CatColors.border,
  },
  fieldGroup: {
    gap: 8,
  },
  fieldLabel: {
    color: CatColors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  sexRow: {
    flexDirection: 'row',
    gap: 8,
  },
  sexButton: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: CatColors.surfaceMuted,
  },
  sexButtonActive: {
    backgroundColor: CatColors.primary,
  },
  sexText: {
    color: CatColors.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  sexTextActive: {
    color: CatColors.white,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  switchCopy: {
    flex: 1,
    gap: 4,
  },
  switchHint: {
    color: CatColors.textMuted,
    fontSize: 12,
    lineHeight: 18,
  },
  errorBox: {
    borderRadius: 14,
    backgroundColor: CatColors.dangerSoft,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  errorText: {
    color: CatColors.danger,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '600',
  },
});
