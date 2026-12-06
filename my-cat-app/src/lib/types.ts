export type AuthUser = {
  id: string;
  email: string;
  displayName: string | null;
  createdAt: string;
};

export type LoginResponse = {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
};

export type CatSex = 'male' | 'female' | 'unknown';

export type Cat = {
  id: string;
  name: string;
  sex: CatSex;
  birthDate: string | null;
  breed: string | null;
  isNeutered: boolean;
  avatarUrl: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CatInput = {
  name: string;
  sex: CatSex;
  birthDate: string | null;
  breed: string | null;
  isNeutered: boolean;
  avatarUrl: string | null;
  notes: string | null;
};

export type PickedAvatar = {
  uri: string;
  fileName?: string | null;
  mimeType?: string | null;
};

export type CatListResponse = {
  items: Cat[];
  page: number;
  pageSize: number;
  total: number;
};

export type AiMessage = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  model: string | null;
  createdAt: string;
};

export type AiConversationSummary = {
  id: string;
  title: string;
  catId: string | null;
  catName: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AiConversation = AiConversationSummary & {
  messages: AiMessage[];
};

export type AiChatResponse = {
  conversation: AiConversationSummary;
  userMessage: AiMessage;
  assistantMessage: AiMessage;
};

export type HealthRecordType =
  | 'weight'
  | 'vaccination'
  | 'deworming'
  | 'visit'
  | 'medication'
  | 'other';

export type HealthRecordDetails = {
  hospital?: string;
  symptoms?: string[];
  diagnosis?: string;
  treatment?: string;
  medication?: string;
  followUpOn?: string;
  vaccineName?: string;
  doseNumber?: number;
  batchNumber?: string;
  productName?: string;
  medicationName?: string;
  dosage?: string;
  frequency?: string;
  description?: string;
  [key: string]: unknown;
};

export type HealthRecord = {
  id: string;
  catId: string;
  recordType: HealthRecordType;
  title: string;
  recordedOn: string;
  weightKg: string | number | null;
  details: HealthRecordDetails;
  notes: string | null;
  nextDueOn: string | null;
  createdAt: string;
  updatedAt: string;
};

export type HealthRecordInput = {
  recordType: HealthRecordType;
  title: string;
  recordedOn: string;
  weightKg: number | null;
  details: HealthRecordDetails;
  notes: string | null;
  nextDueOn: string | null;
};

export type HealthRecordListResponse = {
  items: HealthRecord[];
  page: number;
  pageSize: number;
  total: number;
};
