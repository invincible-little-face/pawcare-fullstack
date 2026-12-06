import { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  AppButton,
  BackButton,
  FormField,
  ScreenTitle
} from '@/components/cat-ui';
import { CatColors } from '@/constants/cat-theme';
import { getFriendlyError } from '@/lib/api';
import { healthTypeMeta } from '@/lib/health-format';
import type {
  HealthRecord,
  HealthRecordDetails,
  HealthRecordInput,
  HealthRecordType
} from '@/lib/types';

const typeOptions: HealthRecordType[] = [
  'visit',
  'vaccination',
  'weight',
  'deworming',
  'medication',
  'other',
];

function todayString() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

function validateDate(value: string, fieldName: string) {
  console.log("value", value);
  
  // 1. 正则校验基础格式和拆分
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    throw new Error(`${fieldName}格式应为 YYYY-MM-DD`);
  }

  const year = parseInt(match[1], 10);
  const month = parseInt(match[2], 10);
  const day = parseInt(match[3], 10);

  // 2. 基础范围校验
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    throw new Error(`${fieldName}不是有效日期`);
  }

  // 3. 校验具体的月份天数和闰年逻辑（核心）
  const daysInMonth = new Date(year, month, 0).getDate(); 
  // 说明：new Date(年, 月, 0) 会返回该月最后一天。注意 JS 里月份是从 0 开始的，所以传 month 直接拿到的是当前月最后一天。
  
  if (day > daysInMonth) {
    throw new Error(`${fieldName}不是有效日期`);
  }
}

function textDetail(
  details: HealthRecordDetails,
  key: string,
): string {
  const value = details[key];
  return typeof value === 'string' ? value : '';
}

type HealthRecordFormProps = {
  catName?: string;
  initialRecord?: HealthRecord;
  onBack: () => void;
  onSubmit: (input: HealthRecordInput) => Promise<void>;
};

