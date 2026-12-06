import type {
  HealthRecord,
  HealthRecordType,
} from '@/lib/types';

export const healthTypeMeta: Record<
  HealthRecordType,
  { label: string; icon: string; color: string; softColor: string }
> = {
  visit: {
    label: '看病',
    icon: '⚕️',
    color: '#B95E55',
    softColor: '#F8E3DF',
  },
  vaccination: {
    label: '疫苗',
    icon: '💉',
    color: '#2F6F65',
    softColor: '#DCEBE5',
  },
  deworming: {
    label: '驱虫',
    icon: '🛡️',
    color: '#8A6A35',
    softColor: '#F4EBD8',
  },
  weight: {
    label: '体重',
    icon: '⚖️',
    color: '#47749B',
    softColor: '#E1ECF5',
  },
  medication: {
    label: '用药',
    icon: '💊',
    color: '#7A5B91',
    softColor: '#EDE5F3',
  },
  other: {
    label: '其他',
    icon: '📌',
    color: '#687872',
    softColor: '#E9EFEC',
  },
};

export function formatHealthDate(value: string | null) {
  if (!value) {
    return '';
  }

  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function healthRecordSummary(record: HealthRecord) {
  const { details } = record;

  if (record.recordType === 'visit') {
    return (
      details.diagnosis ||
      details.hospital ||
      record.notes ||
      '就诊记录'
    );
  }
  if (record.recordType === 'vaccination') {
    const dose =
      typeof details.doseNumber === 'number'
        ? ` · 第 ${details.doseNumber} 针`
        : '';
    return `${details.vaccineName || '疫苗接种'}${dose}`;
  }
  if (record.recordType === 'deworming') {
    return details.productName || details.hospital || '驱虫记录';
  }
  if (record.recordType === 'weight') {
    return record.weightKg ? `${record.weightKg} kg` : '体重记录';
  }
  if (record.recordType === 'medication') {
    return details.medicationName || details.dosage || '用药记录';
  }
  return details.description || record.notes || '健康记录';
}
