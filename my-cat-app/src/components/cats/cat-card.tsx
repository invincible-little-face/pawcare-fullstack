import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CatAvatar } from '@/components/cat-ui';
import { CatColors } from '@/constants/cat-theme';
import { formatCatSubtitle } from '@/lib/cat-format';
import type { Cat } from '@/lib/types';

export function CatCard({
  cat,
  onPress,
}: {
  cat: Cat;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`查看${cat.name}的档案`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        pressed && styles.cardPressed,
      ]}>
      <CatAvatar
        imageUrl={cat.avatarUrl}
        name={cat.name}
        size={66}
      />

      <View style={styles.copy}>
        <View style={styles.nameRow}>
          <Text numberOfLines={1} style={styles.name}>
            {cat.name}
          </Text>
          {cat.isNeutered ? (
            <View style={styles.neuteredBadge}>
              <Text style={styles.neuteredText}>已绝育</Text>
            </View>
          ) : null}
        </View>
        <Text numberOfLines={1} style={styles.subtitle}>
          {formatCatSubtitle(cat)}
        </Text>
        <Text numberOfLines={1} style={styles.breed}>
          {cat.breed || '品种未填写'}
        </Text>
      </View>

      <Text style={styles.arrow}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 96,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 15,
    backgroundColor: CatColors.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: CatColors.border,
  },
  cardPressed: {
    opacity: 0.76,
    transform: [{ scale: 0.99 }],
  },
  copy: {
    flex: 1,
    gap: 4,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  name: {
    flexShrink: 1,
    color: CatColors.text,
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  neuteredBadge: {
    backgroundColor: CatColors.primarySoft,
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  neuteredText: {
    color: CatColors.primaryDark,
    fontSize: 9,
    fontWeight: '800',
  },
  subtitle: {
    color: CatColors.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
  breed: {
    color: CatColors.accent,
    fontSize: 11,
    fontWeight: '700',
  },
  arrow: {
    color: CatColors.textMuted,
    fontSize: 30,
    lineHeight: 32,
    opacity: 0.55,
  },
});
