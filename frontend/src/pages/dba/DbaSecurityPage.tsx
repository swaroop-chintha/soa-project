import React, { useState, useEffect } from 'react';
import { dbaService } from '../../services/dbaService';
import { AuditLog } from '../../types/dba';
import { getErrorMessage } from '../../services/api';
import {
  ShieldCheck,
  KeyRound,
  RefreshCw,
  CheckCircle2
} from 'lucide-react';

export const DbaSecurityPage: React.FC = () => {
  const [events, setEvents] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchSecurityEvents = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await dbaService.getSecurityEvents();
      setEvents(res);
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSecurityEvents();
  }, []);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-[#211D2B]">Security & Account Governance</h1>
        <p className="text-xs text-[#6B6280] mt-1">
          Cryptographic enforcement, two-factor authentication policies, and platform security telemetry.
        </p>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs">
          {error}
        </div>
      )}

      {/* Security Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Designated DBA Identity Card */}
        <div className="bg-white p-6 rounded-2xl border border-[#E5E1F0] shadow-sm space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#F0EDFF] text-[#5B4886] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-sm text-[#211D2B]">Designated DBA Identity</h2>
              <p className="text-xs text-[#6B6280]">Primary database administrator authority.</p>
            </div>
          </div>

          <div className="space-y-2.5 pt-2 text-xs">
            <div className="flex justify-between py-2 border-b border-[#ECE8F5]">
              <span className="text-[#6B6280]">Pre-registered Email</span>
              <span className="font-mono font-semibold text-[#211D2B]">maheshpavan811@gmail.com</span>
            </div>
            <div className="flex justify-between py-2 border-b border-[#ECE8F5]">
              <span className="text-[#6B6280]">Privileged Role</span>
              <span className="font-mono font-bold text-[#5B4886] px-2 py-0.5 rounded bg-[#F0EDFF]">
                ROLE_DBA_ADMIN
              </span>
            </div>
            <div className="flex justify-between py-2 border-b border-[#ECE8F5]">
              <span className="text-[#6B6280]">MFA Enforcement</span>
              <span className="font-semibold text-emerald-600 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Mandatory Email OTP</span>
              </span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-[#6B6280]">Password Storage</span>
              <span className="font-mono text-[#211D2B]">BCrypt (Cost Factor 10)</span>
            </div>
          </div>
        </div>

        {/* OTP Policy Parameters */}
        <div className="bg-white p-6 rounded-2xl border border-[#E5E1F0] shadow-sm space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-[#5B4886] flex items-center justify-center shrink-0">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-sm text-[#211D2B]">Email OTP Policy Parameters</h2>
              <p className="text-xs text-[#6B6280]">Zero-trust MFA challenge specifications.</p>
            </div>
          </div>

          <div className="space-y-2.5 pt-2 text-xs">
            <div className="flex justify-between py-2 border-b border-[#ECE8F5]">
              <span className="text-[#6B6280]">Code Complexity</span>
              <span className="font-semibold text-[#211D2B]">6-Digit Cryptographic (SecureRandom)</span>
            </div>
            <div className="flex justify-between py-2 border-b border-[#ECE8F5]">
              <span className="text-[#6B6280]">Challenge Expiry</span>
              <span className="font-semibold text-[#211D2B]">5 Minutes (300 seconds)</span>
            </div>
            <div className="flex justify-between py-2 border-b border-[#ECE8F5]">
              <span className="text-[#6B6280]">Maximum Verification Attempts</span>
              <span className="font-semibold text-amber-700">5 Attempts before lockout</span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-[#6B6280]">Resend Cooldown</span>
              <span className="font-semibold text-[#211D2B]">60 Seconds enforced at API Gateway</span>
            </div>
          </div>
        </div>
      </div>

      {/* Security Audit Events */}
      <div className="bg-white rounded-2xl border border-[#E5E1F0] shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E5E1F0] flex items-center justify-between">
          <div>
            <h3 className="font-bold text-sm text-[#211D2B]">Security Events & Anomaly Telemetry</h3>
            <p className="text-xs text-[#6B6280]">Real-time detection of failed logins, MFA challenges, and credential status changes.</p>
          </div>
          <button
            onClick={fetchSecurityEvents}
            className="p-2 border border-[#E5E1F0] text-[#6B6280] hover:text-[#5B4886] hover:bg-[#F0EDFF] rounded-lg transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF9FC] text-[#8C849E] uppercase font-bold text-[10px] tracking-wider border-b border-[#E5E1F0]">
              <tr>
                <th className="px-6 py-3.5">Event ID</th>
                <th className="px-6 py-3.5">Subject</th>
                <th className="px-6 py-3.5">Event Type</th>
                <th className="px-6 py-3.5">Outcome</th>
                <th className="px-6 py-3.5">Timestamp</th>
                <th className="px-6 py-3.5">Context</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECE8F5]">
              {events.length > 0 ? (
                events.map((ev) => (
                  <tr key={ev.id} className="hover:bg-[#FAF9FC] transition-colors">
                    <td className="px-6 py-3.5 text-[#8C849E] font-mono text-[11px]">#{ev.id}</td>
                    <td className="px-6 py-3.5 font-semibold text-[#211D2B]">{ev.actorUsername}</td>
                    <td className="px-6 py-3.5">
                      <span className="px-2.5 py-1 rounded-md text-[11px] font-mono font-medium bg-purple-50 text-[#5B4886]">
                        {ev.actionType}
                      </span>
                    </td>
                    <td className="px-6 py-3.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          ev.outcome === 'SUCCESS'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {ev.outcome}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-[#8C849E] whitespace-nowrap">
                      {ev.createdAt ? new Date(ev.createdAt).toLocaleString() : '-'}
                    </td>
                    <td className="px-6 py-3.5 text-[#6B6280] max-w-sm truncate">
                      {ev.metadata || '-'}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-[#8C849E]">
                    No security events flagged.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
