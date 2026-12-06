import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CatColors } from '@/constants/cat-theme';
import {
  formatHealthDate,
  healthRecordSummary,
  healthTypeMeta,
} from '@/lib/health-format';
import type { HealthRecord } from '@/lib/types';

export function HealthRecordCard({
  record,
  onPress,
}: {
  record: HealthRecord;
  onPress: () => void;
}) {
  const meta = healthTypeMeta[record.recordType];

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        pressed && styles.cardPressed,
      ]}>
      <View
        style={[
          styles.icon,
          { backgroundColor: meta.softColor },
        ]}>
        <Text style={styles.iconText}>{meta.icon}</Text>
      </View>
      <View style={styles.copy}>
        <View style={styles.titleRow}>
          <Text numberOfLines={1} style={styles.title}>
            {record.title}
          </Text>
          <View
            style={[
              styles.typeBadge,
              { backgroundColor: meta.softColor },
            ]}>
            <Text style={[styles.typeText, { color: meta.color }]}>
              {meta.label}
            </Text>
          </View>
        </View>
        <Text numberOfLines={1} style={styles.summary}>
          {healthRecordSummary(record)}
        </Text>
        <View style={styles.metaRow}>
          <Text style={styles.date}>
            {formatHealthDate(record.recordedOn)}
          </Text>
          {record.nextDueOn ? (
            <Text style={styles.nextDue}>
              下次 {formatHealthDate(record.nextDueOn)}
            </Text>
          ) : null}
        </View>
      </View>
      <Text style={styles.arrow}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 15,
    borderRadius: 20,
    backgroundColor: CatColors.surface,
    borderWidth: 1,
    borderColor: CatColors.border,
  },
  cardPressed: {
    opacity: 0.72,
  },
  icon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconText: {
    fontSize: 23,
  },
  copy: {
    flex: 1,
    gap: 5,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  title: {
    flexShrink: 1,
    color: CatColors.text,
    fontSize: 15,
    fontWeight: '800',
  },
  typeBadge: {
    borderRadius: 7,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  typeText: {
    fontSize: 9,
    fontWeight: '800',
  },
  summary: {
    color: CatColors.textMuted,
    fontSize: 12,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  date: {
    color: CatColors.textMuted,
    fontSize: 10,
  },
  nextDue: {
    color: CatColors.accent,
    fontSize: 10,
    fontWeight: '700',
  },
  arrow: {
    color: CatColors.textMuted,
    fontSize: 26,
  },
});
