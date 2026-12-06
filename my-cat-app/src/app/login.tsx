import { router } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton, FormField } from '@/components/cat-ui';
import {
  CatColors,
  CatShadows,
} from '@/constants/cat-theme';
import { API_BASE_URL, getFriendlyError } from '@/lib/api';
import { useAuth } from '@/providers/auth-provider';

type AuthMode = 'login' | 'register';

export default function LoginScreen() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit() {
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !password) {
      setError('请填写邮箱和密码');
      return;
    }
    if (password.length < 8) {
      setError('密码至少需要 8 个字符');
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      if (mode === 'register') {
        await register({
          email: cleanEmail,
          password,
          displayName: displayName.trim() || undefined,
        });
      } else {
        await login(cleanEmail, password);
      }
      router.replace('/cats');
    } catch (submitError) {
      setError(getFriendlyError(submitError));
    } finally {
      setIsSubmitting(false);
    }
  }

  function changeMode(nextMode: AuthMode) {
    setMode(nextMode);
    setError(null);
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.decorativeCircleOne} />
      <View style={styles.decorativeCircleTwo} />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardView}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.brandRow}>
            <View style={styles.logo}>
              <Text style={styles.logoText}>🐾</Text>
            </View>
            <View>
              <Text style={styles.brandName}>PawCare</Text>
              <Text style={styles.brandSubtitle}>猫咪健康助手</Text>
            </View>
          </View>

          <View style={styles.hero}>
            <Text style={styles.eyebrow}>照顾从了解开始</Text>
            <Text style={styles.heroTitle}>
              每一只猫，{'\n'}都值得被细心看见。
            </Text>
            <Text style={styles.heroText}>
              记录日常健康，让 AI 在你需要时给出更有用的建议。
            </Text>
          </View>

          <View style={styles.formCard}>
            <View style={styles.segment}>
              <Pressable
                onPress={() => changeMode('login')}
                style={[
                  styles.segmentButton,
                  mode === 'login' && styles.segmentButtonActive,
                ]}>
                <Text
                  style={[
                    styles.segmentText,
                    mode === 'login' && styles.segmentTextActive,
                  ]}>
                  登录
                </Text>
              </Pressable>
              <Pressable
                onPress={() => changeMode('register')}
                style={[
                  styles.segmentButton,
                  mode === 'register' && styles.segmentButtonActive,
                ]}>
                <Text
                  style={[
                    styles.segmentText,
                    mode === 'register' && styles.segmentTextActive,
                  ]}>
                  注册
                </Text>
              </Pressable>
            </View>

            <View style={styles.form}>
              {mode === 'register' ? (
                <FormField
                  autoCapitalize="words"
                  label="你的称呼"
                  onChangeText={setDisplayName}
                  placeholder="例如：小橘的铲屎官"
                  returnKeyType="next"
                  value={displayName}
                />
              ) : null}

              <FormField
                autoCapitalize="none"
                autoComplete="email"
                keyboardType="email-address"
                label="邮箱"
                onChangeText={setEmail}
                placeholder="cat@example.com"
                returnKeyType="next"
                textContentType="emailAddress"
                value={email}
              />

              <FormField
                autoCapitalize="none"
                autoComplete={
                  mode === 'login'
                    ? 'current-password'
                    : 'new-password'
                }
                label="密码"
                onChangeText={setPassword}
                onSubmitEditing={() => void handleSubmit()}
                placeholder="至少 8 个字符"
                returnKeyType="done"
                right={
                  <Pressable
                    hitSlop={8}
                    onPress={() =>
                      setShowPassword((visible) => !visible)
                    }>
                    <Text style={styles.showPassword}>
                      {showPassword ? '隐藏' : '显示'}
                    </Text>
                  </Pressable>
                }
                secureTextEntry={!showPassword}
                textContentType={
                  mode === 'login' ? 'password' : 'newPassword'
                }
                value={password}
              />

              {error ? (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              ) : null}

              <AppButton
                label={mode === 'login' ? '进入 PawCare' : '创建账号'}
                loading={isSubmitting}
                onPress={() => void handleSubmit()}
              />
            </View>
          </View>

          <Text style={styles.runtimeHint}>
            当前后端：{API_BASE_URL}
          </Text>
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
  decorativeCircleOne: {
    position: 'absolute',
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: CatColors.primarySoft,
    top: -120,
    right: -90,
    opacity: 0.7,
  },
  decorativeCircleTwo: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: CatColors.accentSoft,
    top: 190,
    left: -110,
    opacity: 0.8,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 18,
    paddingBottom: 28,
    gap: 28,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  logo: {
    width: 50,
    height: 50,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: CatColors.primary,
    transform: [{ rotate: '-5deg' }],
  },
  logoText: {
    fontSize: 25,
  },
  brandName: {
    color: CatColors.text,
    fontSize: 19,
    fontWeight: '900',
    letterSpacing: -0.4,
  },
  brandSubtitle: {
    color: CatColors.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  hero: {
    gap: 12,
    paddingTop: 10,
  },
  eyebrow: {
    color: CatColors.accent,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  heroTitle: {
    color: CatColors.text,
    fontSize: 39,
    lineHeight: 47,
    fontWeight: '900',
    letterSpacing: -1.6,
  },
  heroText: {
    color: CatColors.textMuted,
    fontSize: 15,
    lineHeight: 23,
    maxWidth: 330,
  },
  formCard: {
    backgroundColor: CatColors.surface,
    borderRadius: 28,
    padding: 18,
    gap: 20,
    borderWidth: 1,
    borderColor: CatColors.border,
    ...CatShadows.card,
  },
  segment: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 16,
    backgroundColor: CatColors.surfaceMuted,
  },
  segmentButton: {
    flex: 1,
    minHeight: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentButtonActive: {
    backgroundColor: CatColors.surface,
  },
  segmentText: {
    color: CatColors.textMuted,
    fontSize: 14,
    fontWeight: '700',
  },
  segmentTextActive: {
    color: CatColors.primary,
  },
  form: {
    gap: 16,
  },
  showPassword: {
    color: CatColors.primary,
    fontSize: 12,
    fontWeight: '700',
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
  runtimeHint: {
    color: CatColors.textMuted,
    fontSize: 10,
    textAlign: 'center',
    opacity: 0.72,
  },
});
