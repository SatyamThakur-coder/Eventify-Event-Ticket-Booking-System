import { api } from './api';
import type { User } from '../types';

interface AuthResponse {
  token: string;
  user: User;
}

export async function loginUser(email: string, password: string): Promise<AuthResponse> {
  const res = await api.post<{ success: boolean; data: AuthResponse }>('/auth/login', {
    email,
    password,
  });
  return res.data.data;
}

export async function registerUser(
  name: string,
  email: string,
  password: string,
): Promise<AuthResponse> {
  const res = await api.post<{ success: boolean; data: AuthResponse }>('/auth/register', {
    name,
    email,
    password,
  });
  return res.data.data;
}

export async function fetchCurrentUser(): Promise<User> {
  const res = await api.get<{ success: boolean; data: { user: User } }>('/auth/me');
  return res.data.data.user;
}
