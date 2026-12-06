import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  View,
} from 'react-native';

import {
  CatColors,
  CatShadows,
} from '@/constants/cat-theme';
import { resolveMediaUrl } from '@/lib/api';

type AppButtonProps = {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'danger';
};

export function AppButton({
  label,
  onPress,
  loading = false,
  disabled = false,
  variant = 'primary',
}: AppButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        variant === 'primary' && styles.buttonPrimary,
        variant === 'secondary' && styles.buttonSecondary,
        variant === 'danger' && styles.buttonDanger,
        isDisabled && styles.buttonDisabled,
        pressed && !isDisabled && styles.buttonPressed,
      ]}>
      {loading ? (
        <ActivityIndicator
          color={
            variant === 'secondary'
              ? CatColors.primary
              : CatColors.white
          }
        />
      ) : (
        <Text
          style={[
            styles.buttonText,
            variant === 'secondary' && styles.buttonTextSecondary,
          ]}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}

type FormFieldProps = TextInputProps & {
  label: string;
  hint?: string;
  right?: ReactNode;
};

export function FormField({
  label,
  hint,
  right,
  multiline,
  style,
  ...inputProps
}: FormFieldProps) {
  return (
    <View style={styles.fieldGroup}>
      <View style={styles.fieldLabelRow}>
        <Text style={styles.fieldLabel}>{label}</Text>
        {right}
      </View>
      <TextInput
        multiline={multiline}
        placeholderTextColor={CatColors.textMuted}
        selectionColor={CatColors.primary}
        style={[
          styles.input,
          multiline && styles.multilineInput,
          style,
        ]}
        {...inputProps}
      />
      {hint ? <Text style={styles.fieldHint}>{hint}</Text> : null}
    </View>
  );
}

type CatAvatarProps = {
  name: string;
  imageUrl?: string | null;
  size?: number;
};

export function CatAvatar({
  name,
  imageUrl,
  size = 68,
}: CatAvatarProps) {
  const borderRadius = size * 0.35;

  if (imageUrl) {
    const resolvedImageUrl = resolveMediaUrl(imageUrl);
    return (
      <Image
        source={{ uri: resolvedImageUrl || imageUrl }}
        contentFit="cover"
        transition={200}
        style={{
          width: size,
          height: size,
          borderRadius,
          backgroundColor: CatColors.primarySoft,
        }}
      />
    );
  }

  return (
    <View
      accessibilityLabel={`${name}的头像`}
      style={[
        styles.avatarFallback,
        {
          width: size,
          height: size,
          borderRadius,
        },
      ]}>
      <Text style={{ fontSize: size * 0.44 }}>🐾</Text>
    </View>
  );
}

export function ScreenTitle({
  eyebrow,
  title,
  subtitle,
  action,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <View style={styles.titleRow}>
      <View style={styles.titleCopy}>
        {eyebrow ? (
          <Text style={styles.eyebrow}>{eyebrow}</Text>
        ) : null}
        <Text style={styles.screenTitle}>{title}</Text>
        {subtitle ? (
          <Text style={styles.screenSubtitle}>{subtitle}</Text>
        ) : null}
      </View>
      {action}
    </View>
  );
}

export function BackButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="返回"
      hitSlop={12}
      onPress={onPress}
      style={({ pressed }) => [
        styles.backButton,
        pressed && styles.buttonPressed,
      ]}>
      <Text style={styles.backButtonText}>‹</Text>
    </Pressable>
  );
}

export function StateCard({
  icon,
  title,
  message,
  action,
}: {
  icon: string;
  title: string;
  message: string;
  action?: ReactNode;
}) {
  return (
    <View style={styles.stateCard}>
      <Text style={styles.stateIcon}>{icon}</Text>
      <Text style={styles.stateTitle}>{title}</Text>
      <Text style={styles.stateMessage}>{message}</Text>
      {action ? <View style={styles.stateAction}>{action}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 54,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  buttonPrimary: {
    backgroundColor: CatColors.primary,
  },
  buttonSecondary: {
    backgroundColor: CatColors.surface,
    borderWidth: 1,
    borderColor: CatColors.border,
  },
  buttonDanger: {
    backgroundColor: CatColors.dangerSoft,
  },
  buttonDisabled: {
    opacity: 0.55,
  },
  buttonPressed: {
    opacity: 0.78,
    transform: [{ scale: 0.99 }],
  },
  buttonText: {
    color: CatColors.white,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  buttonTextSecondary: {
    color: CatColors.primary,
  },
  fieldGroup: {
    gap: 8,
  },
  fieldLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fieldLabel: {
    color: CatColors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  input: {
    minHeight: 52,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: CatColors.border,
    backgroundColor: CatColors.surface,
    paddingHorizontal: 16,
    color: CatColors.text,
    fontSize: 16,
  },
  multilineInput: {
    minHeight: 112,
    paddingTop: 14,
    textAlignVertical: 'top',
  },
  fieldHint: {
    color: CatColors.textMuted,
    fontSize: 12,
    lineHeight: 18,
  },
  avatarFallback: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: CatColors.primarySoft,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 16,
  },
  titleCopy: {
    flex: 1,
    gap: 4,
  },
  eyebrow: {
    color: CatColors.accent,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  screenTitle: {
    color: CatColors.text,
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '800',
    letterSpacing: -0.8,
  },
  screenSubtitle: {
    color: CatColors.textMuted,
    fontSize: 14,
    lineHeight: 21,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: CatColors.surface,
    borderWidth: 1,
    borderColor: CatColors.border,
  },
  backButtonText: {
    color: CatColors.text,
    fontSize: 34,
    lineHeight: 36,
    marginTop: -3,
  },
  stateCard: {
    alignItems: 'center',
    gap: 8,
    padding: 28,
    borderRadius: 24,
    backgroundColor: CatColors.surface,
    borderWidth: 1,
    borderColor: CatColors.border,
    ...CatShadows.card,
  },
  stateIcon: {
    fontSize: 38,
    marginBottom: 4,
  },
  stateTitle: {
    color: CatColors.text,
    fontSize: 18,
    fontWeight: '800',
  },
  stateMessage: {
    color: CatColors.textMuted,
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
  },
  stateAction: {
    alignSelf: 'stretch',
    marginTop: 8,
  },
});
