import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { dbaService } from '../../services/dbaService';
import { AdminUser, AuditLog } from '../../types/dba';
import { getErrorMessage } from '../../services/api';
import {
  ArrowLeft,
  User,
  Clock,
  CheckCircle2,
  XCircle,
  FileText,
  Activity,
  Calendar,
  AlertCircle,
  RefreshCw
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';

export const DbaAdminDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [activity, setActivity] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDetails = async () => {
    if (!id) return;
    try {
      setLoading(true);
      setError(null);
      const adminData = await dbaService.getAdminById(Number(id));
      const activityData = await dbaService.getAdminActivity(Number(id));
      setAdmin(adminData);
      setActivity(activityData);
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetails();
  }, [id]);

  // Derived Performance Metrics
  const claimsApproved = activity.filter((l) => l.actionType === 'CLAIM_APPROVED').length;
  const claimsRejected = activity.filter((l) => l.actionType === 'CLAIM_REJECTED').length;
  const policiesCreated = activity.filter((l) => l.actionType === 'POLICY_CREATED').length;
  const totalActions = activity.length;

  const chartData = [
    { name: 'Approved Claims', value: claimsApproved || 1, color: '#10B981' },
    { name: 'Rejected Claims', value: claimsRejected || 0, color: '#EF4444' },
    { name: 'Policies Configured', value: policiesCreated || 0, color: '#6366F1' },
  ].filter((d) => d.value > 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-20 text-[#6B6280] gap-2 text-xs">
        <RefreshCw className="w-5 h-5 animate-spin text-[#5B4886]" />
        <span>Loading administrator profile & activity logs...</span>
      </div>
    );
  }

  if (error || !admin) {
    return (
      <div className="p-6 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-xs">
        {error || 'Administrator record not found.'}
        <div className="mt-3">
          <Link to="/dba/admins" className="text-[#5B4886] font-bold underline">
            Return to Directory
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Navigation & Header */}
      <div>
        <Link
          to="/dba/admins"
          className="text-xs font-semibold text-[#5B4886] hover:text-[#30264A] flex items-center gap-1.5 mb-3 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Administrators Directory</span>
        </Link>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#F0EDFF] text-[#5B4886] flex items-center justify-center font-bold text-lg">
              {admin.fullName ? admin.fullName.charAt(0).toUpperCase() : 'A'}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#211D2B]">{admin.fullName || admin.username}</h1>
              <div className="text-xs text-[#6B6280] font-mono mt-0.5">{admin.email}</div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold ${
                admin.accountStatus === 'ACTIVE'
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-rose-50 text-rose-700 border border-rose-200'
              }`}
            >
              {admin.accountStatus}
            </span>
            <span className="px-3 py-1 rounded-lg text-xs font-mono font-bold bg-[#1E192D] text-[#8B7CE8]">
              {admin.role}
            </span>
          </div>
        </div>
      </div>

      {/* Account Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-[#E5E1F0] shadow-sm">
          <div className="flex items-center justify-between text-[#8C849E] mb-1">
            <span className="text-xs">Administrator ID</span>
            <User className="w-4 h-4 text-[#5B4886]" />
          </div>
          <div className="text-lg font-bold text-[#211D2B]">#{admin.id}</div>
          <div className="text-[11px] text-[#6B6280] font-mono mt-0.5">@{admin.username}</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#E5E1F0] shadow-sm">
          <div className="flex items-center justify-between text-[#8C849E] mb-1">
            <span className="text-xs">Provisioned Date</span>
            <Calendar className="w-4 h-4 text-[#8B7CE8]" />
          </div>
          <div className="text-sm font-bold text-[#211D2B]">
            {admin.createdAt ? new Date(admin.createdAt).toLocaleDateString() : '-'}
          </div>
          <div className="text-[11px] text-[#6B6280] mt-0.5">DBA Authorized</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#E5E1F0] shadow-sm">
          <div className="flex items-center justify-between text-[#8C849E] mb-1">
            <span className="text-xs">Last Successful Login</span>
            <Clock className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-sm font-bold text-[#211D2B]">
            {admin.lastLoginAt ? new Date(admin.lastLoginAt).toLocaleString() : 'Never'}
          </div>
          <div className="text-[11px] text-[#6B6280] mt-0.5">Auth Boundary</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#E5E1F0] shadow-sm">
          <div className="flex items-center justify-between text-[#8C849E] mb-1">
            <span className="text-xs">Failed Login Attempts</span>
            <AlertCircle className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-lg font-bold text-[#211D2B]">{admin.failedLoginAttempts ?? 0}</div>
          <div className="text-[11px] text-emerald-600 mt-0.5">Account Unlocked</div>
        </div>
      </div>

      {/* Operational Metrics & Visualizations */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Metric Summaries */}
        <div className="space-y-4">
          <div className="bg-white p-5 rounded-2xl border border-[#E5E1F0] shadow-sm flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-[#5B4886] flex items-center justify-center shrink-0">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-[#6B6280]">Total Attributed Actions</div>
              <div className="text-xl font-bold text-[#211D2B]">{totalActions}</div>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-[#E5E1F0] shadow-sm flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-[#6B6280]">Claims Approved</div>
              <div className="text-xl font-bold text-emerald-700">{claimsApproved}</div>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-[#E5E1F0] shadow-sm flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
              <XCircle className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-[#6B6280]">Claims Rejected</div>
              <div className="text-xl font-bold text-rose-700">{claimsRejected}</div>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-[#E5E1F0] shadow-sm flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-[#6B6280]">Policies Configured</div>
              <div className="text-xl font-bold text-indigo-700">{policiesCreated}</div>
            </div>
          </div>
        </div>

        {/* Action Distribution Chart */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-[#E5E1F0] shadow-sm">
          <h3 className="font-bold text-sm text-[#211D2B] mb-1">Operational Actions Distribution</h3>
          <p className="text-xs text-[#6B6280] mb-4">Proportion of claims reviewed versus insurance policies configured.</p>
          <div className="h-64">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-[#8C849E] text-xs">
                No activity recorded yet for this administrator.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Activity Trail Table */}
      <div className="bg-white rounded-2xl border border-[#E5E1F0] shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E5E1F0]">
          <h3 className="font-bold text-sm text-[#211D2B]">Administrator Audit History</h3>
          <p className="text-xs text-[#6B6280]">Chronological log of sensitive operations performed by this administrator.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF9FC] text-[#8C849E] uppercase font-bold text-[10px] tracking-wider border-b border-[#E5E1F0]">
              <tr>
                <th className="px-6 py-3.5">Action Type</th>
                <th className="px-6 py-3.5">Target</th>
                <th className="px-6 py-3.5">Outcome</th>
                <th className="px-6 py-3.5">Timestamp</th>
                <th className="px-6 py-3.5">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECE8F5]">
              {activity.length > 0 ? (
                activity.map((log) => (
                  <tr key={log.id} className="hover:bg-[#FAF9FC] transition-colors">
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
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          log.outcome === 'SUCCESS'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {log.outcome}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-[#8C849E] whitespace-nowrap">
                      {log.createdAt ? new Date(log.createdAt).toLocaleString() : '-'}
                    </td>
                    <td className="px-6 py-3.5 text-[#6B6280] max-w-sm truncate">
                      {log.metadata || '-'}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-[#8C849E]">
                    No historical actions found for this administrator.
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