export function HealthRecordForm({
  catName,
  initialRecord,
  onBack,
  onSubmit,
}: HealthRecordFormProps) {
  const [recordType, setRecordType] =
    useState<HealthRecordType>(
      initialRecord?.recordType ?? 'visit',
    );
  const [title, setTitle] = useState(initialRecord?.title ?? '');
  const [recordedOn, setRecordedOn] = useState(
    initialRecord?.recordedOn ?? todayString(),
  );
  const [nextDueOn, setNextDueOn] = useState(
    initialRecord?.nextDueOn ?? '',
  );
  const [weightKg, setWeightKg] = useState(
    initialRecord?.weightKg
      ? String(initialRecord.weightKg)
      : '',
  );
  const [hospital, setHospital] = useState('');
  const [symptoms, setSymptoms] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [treatment, setTreatment] = useState('');
  const [visitMedication, setVisitMedication] = useState('');
  const [followUpOn, setFollowUpOn] = useState('');
  const [vaccineName, setVaccineName] = useState('');
  const [doseNumber, setDoseNumber] = useState('');
  const [batchNumber, setBatchNumber] = useState('');
  const [productName, setProductName] = useState('');
  const [medicationName, setMedicationName] = useState('');
  const [dosage, setDosage] = useState('');
  const [frequency, setFrequency] = useState('');
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState(initialRecord?.notes ?? '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!initialRecord) {
      return;
    }

    const details = initialRecord.details;
    setHospital(textDetail(details, 'hospital'));
    setSymptoms(
      Array.isArray(details.symptoms)
        ? details.symptoms.join('、')
        : '',
    );
    setDiagnosis(textDetail(details, 'diagnosis'));
    setTreatment(textDetail(details, 'treatment'));
    setVisitMedication(textDetail(details, 'medication'));
    setFollowUpOn(textDetail(details, 'followUpOn'));
    setVaccineName(textDetail(details, 'vaccineName'));
    setDoseNumber(
      typeof details.doseNumber === 'number'
        ? String(details.doseNumber)
        : '',
    );
    setBatchNumber(textDetail(details, 'batchNumber'));
    setProductName(textDetail(details, 'productName'));
    setMedicationName(textDetail(details, 'medicationName'));
    setDosage(textDetail(details, 'dosage'));
    setFrequency(textDetail(details, 'frequency'));
    setDescription(textDetail(details, 'description'));
  }, [initialRecord]);

  function buildDetails(): HealthRecordDetails {
    const details: HealthRecordDetails = {};
    const add = (key: string, value: string) => {
      if (value.trim()) {
        details[key] = value.trim();
      }
    };

    if (recordType === 'visit') {
      add('hospital', hospital);
      add('diagnosis', diagnosis);
      add('treatment', treatment);
      add('medication', visitMedication);
      add('followUpOn', followUpOn);
      const symptomList = symptoms
        .split(/[,，、\n]/)
        .map((item) => item.trim())
        .filter(Boolean);
      if (symptomList.length) {
        details.symptoms = symptomList;
      }
    } else if (recordType === 'vaccination') {
      add('vaccineName', vaccineName);
      add('batchNumber', batchNumber);
      add('hospital', hospital);
      if (doseNumber.trim()) {
        details.doseNumber = Number(doseNumber);
      }
    } else if (recordType === 'deworming') {
      add('productName', productName);
      add('hospital', hospital);
    } else if (recordType === 'medication') {
      add('medicationName', medicationName);
      add('dosage', dosage);
      add('frequency', frequency);
    } else if (recordType === 'other') {
      add('description', description);
    }

    return details;
  }

  async function handleSubmit() {
    if (!title.trim()) {
      setError('请填写记录标题');
      return;
    }

    try {
      validateDate(recordedOn, '记录日期');
      if (nextDueOn.trim()) {
        validateDate(nextDueOn, '下次日期');
      }
      if (followUpOn.trim()) {
        validateDate(followUpOn, '复诊日期');
      }
    } catch (dateError) {
      setError(
        dateError instanceof Error ? dateError.message : '日期格式错误',
      );
      return;
    }

    if (recordType === 'weight') {
      const parsedWeight = Number(weightKg);
      if (!Number.isFinite(parsedWeight) || parsedWeight <= 0) {
        setError('体重记录需要填写有效体重');
        return;
      }
    }
    if (recordType === 'vaccination' && !vaccineName.trim()) {
      setError('疫苗记录需要填写疫苗名称');
      return;
    }
    if (recordType === 'medication' && !medicationName.trim()) {
      setError('用药记录需要填写药品名称');
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      await onSubmit({
        recordType,
        title: title.trim(),
        recordedOn,
        weightKg:
          recordType === 'weight' ? Number(weightKg) : null,
        details: buildDetails(),
        notes: notes.trim() || null,
        nextDueOn: nextDueOn.trim() || null,
      });
    } catch (submitError) {
      setError(getFriendlyError(submitError));
    } finally {
      setIsSubmitting(false);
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
            <Text style={styles.topBarLabel}>健康记录</Text>
            <View style={styles.topBarSpacer} />
          </View>

          <ScreenTitle
            eyebrow={
              initialRecord ? 'UPDATE HEALTH RECORD' : 'NEW HEALTH RECORD'
            }
            subtitle={
              catName
                ? `记录 ${catName} 的一次健康变化。`
                : '记录一次重要的健康变化。'
            }
            title={initialRecord ? '编辑健康记录' : '添加健康记录'}
          />

          <View style={styles.typeGrid}>
            {typeOptions.map((type) => {
              const meta = healthTypeMeta[type];
              const selected = recordType === type;
              return (
                <Pressable
                  key={type}
                  onPress={() => setRecordType(type)}
                  style={[
                    styles.typeButton,
                    selected && {
                      backgroundColor: meta.softColor,
                      borderColor: meta.color,
                    },
                  ]}>
                  <Text style={styles.typeIcon}>{meta.icon}</Text>
                  <Text
                    style={[
                      styles.typeText,
                      selected && { color: meta.color },
                    ]}>
                    {meta.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.formCard}>
            <FormField
              label="标题 *"
              maxLength={100}
              onChangeText={setTitle}
              placeholder="例如：呕吐就诊、猫三联加强针"
              value={title}
            />
            <FormField
              hint="格式：YYYY-MM-DD"
              keyboardType="numbers-and-punctuation"
              label="记录日期 *"
              maxLength={10}
              onChangeText={setRecordedOn}
              value={recordedOn}
            />

            {recordType === 'visit' ? (
              <>
                <FormField
                  label="医院"
                  maxLength={120}
                  onChangeText={setHospital}
                  placeholder="例如：安心宠物医院"
                  value={hospital}
                />
                <FormField
                  hint="多个症状可用逗号分隔"
                  label="症状和病情"
                  maxLength={1000}
                  multiline
                  onChangeText={setSymptoms}
                  placeholder="例如：呕吐、食欲下降、精神较差"
                  value={symptoms}
                />
                <FormField
                  label="诊断"
                  maxLength={500}
                  onChangeText={setDiagnosis}
                  placeholder="填写医生给出的诊断"
                  value={diagnosis}
                />
                <FormField
                  label="治疗方式"
                  maxLength={1000}
                  multiline
                  onChangeText={setTreatment}
                  placeholder="例如：补液、止吐"
                  value={treatment}
                />
                <FormField
                  label="用药信息"
                  maxLength={1000}
                  multiline
                  onChangeText={setVisitMedication}
                  placeholder="药名、剂量和频次"
                  value={visitMedication}
                />
                <FormField
                  hint="格式：YYYY-MM-DD"
                  keyboardType="numbers-and-punctuation"
                  label="复诊日期"
                  maxLength={10}
                  onChangeText={setFollowUpOn}
                  value={followUpOn}
                />
              </>
            ) : null}

            {recordType === 'vaccination' ? (
              <>
                <FormField
                  label="疫苗名称 *"
                  maxLength={100}
                  onChangeText={setVaccineName}
                  placeholder="例如：猫三联"
                  value={vaccineName}
                />
                <FormField
                  keyboardType="number-pad"
                  label="针次"
                  maxLength={2}
                  onChangeText={setDoseNumber}
                  placeholder="例如：2"
                  value={doseNumber}
                />
                <FormField
                  label="批次号"
                  maxLength={100}
                  onChangeText={setBatchNumber}
                  placeholder="疫苗本上的批次号"
                  value={batchNumber}
                />
                <FormField
                  label="接种医院"
                  maxLength={120}
                  onChangeText={setHospital}
                  placeholder="例如：安心宠物医院"
                  value={hospital}
                />
              </>
            ) : null}

            {recordType === 'weight' ? (
              <FormField
                hint="单位：千克"
                keyboardType="decimal-pad"
                label="体重 *"
                onChangeText={setWeightKg}
                placeholder="例如：4.85"
                value={weightKg}
              />
            ) : null}

            {recordType === 'deworming' ? (
              <>
                <FormField
                  label="驱虫产品"
                  maxLength={100}
                  onChangeText={setProductName}
                  placeholder="药品或驱虫产品名称"
                  value={productName}
                />
                <FormField
                  label="医院或机构"
                  maxLength={120}
                  onChangeText={setHospital}
                  value={hospital}
                />
              </>
            ) : null}

            {recordType === 'medication' ? (
              <>
                <FormField
                  label="药品名称 *"
                  maxLength={100}
                  onChangeText={setMedicationName}
                  placeholder="例如：某某药"
                  value={medicationName}
                />
                <FormField
                  label="剂量"
                  maxLength={100}
                  onChangeText={setDosage}
                  placeholder="例如：每次半片"
                  value={dosage}
                />
                <FormField
                  label="频次"
                  maxLength={100}
                  onChangeText={setFrequency}
                  placeholder="例如：每日两次"
                  value={frequency}
                />
              </>
            ) : null}

            {recordType === 'other' ? (
              <FormField
                label="记录内容"
                maxLength={1000}
                multiline
                onChangeText={setDescription}
                value={description}
              />
            ) : null}

            <FormField
              hint="疫苗、驱虫或复诊可填写"
              keyboardType="numbers-and-punctuation"
              label="下次日期"
              maxLength={10}
              onChangeText={setNextDueOn}
              value={nextDueOn}
            />
            <FormField
              label="备注"
              maxLength={5000}
              multiline
              onChangeText={setNotes}
              placeholder="医生建议、需要继续观察的事项等"
              value={notes}
            />

            {error ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <AppButton
              label={initialRecord ? '保存修改' : '保存健康记录'}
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
    gap: 20,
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
  typeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  typeButton: {
    width: '31.5%',
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 16,
    backgroundColor: CatColors.surface,
    borderWidth: 1,
    borderColor: CatColors.border,
  },
  typeIcon: {
    fontSize: 17,
  },
  typeText: {
    color: CatColors.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  formCard: {
    gap: 18,
    padding: 18,
    borderRadius: 26,
    backgroundColor: CatColors.surface,
    borderWidth: 1,
    borderColor: CatColors.border,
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
