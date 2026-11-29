import { api } from './api';
import { LoginResponse, MfaChallengeResponse } from '../types/auth';

export const otpService = {
  async verifyMfa(challengeId: string, otpCode: string): Promise<LoginResponse> {
    const response = await api.post<LoginResponse>('/auth/mfa/verify', { challengeId, otpCode });
    return response.data;
  },

  async resendMfa(challengeId: string): Promise<MfaChallengeResponse> {
    const response = await api.post<MfaChallengeResponse>('/auth/mfa/resend', { challengeId });
    return response.data;
  },

  async generateOtp(email: string): Promise<MfaChallengeResponse> {
    const response = await api.post<MfaChallengeResponse>('/otp/generate', { email });
    return response.data;
  }
};
