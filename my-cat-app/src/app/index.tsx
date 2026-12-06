import { Redirect } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { CatColors } from '@/constants/cat-theme';
import { useAuth } from '@/providers/auth-provider';

export default function IndexScreen() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <View style={styles.container}>
        <View style={styles.logo}>
          <Text style={styles.logoText}>🐾</Text>
        </View>
        <Text style={styles.title}>猫咪健康助手</Text>
        <ActivityIndicator color={CatColors.primary} />
      </View>
    );
  }

  return <Redirect href={isAuthenticated ? '/cats' : '/login'} />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    backgroundColor: CatColors.background,
  },
  logo: {
    width: 84,
    height: 84,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: CatColors.primarySoft,
    transform: [{ rotate: '-5deg' }],
  },
  logoText: {
    fontSize: 42,
  },
  title: {
    color: CatColors.text,
    fontSize: 22,
    fontWeight: '800',
  },
});
