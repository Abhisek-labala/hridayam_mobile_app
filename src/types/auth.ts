export type UserRole = 'educator' | 'rm' | 'digitaleducator' | 'pm' | 'mis';

export type AuthGuard = 'api' | 'api_rm';

export type LoginType = 'user' | 'rm';

export interface AuthUser {
  id: number;
  emp_id: string | null;
  full_name: string | null;
  email: string | null;
  user_name: string | null;
  mobile: string | null;
  zone_id?: number | null;
  role?: UserRole;
  profile_pic?: string | null;
}

export interface LoginRequest {
  email: string;
  password: string;
  login_type?: LoginType;
}

export interface LoginResponse {
  status: boolean;
  access_token: string;
  token_type: 'bearer';
  expires_in: number;
  guard: AuthGuard;
  role: UserRole;
  user: AuthUser;
}

export interface MeResponse {
  status: boolean;
  guard: AuthGuard;
  role: UserRole;
  user: AuthUser;
}
