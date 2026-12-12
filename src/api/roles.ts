import { apiClient } from '@/src/api/client';

export interface CampItem {
  id: number;
  camp_id: number;
  hcp_id?: number;
  hcp_name?: string;
  date?: string;
  in_time?: string;
  out_time?: string | null;
  remarks?: string | null;
  execution_status?: string | null;
}

export interface DoctorOption {
  id: number;
  name: string;
}

export interface PatientRecord {
  id: number;
  uuid?: string;
  patient_name?: string;
  mobile_number?: string;
  gender?: string;
  age?: number | string;
  height?: number | string | null;
  weight?: number | string | null;
  bmi?: number | string | null;
  blood_pressure?: string | null;
  heart_rate?: string | null;
  doctor_name?: string;
  doctor_speciality?: string | null;
  doctor_city?: string | null;
  camp_id?: number | string;
  approved_status?: string | null;
  cipla_brand_prescribed?: string | null;
  patient_enrolled?: string | null;
  patient_kit_enrolled?: string | null;
  prescription_available?: string | null;
  medicine?: string | null;
  compititor?: string | null;
  has_consent_form?: boolean;
  has_prescription?: boolean;
  has_purchase_bill?: boolean;
  consent_form_file?: string | null;
  purchase_bill?: string | null;
  prescription_files?: string[];
  max_followup_day?: number | null;
  followup_count?: number;
  date?: string;
  cardio_detail?: Record<string, any> | null;
  medication_detail?: Record<string, any> | null;
}

export type PeriodFilter = 'today' | 'week' | 'month' | 'year' | 'all';

export const PERIOD_OPTIONS: { key: PeriodFilter; label: string }[] = [
  { key: 'today', label: 'Today' },
  { key: 'week', label: 'Week' },
  { key: 'month', label: 'Month' },
  { key: 'year', label: 'Year' },
  { key: 'all', label: 'All' },
];

export interface CampHistoryFilters {
  page?: number;
  per_page?: number;
  camp_id?: string;
  period?: PeriodFilter;
  from_date?: string;
  to_date?: string;
}

