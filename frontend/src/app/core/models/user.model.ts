export interface User {
  id: number;
  username: string;
  email: string;
  online: boolean;
  lastSeen?: string;
  bio?: string;
  avatarUrl?: string;
  phoneNumber?: string;
  role?: 'OWNER' | 'ADMIN' | 'MEMBER';
}

export interface AuthResponse {
  token: string;
  type: string;
  userId: number;
  username: string;
  email: string;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
}
