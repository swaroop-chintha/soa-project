import React, { useState, useEffect } from 'react';
import { claimService } from '../../services/claimService';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import { RefreshCw, AlertCircle } from 'lucide-react';
import { getErrorMessage } from '../../services/api';

const STATUS_COLORS: Record<string, string> = {
  SUBMITTED: '#8B7CE8',
  POLICY_VALIDATED: '#3B82F6',
  UNDER_REVIEW: '#F59E0B',
  APPROVED: '#10B981',
  REJECTED: '#EF4444',
};

export const AdminAnalyticsPage: React.FC = () => {
  const [overview, setOverview] = useState<any>(null);
  const [distribution, setDistribution] = useState<any[]>([]);
  const [financials, setFinancials] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadAnalytics();
  }, []);

  const loadAnalytics = async () => {
    setLoading(true);
    setError(null);
    try {
      const [ovData, distData, , finData] = await Promise.all([
        claimService.getAnalyticsOverview(),
        claimService.getStatusDistribution(),
        claimService.getTrends(),
        claimService.getFinancialSummary(),
      ]);
      setOverview(ovData);
      setDistribution(distData);
      setFinancials(finData);
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (val: number | undefined) => {
    if (val === undefined || isNaN(val)) return '$0';
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(
      val
    );
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
        <RefreshCw className="w-8 h-8 text-[#5B4886] animate-spin" />
        <p className="text-xs text-[#777181]">Aggregating executive reports across all microservices...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-6 border-b border-[#EAE6F2]">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#30264A]">Executive Analytics & Reporting</h1>
          <p className="text-sm text-[#777181] mt-1">
            Data aggregation derived in real-time from policy, claim, and approval service databases.
          </p>
        </div>
        <button
          onClick={loadAnalytics}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#D4C7F5] bg-white text-[#5B4886] text-xs font-semibold hover:bg-[#F0EDFF] transition-all cursor-pointer shadow-xs self-start"
        >
          <RefreshCw size={14} />
          <span>Refresh Analytics</span>
        </button>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs flex items-center gap-2">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {/* Financial Exposure Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white p-6 rounded-2xl border border-[#EAE6F2] shadow-xs">
          <div className="text-xs font-bold text-[#777181] uppercase tracking-wider">Gross Platform Claimed</div>
          <div className="text-3xl font-extrabold text-[#30264A] mt-3">
            {formatCurrency(financials?.totalClaimed)}
          </div>
          <div className="text-xs text-[#777181] mt-2">
            Average Claim Size: <span className="font-semibold text-[#30264A]">{formatCurrency(financials?.averageClaimAmount)}</span>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-[#EAE6F2] shadow-xs">
          <div className="text-xs font-bold text-[#777181] uppercase tracking-wider">Net Approved Payouts</div>
          <div className="text-3xl font-extrabold text-emerald-600 mt-3">
            {formatCurrency(financials?.totalApproved)}
          </div>
          <div className="text-xs text-[#777181] mt-2">
            Average Approved: <span className="font-semibold text-emerald-700">{formatCurrency(financials?.averageApprovedAmount)}</span>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-[#EAE6F2] shadow-xs">
          <div className="text-xs font-bold text-[#777181] uppercase tracking-wider">Pending / Rejected Liability</div>
          <div className="text-3xl font-extrabold text-amber-600 mt-3">
            {formatCurrency(financials?.totalPendingLiability)}
          </div>
          <div className="text-xs text-[#777181] mt-2">
            Approval Ratio: <span className="font-semibold text-[#30264A]">{overview?.approvalRate || 0}%</span>
          </div>
        </div>
      </div>

      {/* Analytical Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Status Distribution */}
        <div className="bg-white p-6 rounded-2xl border border-[#EAE6F2] shadow-xs">
          <h2 className="text-base font-bold text-[#30264A] mb-1">Claim Status Breakdown</h2>
          <p className="text-xs text-[#777181] mb-4">Adjudication outcome percentages</p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={distribution}
                  dataKey="count"
                  nameKey="status"
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={95}
                  paddingAngle={3}
                >
                  {distribution.map((entry, index) => (
                    <Cell key={`c-${index}`} fill={STATUS_COLORS[entry.status] || '#8B7CE8'} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val: any, name: any) => [`${val} claims`, name]}
                  contentStyle={{ borderRadius: '12px', border: '1px solid #EAE6F2', fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Financial Distribution Bar */}
        <div className="bg-white p-6 rounded-2xl border border-[#EAE6F2] shadow-xs">
          <h2 className="text-base font-bold text-[#30264A] mb-1">Financial Capital Allocation</h2>
          <p className="text-xs text-[#777181] mb-4">Total volume submitted vs approved</p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={[
                  { name: 'Claimed', amount: overview?.totalClaimedAmount || 0, fill: '#8B7CE8' },
                  { name: 'Approved', amount: overview?.totalApprovedAmount || 0, fill: '#10B981' },
                  { name: 'Rejected', amount: overview?.totalRejectedAmount || 0, fill: '#EF4444' },
                ]}
                margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#F0EDFF" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#777181' }} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#777181' }}
                  tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
                />
                <Tooltip
                  formatter={(val: any) => [formatCurrency(Number(val)), 'Amount']}
                  contentStyle={{ borderRadius: '12px', border: '1px solid #EAE6F2', fontSize: '12px' }}
                />
                <Bar dataKey="amount" radius={[8, 8, 0, 0]}>
                  {([
                    { fill: '#8B7CE8' },
                    { fill: '#10B981' },
                    { fill: '#EF4444' },
                  ] as any[]).map((entry, index) => (
                    <Cell key={`b-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminAnalyticsPage;
