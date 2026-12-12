import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';

import { digitalApi, educatorApi } from '@/src/api/roles';

export interface PickedImage {
  uri: string;
  name: string;
  type: string;
}

export interface PatientDraftState {
  step: number;
  fields: Record<string, string>;
  selectedMedicines: string[];
  selectedCompetitors: string[];
  prescriptions: PickedImage[];
  consentForm: PickedImage | null;
  purchaseBill: PickedImage | null;
  updatedAt: string;
}

export interface QueuedPatientSubmission {
  id: string;
  mode: 'educator' | 'digital';
  fields: Record<string, string>;
  selectedMedicines: string[];
  selectedCompetitors: string[];
  prescriptions: PickedImage[];
  consentForm: PickedImage | null;
  purchaseBill: PickedImage | null;
  createdAt: string;
  lastError?: string;
}

const DRAFT_KEY = (mode: 'educator' | 'digital') =>
  `hridayampsp_patient_draft_${mode}`;
const QUEUE_KEY = 'hridayampsp_offline_patient_queue';

let syncInProgress = false;

export async function savePatientDraft(
  mode: 'educator' | 'digital',
  draft: PatientDraftState
): Promise<void> {
  await AsyncStorage.setItem(DRAFT_KEY(mode), JSON.stringify(draft));
}

export async function loadPatientDraft(
  mode: 'educator' | 'digital'
): Promise<PatientDraftState | null> {
  const raw = await AsyncStorage.getItem(DRAFT_KEY(mode));
  if (!raw) return null;
  try {
    return JSON.parse(raw) as PatientDraftState;
  } catch {
    return null;
  }
}

export async function clearPatientDraft(
  mode: 'educator' | 'digital'
): Promise<void> {
  await AsyncStorage.removeItem(DRAFT_KEY(mode));
}

export async function getOfflinePatientQueue(): Promise<QueuedPatientSubmission[]> {
  const raw = await AsyncStorage.getItem(QUEUE_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function enqueueOfflinePatient(
  submission: Omit<QueuedPatientSubmission, 'id' | 'createdAt'>
): Promise<QueuedPatientSubmission> {
  const queue = await getOfflinePatientQueue();
  const item: QueuedPatientSubmission = {
    ...submission,
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
  };
  queue.push(item);
  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
  return item;
}

export function buildPatientFormData(
  payload: Pick<
    QueuedPatientSubmission,
    | 'fields'
    | 'selectedMedicines'
    | 'selectedCompetitors'
    | 'prescriptions'
    | 'consentForm'
    | 'purchaseBill'
  >
): FormData {
  const formData = new FormData();

  Object.entries(payload.fields).forEach(([key, val]) => {
    if (val !== undefined && val !== null && String(val).trim() !== '') {
      formData.append(key, String(val).trim());
    }
  });

  if (payload.fields.ciplaBrandPrescribed === 'Yes') {
    payload.selectedMedicines.forEach((m) => formData.append('medicine[]', m));
  }
  payload.selectedCompetitors.forEach((c) => formData.append('Compititor[]', c));

  payload.prescriptions.forEach((file) => {
    formData.append('fileToUpload[]', file as any);
  });
  if (payload.consentForm) {
    formData.append('consentForm', payload.consentForm as any);
  }
  if (payload.purchaseBill) {
    formData.append('purchasebill', payload.purchaseBill as any);
  }

  return formData;
}

export async function isOnlineNow(): Promise<boolean> {
  const state = await NetInfo.fetch();
  return Boolean(state.isConnected && state.isInternetReachable !== false);
}

export async function syncOfflinePatients(): Promise<{
  synced: number;
  remaining: number;
}> {
  if (syncInProgress) {
    const q = await getOfflinePatientQueue();
    return { synced: 0, remaining: q.length };
  }

  const online = await isOnlineNow();
  const queue = await getOfflinePatientQueue();
  if (!online || queue.length === 0) {
    return { synced: 0, remaining: queue.length };
  }

  syncInProgress = true;
  let synced = 0;
  const remaining: QueuedPatientSubmission[] = [];

  try {
    for (const item of queue) {
      try {
        const formData = buildPatientFormData(item);
        if (item.mode === 'educator') {
          await educatorApi.createPatientInquiry(formData);
        } else {
          await digitalApi.createPatientInquiry(formData);
        }
        synced += 1;
      } catch (err: any) {
        const isNetworkError = !err?.response;
        remaining.push({
          ...item,
          lastError: isNetworkError
            ? 'Network unavailable'
            : err?.response?.data?.message || 'Sync error',
        });
        if (isNetworkError) {
          // Preserve remaining items as-is if connection dropped mid-sync
          const idx = queue.indexOf(item);
          remaining.push(...queue.slice(idx + 1));
          break;
        }
      }
    }

    await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(remaining));
    return { synced, remaining: remaining.length };
  } finally {
    syncInProgress = false;
  }
}