export interface PaginatedCampHistoryResponse {
  status: boolean;
  data: CampItem[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

export interface EducatorPatientFilters {
  page?: number;
  per_page?: number;
  search?: string;
  approved_status?: string;
  gender?: string;
  cipla_brand_prescribed?: string;
  camp_id?: string;
  period?: PeriodFilter;
}

export interface PaginatedPatientsResponse {
  status: boolean;
  data: PatientRecord[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

export function getEducatorPrivateFileUrl(path: string): string {
  const base = (apiClient.defaults.baseURL || '').replace(/\/+$/, '');
  const cleanPath = path.replace(/^\/+/, '');
  return `${base}/educator/private-file/${cleanPath}`;
}

export function getPeriodDateRange(period: PeriodFilter): {
  fromDate?: string;
  toDate?: string;
} {
  const now = new Date();
  const toIso = (d: Date) => d.toISOString().slice(0, 10);
  const toDate = toIso(now);

  switch (period) {
    case 'today':
      return { fromDate: toDate, toDate };
    case 'week': {
      const start = new Date(now);
      start.setDate(now.getDate() - 7);
      return { fromDate: toIso(start), toDate };
    }
    case 'month': {
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      return { fromDate: toIso(start), toDate };
    }
    case 'year': {
      const start = new Date(now.getFullYear(), 0, 1);
      return { fromDate: toIso(start), toDate };
    }
    default:
      return {};
  }
}

export function getEducatorPatientExportUrl(period: PeriodFilter): string {
  const base = (apiClient.defaults.baseURL || '').replace(/\/+$/, '');
  const { fromDate, toDate } = getPeriodDateRange(period);
  const qs = new URLSearchParams();
  if (fromDate) qs.append('fromDate', fromDate);
  if (toDate) qs.append('toDate', toDate);
  const query = qs.toString();
  return `${base}/educator/patients/export${query ? `?${query}` : ''}`;
}

export const educatorApi = {
  async getOngoingCamp(): Promise<CampItem | null> {
    const { data } = await apiClient.get<CampItem | null>('/educator/ongoing-camp');
    return data && Object.keys(data).length > 0 ? data : null;
  },
  async getCampHistory(): Promise<CampItem[]> {
    const { data } = await apiClient.get<PaginatedCampHistoryResponse>(
      '/educator/camp-history',
      { params: { per_page: 15, page: 1 } }
    );
    return data?.data ?? [];
  },
  async getCampHistoryPaginated(
    filters: CampHistoryFilters
  ): Promise<PaginatedCampHistoryResponse> {
    const cleanParams = Object.fromEntries(
      Object.entries(filters).filter(([, v]) => v !== undefined && v !== '')
    );
    const { data } = await apiClient.get<PaginatedCampHistoryResponse>(
      '/educator/camp-history',
      { params: cleanParams }
    );
    return data;
  },
  async getDoctors(): Promise<DoctorOption[]> {
    const { data } = await apiClient.get<DoctorOption[]>('/educator/doctors');
    return Array.isArray(data) ? data : [];
  },
  async getHclDetails(doctorId: number): Promise<{
    status: string;
    msl_code?: string;
    city?: string;
    speciality?: string;
  }> {
    const { data } = await apiClient.post('/educator/hcl-details', {
      doctor_id: doctorId,
    });
    return data;
  },
  async getPatientHclDetails(doctorId: number | string): Promise<any> {
    const { data } = await apiClient.post('/educator/patient-hcl-details', {
      doctor_id: doctorId,
    });
    return data;
  },
  async startCamp(payload: {
    camp_id: number;
    doctor_id: number;
    doctor_name: string;
  }): Promise<{ message: string }> {
    const { data } = await apiClient.post<{ message: string }>(
      '/educator/camp/start',
      payload
    );
    return data;
  },
  async stopCamp(payload: {
    camp_id: number;
    remarks?: string;
  }): Promise<{ message: string }> {
    const { data } = await apiClient.post<{ message: string }>(
      '/educator/camp/stop',
      payload
    );
    return data;
  },
  async markCampExecuted(payload: {
    camp_id: number;
    execution_status?: string;
    remarks?: string;
  }): Promise<any> {
    const { data } = await apiClient.post('/educator/camp/executed', {
      ...payload,
      execution_status: payload.execution_status ?? 'EXECUTED',
    });
    return data;
  },
  async markCampNotExecuted(payload: {
    camp_id: number;
    remarks?: string;
    execution_status?: string;
  }): Promise<any> {
    const { data } = await apiClient.post('/educator/camp/not-executed', {
      ...payload,
      execution_status: payload.execution_status ?? 'NOT EXECUTED',
    });
    return data;
  },
  async getCampsByEducator(): Promise<any[]> {
    const { data } = await apiClient.post('/educator/camps-by-educator', {});
    return Array.isArray(data) ? data : data?.data ?? [];
  },
  async getDoctorsByCamp(campId: number | string): Promise<any[]> {
    const { data } = await apiClient.post('/educator/doctors-by-camp', { camp_id: campId });
    return Array.isArray(data) ? data : data?.data ?? [];
  },
  async getPatientTable(filters: Record<string, any> = {}): Promise<any[]> {
    const { data } = await apiClient.post('/educator/patient-table', filters);
    return Array.isArray(data) ? data : data?.data ?? [];
  },
  async getPatients(): Promise<PatientRecord[]> {
    const { data } = await apiClient.get<PaginatedPatientsResponse>(
      '/educator/patients',
      { params: { per_page: 15, page: 1 } }
    );
    return data?.data ?? [];
  },
  async getPatientsPaginated(
    filters: EducatorPatientFilters
  ): Promise<PaginatedPatientsResponse> {
    const cleanParams = Object.fromEntries(
      Object.entries(filters).filter(([, v]) => v !== undefined && v !== '')
    );
    const { data } = await apiClient.get<PaginatedPatientsResponse>(
      '/educator/patients',
      { params: cleanParams }
    );
    return data;
  },
  async getPatientById(id: number): Promise<PatientRecord> {
    const { data } = await apiClient.get<{ status: boolean; data: PatientRecord }>(
      `/educator/patients/${id}`
    );
    return data.data;
  },
  async getHcpNames(): Promise<DoctorOption[]> {
    const { data } = await apiClient.get<{ data?: DoctorOption[] } | DoctorOption[]>(
      '/educator/hcp-names'
    );
    return Array.isArray(data) ? data : data?.data ?? [];
  },
  async getMedicines(): Promise<string[]> {
    const { data } = await apiClient.get<{ data?: any[] } | any[]>('/educator/medicines');
    const list = Array.isArray(data) ? data : data?.data ?? [];
    return Array.from(
      new Set(
        list
          .map((m: any) => String(m?.medicine_name || m?.name || '').trim())
          .filter(Boolean)
      )
    );
  },
  async getCompetitors(): Promise<string[]> {
    const { data } = await apiClient.get<{ data?: any[] } | any[]>('/educator/competitors');
    const list = Array.isArray(data) ? data : data?.data ?? [];
    return Array.from(
      new Set(
        list
          .map((c: any) => String(c?.compitetor_name || c?.name || '').trim())
          .filter(Boolean)
      )
    );
  },
  async getCampId(): Promise<{ camp_id?: number | string }> {
    const { data } = await apiClient.get<any>('/educator/camp-id');
    return { camp_id: data?.campId?.camp_id ?? data?.camp_id ?? '' };
  },
  async createPatientInquiry(formData: FormData): Promise<{ success?: boolean; message?: string }> {
    const { data } = await apiClient.post('/educator/patients', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },
  async uploadDocuments(formData: FormData): Promise<{ success?: boolean; message?: string }> {
    const { data } = await apiClient.post('/educator/upload-documents', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },
  async getMaxDay(patientId: number): Promise<{ max_day?: number | null; [key: string]: any }> {
    const { data } = await apiClient.get(`/educator/max-day/${patientId}`);
    return data;
  },
  async getFollowup(day: FollowupDay, patientId: number): Promise<{ success: boolean; data?: Record<string, any> }> {
    const { data } = await apiClient.get(`/educator/followups/day${day}/${patientId}`);
    return data;
  },
};

export function getRmPrivateFileUrl(rawPath?: string | null): string | null {
  if (!rawPath) return null;
  if (rawPath.startsWith('http://') || rawPath.startsWith('https://')) {
    return rawPath;
  }
  const clean = rawPath.replace(/^\/+/, '').replace(/^private\//, '');
  const base = (apiClient.defaults.baseURL || '').replace(/\/+$/, '');
  return `${base}/rm/private-file/${clean}`;
}

export const rmApi = {
  async getPatients(): Promise<PatientRecord[]> {
    const { data } = await apiClient.get<{ data?: PatientRecord[] }>('/rm/patients');
    return data?.data ?? [];
  },
  async getPatientById(id: number): Promise<PatientRecord> {
    const { data } = await apiClient.get<{ data?: PatientRecord }>(`/rm/patients/${id}`);
    return (data?.data ?? data) as PatientRecord;
  },
  async approvePatient(id: number): Promise<{ success: boolean; message: string }> {
    const { data } = await apiClient.post<{ success: boolean; message: string }>(
      '/rm/patients/approve',
      { id }
    );
    return data;
  },
  async rejectPatient(id: number): Promise<{ success: boolean; message: string }> {
    const { data } = await apiClient.post<{ success: boolean; message: string }>(
      '/rm/patients/reject',
      { id }
    );
    return data;
  },
  async getEducators(): Promise<any[]> {
    const { data } = await apiClient.post('/rm/educators-by-rm', {});
    return Array.isArray(data) ? data : data?.data ?? [];
  },
  async getCampsByEducator(educatorId: string): Promise<any[]> {
    const { data } = await apiClient.post('/rm/camps-by-educator', {
      educator_id: educatorId,
    });
    return Array.isArray(data) ? data : data?.data ?? [];
  },
  async getDoctorsByCamp(campId: string): Promise<any[]> {
    const { data } = await apiClient.post('/rm/doctors-by-camp', { camp_id: campId });
    return Array.isArray(data) ? data : data?.data ?? [];
  },
  async getPatientTable(filters: {
    from_date?: string;
    to_date?: string;
    educator?: string;
    campId?: string;
    doctor?: string;
    page?: number;
    per_page?: number;
  }): Promise<{ rows: any[]; total: number }> {
    const page = filters.page ?? 1;
    const perPage = filters.per_page ?? 15;
    const { data } = await apiClient.post('/rm/patient-table', {
      ...filters,
      start: (page - 1) * perPage,
      length: perPage,
    });
    if (Array.isArray(data)) return { rows: data, total: data.length };
    const rows = Array.isArray(data?.data) ? data.data : [];
    const total = Number(data?.recordsFiltered ?? data?.recordsTotal ?? rows.length);
    return { rows, total };
  },
  getExportUrl(filters: {
    fromDate?: string;
    toDate?: string;
    educator?: string;
    campId?: string;
    hcp?: string;
  }): string {
    const base = (apiClient.defaults.baseURL || '').replace(/\/+$/, '');
    const qs = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v) qs.append(k, v);
    });
    const query = qs.toString();
    return `${base}/rm/patients/export${query ? `?${query}` : ''}`;
  },
};

export const FOLLOWUP_DAYS = [3, 7, 15, 30, 45, 60, 90, 120, 150, 180] as const;
export type FollowupDay = (typeof FOLLOWUP_DAYS)[number];

export function getDigitalPrivateFileUrl(rawPath?: string | null): string | null {
  if (!rawPath) return null;
  if (rawPath.startsWith('http://') || rawPath.startsWith('https://')) {
    return rawPath;
  }
  const clean = rawPath.replace(/^\/+/, '').replace(/^private\//, '');
  const base = (apiClient.defaults.baseURL || '').replace(/\/+$/, '');
  return `${base}/digital-educator/private-file/${clean}`;
}

export const digitalApi = {
  async getPatients(): Promise<PatientRecord[]> {
    const { data } = await apiClient.get<{ data?: PatientRecord[] } | PatientRecord[]>(
      '/digital-educator/patients'
    );
    return Array.isArray(data) ? data : data?.data ?? [];
  },
  async getPatientById(id: number): Promise<PatientRecord> {
    const { data } = await apiClient.get<{ data?: PatientRecord }>(
      `/digital-educator/patients/${id}`
    );
    return (data?.data ?? data) as PatientRecord;
  },
  async getZones(): Promise<{ id: number; zone_name?: string; name?: string }[]> {
    const { data } = await apiClient.post('/digital-educator/zones', {});
    return Array.isArray(data) ? data : data?.data ?? [];
  },
  async getRmsByZone(zoneId: string): Promise<any[]> {
    const { data } = await apiClient.post('/digital-educator/rms-by-zone', { zone_id: zoneId });
    return Array.isArray(data) ? data : data?.data ?? [];
  },
  async getEducatorsByRm(zoneId: string, rmId: string): Promise<any[]> {
    const { data } = await apiClient.post('/digital-educator/educators-by-rm', {
      zone_id: zoneId,
      rm_id: rmId,
    });
    return Array.isArray(data) ? data : data?.data ?? [];
  },
  async getCampsByEducator(educatorId: string): Promise<any[]> {
    const { data } = await apiClient.post('/digital-educator/camps-by-educator', {
      educator_id: educatorId,
    });
    return Array.isArray(data) ? data : data?.data ?? [];
  },
  async getDoctorsByCamp(campId: string): Promise<any[]> {
    const { data } = await apiClient.post('/digital-educator/doctors-by-camp', {
      camp_id: campId,
    });
    return Array.isArray(data) ? data : data?.data ?? [];
  },
  async getPatientTable(filters: {
    from_date?: string;
    to_date?: string;
    zone?: string;
    rm?: string;
    educator?: string;
    campId?: string;
    doctor?: string;
    page?: number;
    per_page?: number;
  }): Promise<{ rows: any[]; total: number }> {
    const page = filters.page ?? 1;
    const perPage = filters.per_page ?? 15;
    const { data } = await apiClient.post('/digital-educator/patient-table', {
      ...filters,
      start: (page - 1) * perPage,
      length: perPage,
    });
    if (Array.isArray(data)) return { rows: data, total: data.length };
    const rows = Array.isArray(data?.data) ? data.data : [];
    const total = Number(data?.recordsFiltered ?? data?.recordsTotal ?? rows.length);
    return { rows, total };
  },
  getExportUrl(
    type: 'patients' | 'feedback',
    filters: {
      fromDate?: string;
      toDate?: string;
      zone?: string;
      rm?: string;
      educator?: string;
      educatorId?: string;
      campId?: string;
      hcp?: string;
    } = {}
  ): string {
    const base = (apiClient.defaults.baseURL || '').replace(/\/+$/, '');
    const qs = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v) qs.append(k, v);
    });
    const path =
      type === 'patients'
        ? '/digital-educator/patients/export'
        : '/digital-educator/feedback-report/export';
    const query = qs.toString();
    return `${base}${path}${query ? `?${query}` : ''}`;
  },
  async getEducatorsNames(): Promise<{ id: number; full_name: string }[]> {
    const { data } = await apiClient.get('/digital-educator/educators-name');
    return Array.isArray(data) ? data : data?.data ?? [];
  },
  async getFeedbackDetails(
    payload: {
      page?: number;
      perPage?: number;
      search?: string;
      fromDate?: string;
      toDate?: string;
      educatorId?: string;
    } = {}
  ): Promise<{ rows: any[]; total: number }> {
    const page = payload.page ?? 1;
    const perPage = payload.perPage ?? 10;
    const { data } = await apiClient.post('/digital-educator/feedback-details', {
      start: (page - 1) * perPage,
      length: perPage,
      search: { value: (payload.search ?? '').trim() },
      fromDate: payload.fromDate || undefined,
      toDate: payload.toDate || undefined,
      educatorId: payload.educatorId || undefined,
    });
    if (Array.isArray(data)) return { rows: data, total: data.length };
    const rows = Array.isArray(data?.data) ? data.data : [];
    const total = Number(data?.recordsFiltered ?? data?.recordsTotal ?? rows.length);
    return { rows, total };
  },
  async getHcpNames(): Promise<DoctorOption[]> {
    const { data } = await apiClient.get<{ data?: DoctorOption[] } | DoctorOption[]>(
      '/digital-educator/hcp-names'
    );
    return Array.isArray(data) ? data : data?.data ?? [];
  },
  async getPatientHclDetails(doctorId: string): Promise<any> {
    const { data } = await apiClient.post('/digital-educator/patient-hcl-details', {
      doctor_id: doctorId,
    });
    return data;
  },
  async getMedicines(): Promise<string[]> {
    const { data } = await apiClient.get<{ data?: any[] } | any[]>(
      '/digital-educator/medicines'
    );
    const list = Array.isArray(data) ? data : data?.data ?? [];
    return list
      .map((m: any) => (typeof m === 'string' ? m : m?.medicine_name || m?.name || ''))
      .filter(Boolean);
  },
  async getCompetitors(): Promise<string[]> {
    const { data } = await apiClient.get<{ data?: any[] } | any[]>(
      '/digital-educator/competitors'
    );
    const list = Array.isArray(data) ? data : data?.data ?? [];
    return list
      .map((c: any) => (typeof c === 'string' ? c : c?.compitetor_name || c?.name || ''))
      .filter(Boolean);
  },
  async createPatientInquiry(formData: FormData): Promise<{ success?: boolean; message?: string }> {
    const { data } = await apiClient.post('/digital-educator/patients', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },
  async getMaxDay(patientId: number): Promise<{ max_day?: number | null; [key: string]: any }> {
    const { data } = await apiClient.get<{ max_day?: number | null; [key: string]: any }>(
      `/digital-educator/max-day/${patientId}`
    );
    return data;
  },
  async getFollowup(day: FollowupDay, patientId: number): Promise<{ success: boolean; data?: Record<string, any> }> {
    const { data } = await apiClient.get<{ success: boolean; data?: Record<string, any> }>(
      `/digital-educator/followups/day${day}/${patientId}`
    );
    return data;
  },
  async saveFollowup(day: FollowupDay, payload: Record<string, any>): Promise<any> {
    const { data } = await apiClient.post(`/digital-educator/followups/day${day}`, payload);
    return data;
  },
};

export function getPmMisPrivateFileUrl(
  prefix: 'pm' | 'mis',
  rawPath?: string | null
): string | null {
  if (!rawPath) return null;
  if (rawPath.startsWith('http://') || rawPath.startsWith('https://')) {
    return rawPath;
  }
  const clean = rawPath.replace(/^\/+/, '').replace(/^private\//, '');
  const base = (apiClient.defaults.baseURL || '').replace(/\/+$/, '');
  return `${base}/${prefix}/private-file/${clean}`;
}

export const pmMisApi = {
  async getPatients(prefix: 'pm' | 'mis'): Promise<PatientRecord[]> {
    const { data } = await apiClient.get<{ data?: PatientRecord[] } | PatientRecord[]>(
      `/${prefix}/patients`
    );
    return Array.isArray(data) ? data : data?.data ?? [];
  },
  async getPatientById(prefix: 'pm' | 'mis', id: number): Promise<PatientRecord> {
    const { data } = await apiClient.get<{ data?: PatientRecord }>(
      `/${prefix}/patients/${id}`
    );
    return (data?.data ?? data) as PatientRecord;
  },
  async getZones(prefix: 'pm' | 'mis'): Promise<{ id: number; zone_name?: string; name?: string }[]> {
    const { data } = await apiClient.post(`/${prefix}/zones`, {});
    return Array.isArray(data) ? data : data?.data ?? [];
  },
  async getRmsByZone(prefix: 'pm' | 'mis', zoneId: string): Promise<any[]> {
    const { data } = await apiClient.post(`/${prefix}/rms-by-zone`, { zone_id: zoneId });
    return Array.isArray(data) ? data : data?.data ?? [];
  },
  async getEducatorsByRm(
    prefix: 'pm' | 'mis',
    zoneId: string,
    rmId: string
  ): Promise<any[]> {
    const { data } = await apiClient.post(`/${prefix}/educators-by-rm`, {
      zone_id: zoneId,
      rm_id: rmId,
    });
    return Array.isArray(data) ? data : data?.data ?? [];
  },
  async getCampsByEducator(prefix: 'pm' | 'mis', educatorId: string): Promise<any[]> {
    const { data } = await apiClient.post(`/${prefix}/camps-by-educator`, {
      educator_id: educatorId,
    });
    return Array.isArray(data) ? data : data?.data ?? [];
  },
  async getDoctorsByCamp(prefix: 'pm' | 'mis', campId: string): Promise<any[]> {
    const { data } = await apiClient.post(`/${prefix}/doctors-by-camp`, {
      camp_id: campId,
    });
    return Array.isArray(data) ? data : data?.data ?? [];
  },
  async getPatientTable(
    prefix: 'pm' | 'mis',
    filters: {
      from_date?: string;
      to_date?: string;
      zone?: string;
      rm?: string;
      educator?: string;
      campId?: string;
      doctor?: string;
      page?: number;
      per_page?: number;
    }
  ): Promise<{ rows: any[]; total: number }> {
    const page = filters.page ?? 1;
    const perPage = filters.per_page ?? 15;
    const { data } = await apiClient.post(`/${prefix}/patient-table`, {
      ...filters,
      start: (page - 1) * perPage,
      length: perPage,
    });
    if (Array.isArray(data)) {
      return { rows: data, total: data.length };
    }
    const rows = Array.isArray(data?.data) ? data.data : [];
    const total = Number(data?.recordsFiltered ?? data?.recordsTotal ?? rows.length);
    return { rows, total };
  },
  async getMaxDay(prefix: 'pm' | 'mis', patientId: number): Promise<{ max_day?: number | null }> {
    const { data } = await apiClient.get(`/${prefix}/max-day/${patientId}`);
    return data;
  },
  async getFollowup(
    prefix: 'pm' | 'mis',
    day: FollowupDay,
    patientId: number
  ): Promise<{ success: boolean; data?: Record<string, any> }> {
    const { data } = await apiClient.get(`/${prefix}/followups/day${day}/${patientId}`);
    return data;
  },
  getExportUrl(
    prefix: 'pm' | 'mis',
    type: 'patients' | 'daily',
    filters: {
      fromDate?: string;
      toDate?: string;
      zone?: string;
      rm?: string;
      educator?: string;
      campId?: string;
      hcp?: string;
    }
  ): string {
    const base = (apiClient.defaults.baseURL || '').replace(/\/+$/, '');
    const qs = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v) qs.append(k, v);
    });
    const path =
      type === 'patients'
        ? `/${prefix}/patients/export`
        : `/${prefix}/daily-report/export`;
    const query = qs.toString();
    return `${base}${path}${query ? `?${query}` : ''}`;
  },
  async getMonthlyCounseling(prefix: 'pm' | 'mis'): Promise<any> {
    const { data } = await apiClient.get(`/${prefix}/analytics/monthly-counseling`);
    return data;
  },
  async getTopEducators(prefix: 'pm' | 'mis'): Promise<any> {
    const { data } = await apiClient.get(`/${prefix}/analytics/top-educators`);
    return data;
  },
  async getCampDetails(
    prefix: 'pm' | 'mis',
    payload: { page?: number; perPage?: number; search?: string } = {}
  ): Promise<{ rows: any[]; total: number }> {
    const page = payload.page ?? 1;
    const perPage = payload.perPage ?? 10;
    const { data } = await apiClient.post(`/${prefix}/camp-details`, {
      start: (page - 1) * perPage,
      length: perPage,
      search: { value: (payload.search ?? '').trim() },
    });
    if (Array.isArray(data)) return { rows: data, total: data.length };
    const rows = Array.isArray(data?.data) ? data.data : [];
    const total = Number(data?.recordsFiltered ?? data?.recordsTotal ?? rows.length);
    return { rows, total };
  },
  async getFeedbackDetails(
    prefix: 'pm' | 'mis',
    payload: {
      page?: number;
      perPage?: number;
      search?: string;
      fromDate?: string;
      toDate?: string;
      educatorId?: string;
      digitalEducatorId?: string;
    } = {}
  ): Promise<{ rows: any[]; total: number }> {
    const page = payload.page ?? 1;
    const perPage = payload.perPage ?? 10;
    const { data } = await apiClient.post(`/${prefix}/feedback-details`, {
      start: (page - 1) * perPage,
      length: perPage,
      search: { value: (payload.search ?? '').trim() },
      fromDate: payload.fromDate || undefined,
      toDate: payload.toDate || undefined,
      educatorId: payload.educatorId || undefined,
      digitalEducatorId: payload.digitalEducatorId || undefined,
    });
    if (Array.isArray(data)) return { rows: data, total: data.length };
    const rows = Array.isArray(data?.data) ? data.data : [];
    const total = Number(data?.recordsFiltered ?? data?.recordsTotal ?? rows.length);
    return { rows, total };
  },
  getReportExportUrl(
    prefix: 'pm' | 'mis',
    type: 'camp' | 'feedback',
    filters: {
      fromDate?: string;
      toDate?: string;
      educatorId?: string;
      digitalEducatorId?: string;
    } = {}
  ): string {
    const base = (apiClient.defaults.baseURL || '').replace(/\/+$/, '');
    const qs = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v) qs.append(k, v);
    });
    const path =
      type === 'camp'
        ? `/${prefix}/camp-report/export`
        : `/${prefix}/feedback-report/export`;
    const query = qs.toString();
    return `${base}${path}${query ? `?${query}` : ''}`;
  },
  async getDirectoryList(
    prefix: 'pm' | 'mis',
    resource: 'educators' | 'digital-educators' | 'doctors' | 'rms' | 'medicines' | 'competitors',
    page = 1,
    perPage = 10,
    search = ''
  ): Promise<{ rows: any[]; total: number }> {
    const { data } = await apiClient.post(`/${prefix}/${resource}`, {
      start: (page - 1) * perPage,
      length: perPage,
      search: { value: search.trim() },
    });
    if (Array.isArray(data)) {
      return { rows: data, total: data.length };
    }
    const rows = Array.isArray(data?.data) ? data.data : [];
    const total = Number(data?.recordsFiltered ?? data?.recordsTotal ?? rows.length);
    return { rows, total };
  },
  async getStates(prefix: 'pm' | 'mis'): Promise<{ id: number; state: string }[]> {
    const { data } = await apiClient.post(`/${prefix}/states`, {});
    return Array.isArray(data) ? data : data?.data ?? [];
  },
  async getCities(prefix: 'pm' | 'mis', stateId: string): Promise<{ city_code: number; city_name: string }[]> {
    const { data } = await apiClient.post(`/${prefix}/cities`, { state: stateId });
    return Array.isArray(data) ? data : data?.data ?? [];
  },
  async createResource(
    prefix: 'pm' | 'mis',
    resource: 'educators' | 'digital-educators' | 'doctors' | 'rms' | 'medicines' | 'competitors',
    payload: Record<string, any> | FormData
  ): Promise<any> {
    const isForm = typeof FormData !== 'undefined' && payload instanceof FormData;
    const { data } = await apiClient.post(
      `/${prefix}/${resource}/create`,
      payload,
      isForm ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined
    );
    return data;
  },
  async updateResource(
    prefix: 'pm' | 'mis',
    resource: 'educators' | 'digital-educators' | 'doctors' | 'rms' | 'medicines' | 'competitors',
    payload: Record<string, any> | FormData
  ): Promise<any> {
    const isForm = typeof FormData !== 'undefined' && payload instanceof FormData;
    const { data } = await apiClient.post(
      `/${prefix}/${resource}/update`,
      payload,
      isForm ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined
    );
    return data;
  },
  async deleteResource(
    prefix: 'pm' | 'mis',
    resource: 'educators' | 'digital-educators' | 'doctors' | 'rms' | 'medicines' | 'competitors',
    id: number | string
  ): Promise<any> {
    const { data } = await apiClient.post(`/${prefix}/${resource}/delete/${id}`, {});
    return data;
  },
  async getMedicineHeaders(prefix: 'pm' | 'mis'): Promise<string[]> {
    const { data } = await apiClient.post(`/${prefix}/medicine-headers`, {});
    const list = Array.isArray(data) ? data : data?.data ?? [];
    return list
      .map((h: any) =>
        typeof h === 'string'
          ? h
          : String(h?.header ?? h?.medicine_header ?? h?.name ?? '')
      )
      .filter(Boolean);
  },
  async getAssignOptions(prefix: 'pm' | 'mis') {
    const [educators, digitalEducators, rms, doctors] = await Promise.all([
      apiClient.get(`/${prefix}/educators-names`).then((r) => (Array.isArray(r.data) ? r.data : [])),
      apiClient.get(`/${prefix}/digital-educators-names`).then((r) => (Array.isArray(r.data) ? r.data : [])),
      apiClient.get(`/${prefix}/rms-names`).then((r) => (Array.isArray(r.data) ? r.data : [])),
      apiClient.get(`/${prefix}/doctors-names`).then((r) => (Array.isArray(r.data) ? r.data : [])),
    ]);
    return { educators, digitalEducators, rms, doctors };
  },
  async assignEducatorToRm(prefix: 'pm' | 'mis', educator_id: number, rm_id: number) {
    const { data } = await apiClient.post(`/${prefix}/assign/educator-rm`, { educator_id, rm_id });
    return data;
  },
  async assignDigitalToRm(prefix: 'pm' | 'mis', educator_id: number, rm_id: number) {
    const { data } = await apiClient.post(`/${prefix}/assign/digital-rm`, { educator_id, rm_id });
    return data;
  },
  async assignDigitalToEducator(prefix: 'pm' | 'mis', educator_id: number, digital_educator_id: number) {
    const { data } = await apiClient.post(`/${prefix}/assign/digital-educator`, {
      educator_id,
      digital_educator_id,
    });
    return data;
  },
  async assignHcpToEducator(prefix: 'pm' | 'mis', hcp_id: number, educator_id: number) {
    const { data } = await apiClient.post(`/${prefix}/assign/hcp-educator`, { hcp_id, educator_id });
    return data;
  },
  async getAssignPatients(
    prefix: 'pm' | 'mis',
    page = 1,
    perPage = 10,
    search = ''
  ): Promise<{ rows: any[]; total: number }> {
    const { data } = await apiClient.post(`/${prefix}/assign/patients`, {
      start: (page - 1) * perPage,
      length: perPage,
      search: { value: search.trim() },
    });
    const rows = Array.isArray(data?.data) ? data.data : [];
    const total = Number(data?.recordsFiltered ?? data?.recordsTotal ?? rows.length);
    return { rows, total };
  },
  async assignDigitalToPatient(prefix: 'pm' | 'mis', uuid: string, digital_educator_id: number) {
    const { data } = await apiClient.post(`/${prefix}/assign/digital-patient`, {
      uuid,
      digital_educator_id,
    });
    return data;
  },
  async getFullAnalytics(prefix: 'pm' | 'mis', period: PeriodFilter = 'today') {
    const params = { period };
    const [monthly, topEducators, notEducators, gender, camp, bloodPressure, obesity, doctorNot] =
      await Promise.all([
        apiClient.get(`/${prefix}/analytics/monthly-counseling`, { params }).then((r) => r.data).catch(() => null),
        apiClient.get(`/${prefix}/analytics/top-educators`, { params }).then((r) => r.data).catch(() => null),
        apiClient.get(`/${prefix}/analytics/not-educators`, { params }).then((r) => r.data).catch(() => null),
        apiClient.get(`/${prefix}/analytics/gender-distribution`, { params }).then((r) => r.data).catch(() => null),
        apiClient.get(`/${prefix}/analytics/camp-distribution`, { params }).then((r) => r.data).catch(() => null),
        apiClient.get(`/${prefix}/analytics/blood-pressure`, { params }).then((r) => r.data).catch(() => null),
        apiClient.get(`/${prefix}/analytics/obesity-metrics`, { params }).then((r) => r.data).catch(() => null),
        apiClient.get(`/${prefix}/analytics/doctor-not-metrics`, { params }).then((r) => r.data).catch(() => null),
      ]);
    return { monthly, topEducators, notEducators, gender, camp, bloodPressure, obesity, doctorNot };
  },
};

