import { apiRequest } from '@/lib/api';
import type {
  HealthRecord,
  HealthRecordInput,
  HealthRecordListResponse,
  HealthRecordType,
} from '@/lib/types';

export function listHealthRecords(
  token: string,
  catId: string,
  options: {
    recordType?: HealthRecordType;
    pageSize?: number;
    signal?: AbortSignal;
  } = {},
) {
  const recordType = options.recordType
    ? `&recordType=${options.recordType}`
    : '';

  return apiRequest<HealthRecordListResponse>(
    `/api/v1/cats/${catId}/health-records?page=1&pageSize=${options.pageSize ?? 50}${recordType}`,
    {
      token,
      signal: options.signal,
    },
  );
}

export function getHealthRecord(token: string, recordId: string) {
  return apiRequest<HealthRecord>(
    `/api/v1/health-records/${recordId}`,
    { token },
  );
}

export function createHealthRecord(
  token: string,
  catId: string,
  input: HealthRecordInput,
) {
  return apiRequest<HealthRecord>(
    `/api/v1/cats/${catId}/health-records`,
    {
      method: 'POST',
      token,
      body: input,
    },
  );
}

export function updateHealthRecord(
  token: string,
  recordId: string,
  input: Partial<HealthRecordInput>,
) {
  return apiRequest<HealthRecord>(
    `/api/v1/health-records/${recordId}`,
    {
      method: 'PATCH',
      token,
      body: input,
    },
  );
}

export function deleteHealthRecord(
  token: string,
  recordId: string,
) {
  return apiRequest<void>(
    `/api/v1/health-records/${recordId}`,
    {
      method: 'DELETE',
      token,
    },
  );
}
