import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { getErrorMessage } from '../services/api';
import { authService } from '../services/authService';
import { otpService } from '../services/otpService';
import { Auth2 } from '../components/auth/Auth2';
import { ShieldCheck, Mail, ArrowLeft, RefreshCw, KeyRound } from 'lucide-react';

export const LoginPage: React.FC = () => {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // MFA State for DBA
  const [mfaChallenge, setMfaChallenge] = useState<{
    challengeId: string;
    email: string;
    maskedEmail: string;
  } | null>(null);
  const [otpCode, setOtpCode] = useState('');
  const [otpLoading, setOtpLoading] = useState(false);
  const [cooldown, setCooldown] = useState(60);
  const [canResend, setCanResend] = useState(false);

  const { login, completeMfaLogin, isAuthenticated, user, isAdmin, isDba } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthenticated && user) {
      if (user.role === 'ROLE_DBA_ADMIN' || isDba) {
        navigate('/dba/dashboard', { replace: true });
      } else if (user.role === 'ROLE_ADMIN' || isAdmin) {
        navigate('/admin/dashboard', { replace: true });
      } else {
        navigate('/dashboard', { replace: true });
      }
    }
  }, [isAuthenticated, user, isAdmin, isDba, navigate]);

  // Handle Resend Cooldown Timer
  useEffect(() => {
    let timer: ReturnType<typeof setInterval>;
    if (mfaChallenge && cooldown > 0) {
      timer = setInterval(() => {
        setCooldown((prev) => {
          if (prev <= 1) {
            setCanResend(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [mfaChallenge, cooldown]);

  const handleLogin = async (credentials: { username: string; password: string }) => {
    setError(null);
    setLoading(true);

    try {
      const response = await login(credentials);

      // Check if DBA MFA Challenge is returned
      if (response.status === 'MFA_REQUIRED' && response.challengeId) {
        setMfaChallenge({
          challengeId: response.challengeId,
          email: response.email || '',
          maskedEmail: response.maskedEmail || 'p***1@gmail.com',
        });
        setCooldown(60);
        setCanResend(false);
        setOtpCode('');
        return;
      }

      // Standard login redirect
      const currentUser = authService.getCurrentUser();
      if (currentUser?.role === 'ROLE_DBA_ADMIN') {
        navigate('/dba/dashboard', { replace: true });
      } else if (currentUser?.role === 'ROLE_ADMIN') {
        navigate('/admin/dashboard', { replace: true });
      } else {
        navigate('/dashboard', { replace: true });
      }
    } catch (err: unknown) {
      setError(getErrorMessage(err));
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mfaChallenge || !otpCode.trim()) return;

    setError(null);
    setOtpLoading(true);

    try {
      const verifyResponse = await otpService.verifyMfa(mfaChallenge.challengeId, otpCode.trim());
      completeMfaLogin(verifyResponse);
      navigate('/dba/dashboard', { replace: true });
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setOtpLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (!mfaChallenge || !canResend) return;

    setError(null);
    setOtpLoading(true);

    try {
      const res = await otpService.resendMfa(mfaChallenge.challengeId);
      setMfaChallenge({
        challengeId: res.challengeId,
        email: res.email,
        maskedEmail: res.maskedEmail,
      });
      setCooldown(60);
      setCanResend(false);
      setOtpCode('');
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setOtpLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError(null);
    try {
      const { authorizationUrl } = await authService.getGoogleAuthUrl();
      if (!authorizationUrl) {
        throw new Error('Google authorization URL was not received.');
      }
      window.location.href = authorizationUrl;
    } catch (err: unknown) {
      const msg = getErrorMessage(err);
      setError(msg);
      throw new Error(msg);
    }
  };

  // If DBA MFA Challenge is active, render exclusive secure OTP screen
  if (mfaChallenge) {
    return (
      <div className="min-h-screen bg-[#F7F6FA] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-xl border border-[#E5E1F0] overflow-hidden">
          {/* Header */}
          <div className="bg-[#1E192D] p-6 text-center text-white">
            <div className="w-14 h-14 bg-[#30264A] rounded-2xl flex items-center justify-center mx-auto mb-3 border border-[#5B4886]">
              <ShieldCheck className="w-8 h-8 text-[#8B7CE8]" />
            </div>
            <h2 className="text-xl font-bold tracking-tight">Database Administrator Access</h2>
            <p className="text-xs text-[#8B7CE8] mt-1 font-medium">Two-Factor Authentication (Email OTP)</p>
          </div>

          {/* Form */}
          <form onSubmit={handleVerifyOtp} className="p-8">
            <div className="flex items-start gap-3 p-3.5 bg-[#F0EDFF] rounded-xl border border-[#D5CCF5] mb-6">
              <Mail className="w-5 h-5 text-[#5B4886] shrink-0 mt-0.5" />
              <div className="text-xs text-[#30264A] leading-relaxed">
                A 6-digit verification code has been dispatched to your pre-registered DBA email:
                <div className="font-semibold text-sm mt-0.5 font-mono">{mfaChallenge.maskedEmail}</div>
              </div>
            </div>

            {error && (
              <div className="mb-5 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                <span>{error}</span>
              </div>
            )}

            <div className="mb-6">
              <label className="block text-xs font-semibold text-[#30264A] uppercase tracking-wider mb-2">
                6-Digit Security Code
              </label>
              <div className="relative">
                <KeyRound className="w-5 h-5 text-[#8C849E] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="000000"
                  autoFocus
                  className="w-full pl-11 pr-4 py-3 bg-[#FAF9FC] border border-[#D5CCF5] rounded-xl font-mono text-2xl tracking-[0.4em] text-center text-[#1E192D] focus:outline-none focus:ring-2 focus:ring-[#5B4886] focus:border-transparent transition-all"
                />
              </div>
              <p className="text-[11px] text-[#8C849E] mt-1.5 text-center">
                Code expires in 5 minutes &bull; Maximum 5 attempts
              </p>
            </div>

            <button
              type="submit"
              disabled={otpLoading || otpCode.length !== 6}
              className="w-full py-3 px-4 bg-[#5B4886] hover:bg-[#4A3A70] text-white font-medium rounded-xl text-sm transition-all duration-200 shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {otpLoading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Verifying Credentials...</span>
                </>
              ) : (
                <span>Verify & Enter DBA Console</span>
              )}
            </button>

            <div className="mt-6 pt-4 border-t border-[#ECE8F5] flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => setMfaChallenge(null)}
                className="text-[#6B6280] hover:text-[#1E192D] flex items-center gap-1.5 font-medium transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to login</span>
              </button>

              <button
                type="button"
                onClick={handleResendOtp}
                disabled={!canResend || otpLoading}
                className="text-[#5B4886] hover:text-[#30264A] disabled:text-[#A9A2BA] font-medium transition-colors"
              >
                {canResend ? 'Resend OTP' : `Resend code in ${cooldown}s`}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <Auth2
      onLogin={handleLogin}
      onGoogleLogin={handleGoogleLogin}
      error={error}
      loading={loading}
      onClearError={() => setError(null)}
    />
  );
};
