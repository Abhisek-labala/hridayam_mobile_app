import { apiClient } from '@/src/api/client';
import type { LoginRequest, LoginResponse, MeResponse } from '@/src/types/auth';

export const authApi = {
  async login(payload: LoginRequest): Promise<LoginResponse> {
    const { data } = await apiClient.post<LoginResponse>('/auth/login', payload);
    return data;
  },

  async me(): Promise<MeResponse> {
    const { data } = await apiClient.get<MeResponse>('/auth/me');
    return data;
  },

  async logout(): Promise<void> {
    await apiClient.post('/auth/logout');
  },

  async changePassword(payload: {
    currentPassword: string;
    newPassword: string;
  }): Promise<{ status: boolean; message: string }> {
    const { data } = await apiClient.post<{ status: boolean; message: string }>(
      '/auth/change-password',
      payload
    );
    return data;
  },
};
