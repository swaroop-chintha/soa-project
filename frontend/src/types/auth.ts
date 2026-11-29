export interface LoginRequest {
  username: string;
  password: string;
}

export interface RegisterRequest {
  fullName?: string;
  username: string;
  email: string;
  password: string;
}

export interface LoginResponse {
  token?: string;
  type?: string;
  username?: string;
  role?: string;
  expiresInMs?: number;
  status?: string;
  challengeId?: string;
  email?: string;
  maskedEmail?: string;
  message?: string;
}

export interface UserSession {
  token: string;
  username: string;
  role: string;
}

export interface MfaVerifyRequest {
  challengeId: string;
  otpCode: string;
}

export interface MfaChallengeResponse {
  status: string;
  challengeId: string;
  email: string;
  maskedEmail: string;
  message: string;
  role: string;
  expiresInSeconds: number;
  cooldownSeconds: number;
}
