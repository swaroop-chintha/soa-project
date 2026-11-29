import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { dbaService } from '../../services/dbaService';
import { DbaOverview } from '../../types/dba';
import { getErrorMessage } from '../../services/api';
import { SplitText } from '../../components/animations/SplitText';
import { CountUp } from '../../components/animations/CountUp';
import { AnimatedContent } from '../../components/animations/AnimatedContent';
import {
  Users,
  UserCheck,
  UserX,
  UserPlus,
  Activity,
  CheckCircle2,
  XCircle,
  FileText,
  Clock,
  ArrowRight,
  RefreshCw,
  Check,
  X
} from 'lucide-react';

export const DbaDashboardPage: React.FC = () => {
  const [data, setData] = useState<DbaOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchOverview = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await dbaService.getOverview();
      setData(res);
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOverview();
  }, []);

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#211D2B]">
            <SplitText text="DBA Governance Overview" delay={25} />
          </h1>
          <p className="text-xs text-[#6B6280] mt-1">
            Real-time administrator provisioning, operational throughput, and tamper-evident audit records.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchOverview}
            disabled={loading}
            className="p-2.5 bg-white border border-[#E5E1F0] hover:bg-[#F0EDFF] text-[#5B4886] rounded-xl text-xs font-medium transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <Link
            to="/dba/admins/create"
            className="px-4 py-2.5 bg-[#5B4886] hover:bg-[#4A3A70] text-white rounded-xl text-xs font-medium transition-all shadow-sm hover:shadow flex items-center gap-2 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>Create Administrator</span>
          </Link>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs">
          {error}
        </div>
      )}

      {/* Account Metrics Section */}
      <div>
        <h2 className="text-xs font-bold text-[#8C849E] uppercase tracking-wider mb-4">
          Administrator Accounts
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <AnimatedContent delay={0}>
            <div className="bg-white p-5 rounded-xl border border-[#E5E1F0] shadow-subtle transition-all duration-200 hover:border-[#D4C7F5] hover:shadow-sm hover:-translate-y-0.5">
              <div className="flex items-center justify-between text-[#8C849E] mb-2">
                <span className="text-xs font-semibold">Total Admins</span>
                <div className="w-7 h-7 rounded-lg bg-[#F0EDFF] text-[#5B4886] flex items-center justify-center shrink-0">
                  <Users className="w-3.5 h-3.5" />
                </div>
              </div>
              <div className="text-2xl font-bold text-[#211D2B]">
                <CountUp to={data?.totalAdminsCreated ?? 0} />
              </div>
              <div className="text-[11px] text-[#6B6280] mt-1">Provisioned by DBA</div>
            </div>
          </AnimatedContent>

          <AnimatedContent delay={30}>
            <div className="bg-white p-5 rounded-xl border border-[#E5E1F0] shadow-subtle transition-all duration-200 hover:border-[#D4C7F5] hover:shadow-sm hover:-translate-y-0.5">
              <div className="flex items-center justify-between text-[#8C849E] mb-2">
                <span className="text-xs font-semibold">Active Admins</span>
                <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <UserCheck className="w-3.5 h-3.5" />
                </div>
              </div>
              <div className="text-2xl font-bold text-emerald-700">
                <CountUp to={data?.activeAdmins ?? 0} />
              </div>
              <div className="text-[11px] text-emerald-600 mt-1">Authorized for operations</div>
            </div>
          </AnimatedContent>

          <AnimatedContent delay={60}>
            <div className="bg-white p-5 rounded-xl border border-[#E5E1F0] shadow-subtle transition-all duration-200 hover:border-[#D4C7F5] hover:shadow-sm hover:-translate-y-0.5">
              <div className="flex items-center justify-between text-[#8C849E] mb-2">
                <span className="text-xs font-semibold">Deactivated</span>
                <div className="w-7 h-7 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                  <UserX className="w-3.5 h-3.5" />
                </div>
              </div>
              <div className="text-2xl font-bold text-rose-700">
                <CountUp to={data?.deactivatedAdmins ?? 0} />
              </div>
              <div className="text-[11px] text-rose-600 mt-1">Access revoked</div>
            </div>
          </AnimatedContent>

          <AnimatedContent delay={90}>
            <div className="bg-white p-5 rounded-xl border border-[#E5E1F0] shadow-subtle transition-all duration-200 hover:border-[#D4C7F5] hover:shadow-sm hover:-translate-y-0.5">
              <div className="flex items-center justify-between text-[#8C849E] mb-2">
                <span className="text-xs font-semibold">Created Month</span>
                <div className="w-7 h-7 rounded-lg bg-[#F0EDFF] text-[#8B7CE8] flex items-center justify-center shrink-0">
                  <Clock className="w-3.5 h-3.5" />
                </div>
              </div>
              <div className="text-2xl font-bold text-[#30264A]">
                <CountUp to={data?.adminsCreatedThisMonth ?? 0} />
              </div>
              <div className="text-[11px] text-[#6B6280] mt-1">Current billing period</div>
            </div>
          </AnimatedContent>

          <AnimatedContent delay={120}>
            <div className="bg-white p-5 rounded-xl border border-[#E5E1F0] shadow-subtle transition-all duration-200 hover:border-[#D4C7F5] hover:shadow-sm hover:-translate-y-0.5">
              <div className="flex items-center justify-between text-[#8C849E] mb-2">
                <span className="text-xs font-semibold">Recent Logins</span>
                <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <Activity className="w-3.5 h-3.5" />
                </div>
              </div>
              <div className="text-2xl font-bold text-blue-700">
                <CountUp to={data?.adminsWithRecentLogin ?? 0} />
              </div>
              <div className="text-[11px] text-[#6B6280] mt-1">Active within 7 days</div>
            </div>
          </AnimatedContent>

          <AnimatedContent delay={150}>
            <div className="bg-white p-5 rounded-xl border border-[#E5E1F0] shadow-subtle transition-all duration-200 hover:border-[#D4C7F5] hover:shadow-sm hover:-translate-y-0.5">
              <div className="flex items-center justify-between text-[#8C849E] mb-2">
                <span className="text-xs font-semibold">Never Logged In</span>
                <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                  <Clock className="w-3.5 h-3.5" />
                </div>
              </div>
              <div className="text-2xl font-bold text-amber-700">
                <CountUp to={data?.adminsNeverLoggedIn ?? 0} />
              </div>
              <div className="text-[11px] text-[#6B6280] mt-1">Pending initial access</div>
            </div>
          </AnimatedContent>
        </div>
      </div>

      {/* Operational Activity Metrics Section */}
      <div>
        <h2 className="text-xs font-bold text-[#8C849E] uppercase tracking-wider mb-4">
          Administrative Actions Throughput
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <AnimatedContent delay={0}>
            <div className="bg-white p-5 rounded-xl border border-[#E5E1F0] shadow-subtle flex items-center gap-3.5 transition-all duration-200 hover:border-[#D4C7F5] hover:shadow-sm hover:-translate-y-0.5">
              <div className="w-10 h-10 rounded-lg bg-[#F0EDFF] text-[#5B4886] flex items-center justify-center shrink-0">
                <Activity className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs text-[#6B6280] font-medium">Total Admin Actions</div>
                <div className="text-xl font-bold text-[#211D2B] mt-0.5">
                  <CountUp to={data?.totalAdminActions ?? 0} />
                </div>
                <div className="text-[10px] text-[#8C849E]">Audit events recorded</div>
              </div>
            </div>
          </AnimatedContent>

          <AnimatedContent delay={40}>
            <div className="bg-white p-5 rounded-xl border border-[#E5E1F0] shadow-subtle flex items-center gap-3.5 transition-all duration-200 hover:border-[#D4C7F5] hover:shadow-sm hover:-translate-y-0.5">
              <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs text-[#6B6280] font-medium">Claims Approved</div>
                <div className="text-xl font-bold text-emerald-700 mt-0.5">
                  <CountUp to={data?.claimsApproved ?? 0} />
                </div>
                <div className="text-[10px] text-emerald-600">Sanctioned by administrators</div>
              </div>
            </div>
          </AnimatedContent>

          <AnimatedContent delay={80}>
            <div className="bg-white p-5 rounded-xl border border-[#E5E1F0] shadow-subtle flex items-center gap-3.5 transition-all duration-200 hover:border-[#D4C7F5] hover:shadow-sm hover:-translate-y-0.5">
              <div className="w-10 h-10 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <XCircle className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs text-[#6B6280] font-medium">Claims Rejected</div>
                <div className="text-xl font-bold text-rose-700 mt-0.5">
                  <CountUp to={data?.claimsRejected ?? 0} />
                </div>
                <div className="text-[10px] text-rose-600">Exclusions / limits reached</div>
              </div>
            </div>
          </AnimatedContent>

          <AnimatedContent delay={120}>
            <div className="bg-white p-5 rounded-xl border border-[#E5E1F0] shadow-subtle flex items-center gap-3.5 transition-all duration-200 hover:border-[#D4C7F5] hover:shadow-sm hover:-translate-y-0.5">
              <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs text-[#6B6280] font-medium">Policies Created</div>
                <div className="text-xl font-bold text-indigo-700 mt-0.5">
                  <CountUp to={data?.policiesCreated ?? 0} />
                </div>
                <div className="text-[10px] text-indigo-600">Product configurations</div>
              </div>
            </div>
          </AnimatedContent>
        </div>
      </div>

      {/* Recent Activity Table */}
      <div className="bg-white rounded-2xl border border-[#E5E1F0] shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E5E1F0] flex items-center justify-between">
          <div>
            <h3 className="font-bold text-sm text-[#211D2B]">Recent Administrative Activity</h3>
            <p className="text-xs text-[#6B6280]">Live stream of verified audit events from PostgreSQL audit trail.</p>
          </div>
          <Link
            to="/dba/audit-logs"
            className="text-xs font-semibold text-[#5B4886] hover:text-[#30264A] flex items-center gap-1 cursor-pointer"
          >
            <span>View all audit logs</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF9FC] text-[#8C849E] uppercase font-bold text-[10px] tracking-wider border-b border-[#E5E1F0]">
              <tr>
                <th className="px-6 py-3.5">Actor</th>
                <th className="px-6 py-3.5">Action Type</th>
                <th className="px-6 py-3.5">Target</th>
                <th className="px-6 py-3.5">Outcome</th>
                <th className="px-6 py-3.5">Timestamp</th>
                <th className="px-6 py-3.5">Metadata</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECE8F5]">
              {data?.recentActivity && data.recentActivity.length > 0 ? (
                data.recentActivity.map((log) => (
                  <tr key={log.id} className="hover:bg-[#FAF9FC] transition-colors">
                    <td className="px-6 py-3.5 font-semibold text-[#211D2B]">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-[#F0EDFF] text-[#5B4886] flex items-center justify-center font-bold text-[10px]">
                          {log.actorUsername ? log.actorUsername.charAt(0).toUpperCase() : 'U'}
                        </span>
                        <span>{log.actorUsername}</span>
                      </div>
                    </td>
                    <td className="px-6 py-3.5">
                      <span className="px-2.5 py-1 rounded-md text-[11px] font-mono font-medium bg-[#F0EDFF] text-[#5B4886]">
                        {log.actionType}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-[#6B6280]">
                      {log.targetType ? `${log.targetType}: ${log.targetId || '-'}` : '-'}
                    </td>
                    <td className="px-6 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          log.outcome === 'SUCCESS'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                            : 'bg-rose-50 text-rose-700 border-rose-200/80'
                        }`}
                      >
                        {log.outcome === 'SUCCESS' ? (
                          <Check size={10} strokeWidth={2.5} className="text-emerald-700" />
                        ) : (
                          <X size={10} strokeWidth={2.5} className="text-rose-700" />
                        )}
                        <span>{log.outcome}</span>
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-[#8C849E] whitespace-nowrap">
                      {log.createdAt ? new Date(log.createdAt).toLocaleString() : '-'}
                    </td>
                    <td className="px-6 py-3.5 text-[#6B6280] max-w-xs truncate">
                      {log.metadata || '-'}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-[#8C849E]">
                    No recent audit activity found.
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