export const analyticsApi = {
  async getEducatorAnalytics(period: PeriodFilter = 'all') {
    const params = { period };
    const [monthly, gender, camp, bloodPressure, obesity, doctor, doctorNot] =
      await Promise.all([
        apiClient.get('/educator/analytics/monthly-counseling', { params }).then((r) => r.data).catch(() => null),
        apiClient.get('/educator/analytics/gender-distribution', { params }).then((r) => r.data).catch(() => null),
        apiClient.get('/educator/analytics/camp-distribution', { params }).then((r) => r.data).catch(() => null),
        apiClient.get('/educator/analytics/blood-pressure', { params }).then((r) => r.data).catch(() => null),
        apiClient.get('/educator/analytics/obesity-metrics', { params }).then((r) => r.data).catch(() => null),
        apiClient.get('/educator/analytics/doctor-metrics', { params }).then((r) => r.data).catch(() => null),
        apiClient.get('/educator/analytics/doctor-not-metrics', { params }).then((r) => r.data).catch(() => null),
      ]);
    return { monthly, gender, camp, bloodPressure, obesity, doctor, doctorNot };
  },
  async getRmAnalytics(period: PeriodFilter = 'today') {
    const params = { period };
    const [monthly, topEducators, brand, camp, docMetrics, docNotMetrics] =
      await Promise.all([
        apiClient.get('/rm/analytics/monthly-counseling', { params }).then((r) => r.data).catch(() => null),
        apiClient.get('/rm/analytics/top-educators', { params }).then((r) => r.data).catch(() => null),
        apiClient.get('/rm/analytics/brand-distribution', { params }).then((r) => r.data).catch(() => null),
        apiClient.get('/rm/analytics/camp-distribution', { params }).then((r) => r.data).catch(() => null),
        apiClient.get('/rm/analytics/doc-metrics', { params }).then((r) => r.data).catch(() => null),
        apiClient.get('/rm/analytics/doc-not-metrics', { params }).then((r) => r.data).catch(() => null),
      ]);
    return { monthly, topEducators, brand, camp, docMetrics, docNotMetrics };
  },
  async getDigitalFeedbackReport(payload: Record<string, any> = {}): Promise<any[]> {
    const { data } = await apiClient.post('/digital-educator/feedback-details', payload);
    return Array.isArray(data) ? data : data?.data ?? [];
  },
};
