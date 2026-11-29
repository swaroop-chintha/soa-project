import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { claimService } from '../../services/claimService';
import { policyService } from '../../services/policyService';
import { Claim } from '../../types/claim';
import { getErrorMessage } from '../../services/api';
import { SummaryCard } from '../../components/SummaryCard';
import { StatusBadge } from '../../components/StatusBadge';
import { SplitText } from '../../components/animations/SplitText';
import { AnimatedContent } from '../../components/animations/AnimatedContent';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend
} from 'recharts';
import {
  FileText,
  CheckCircle2,
  DollarSign,
  TrendingUp,
  AlertTriangle,
  ArrowRight,
  RefreshCw,
  Eye
} from 'lucide-react';

const STATUS_COLORS: Record<string, string> = {
  SUBMITTED: '#8B7CE8',
  POLICY_VALIDATED: '#3B82F6',
  UNDER_REVIEW: '#F59E0B',
  APPROVED: '#10B981',
  REJECTED: '#EF4444',
};

export const AdminDashboard: React.FC = () => {
  const [overview, setOverview] = useState<any>(null);
  const [distribution, setDistribution] = useState<any[]>([]);
  const [financials, setFinancials] = useState<any>(null);
  const [claims, setClaims] = useState<Claim[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [ovData, distData, , finData, claimsData] = await Promise.all([
        claimService.getAnalyticsOverview(),
        claimService.getStatusDistribution(),
        claimService.getTrends(),
        claimService.getFinancialSummary(),
        claimService.getClaims(),
        policyService.getPolicies(),
      ]);

      setOverview(ovData);
      setDistribution(distData);
      setFinancials(finData);
      setClaims(claimsData);
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const pendingClaims = claims.filter(
    (c) => c.status === 'SUBMITTED' || c.status === 'POLICY_VALIDATED' || c.status === 'UNDER_REVIEW'
  );

  const formatCurrency = (val: number | undefined) => {
    if (val === undefined || isNaN(val)) return '$0';
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(
      val
    );
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[450px] space-y-4">
        <RefreshCw className="w-10 h-10 text-[#5B4886] animate-spin" />
        <p className="text-sm font-semibold text-[#5B4886]">Aggregating platform metrics across microservices...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-6 border-b border-[#EAE6F2]">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#30264A]">
            <SplitText text="Executive Operations & Analytics" delay={25} />
          </h1>
          <p className="text-sm text-[#777181] mt-1">
            Real-time platform underwriting overview, financial liability, and claim sanctioning queue.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={loadDashboardData}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#D4C7F5] bg-white text-[#5B4886] text-xs font-semibold hover:bg-[#F0EDFF] transition-all cursor-pointer shadow-xs"
          >
            <RefreshCw size={14} />
            <span>Refresh Telemetry</span>
          </button>
          <Link
            to="/admin/claims"
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#5B4886] text-white text-xs font-semibold hover:bg-[#4E3C75] transition-all shadow cursor-pointer"
          >
            <span>Review Pending ({pendingClaims.length})</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-sm flex items-center gap-3">
          <AlertTriangle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* Primary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <AnimatedContent delay={0}>
          <SummaryCard
            title="Total Platform Claims"
            value={overview?.totalClaims || 0}
            numericValue={overview?.totalClaims || 0}
            subtitle={`${overview?.activeClaims || 0} in active adjudication`}
            icon={<FileText size={16} />}
          />
        </AnimatedContent>

        <AnimatedContent delay={50}>
          <SummaryCard
            title="Total Approved Payout"
            value={formatCurrency(overview?.totalApprovedAmount)}
            numericValue={Number(overview?.totalApprovedAmount || 0)}
            prefix="$"
            subtitle={`${overview?.approvedClaims || 0} sanctioned claims`}
            icon={<CheckCircle2 size={16} />}
          />
        </AnimatedContent>

        <AnimatedContent delay={100}>
          <SummaryCard
            title="Total Exposure (Claimed)"
            value={formatCurrency(overview?.totalClaimedAmount)}
            numericValue={Number(overview?.totalClaimedAmount || 0)}
            prefix="$"
            subtitle={`Avg. Claim: ${formatCurrency(financials?.averageClaimAmount)}`}
            icon={<DollarSign size={16} />}
          />
        </AnimatedContent>

        <AnimatedContent delay={150}>
          <SummaryCard
            title="Approval Rate"
            value={`${overview?.approvalRate || 0}%`}
            numericValue={Number(overview?.approvalRate || 0)}
            suffix="%"
            trend={{ label: `${overview?.rejectionRate || 0}% rejected`, positive: (overview?.approvalRate || 0) >= 50 }}
            subtitle={`Based on ${overview?.totalClaims || 0} resolved decisions`}
            icon={<TrendingUp size={16} />}
          />
        </AnimatedContent>
      </div>

      {/* Visual Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Status Distribution Donut Chart */}
        <div className="bg-white p-6 rounded-2xl border border-[#EAE6F2] shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-[#30264A]">Claims Lifecycle Distribution</h2>
              <p className="text-xs text-[#777181]">Breakdown of claims across states</p>
            </div>
          </div>

          <div className="h-64 w-full flex items-center justify-center">
            {distribution.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={distribution}
                    dataKey="count"
                    nameKey="status"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={3}
                  >
                    {distribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={STATUS_COLORS[entry.status] || '#8B7CE8'} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: any, name: any) => [`${value} Claims`, name]}
                    contentStyle={{ borderRadius: '12px', border: '1px solid #EAE6F2', fontSize: '12px' }}
                  />
                  <Legend
                    layout="horizontal"
                    verticalAlign="bottom"
                    align="center"
                    wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-xs text-[#777181]">No claims data available for visualization.</p>
            )}
          </div>
        </div>

        {/* Financial Comparison Chart */}
        <div className="bg-white p-6 rounded-2xl border border-[#EAE6F2] shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-[#30264A]">Financial Underwriting Comparison</h2>
              <p className="text-xs text-[#777181]">Total Exposure vs Sanctioned Payout vs Rejected</p>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={[
                  { category: 'Total Claimed', amount: overview?.totalClaimedAmount || 0, fill: '#8B7CE8' },
                  { category: 'Approved Payout', amount: overview?.totalApprovedAmount || 0, fill: '#10B981' },
                  { category: 'Rejected Volume', amount: overview?.totalRejectedAmount || 0, fill: '#EF4444' },
                ]}
                margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#F0EDFF" />
                <XAxis dataKey="category" tick={{ fontSize: 12, fill: '#777181' }} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#777181' }}
                  tickFormatter={(val) => `$${(val / 1000).toFixed(0)}k`}
                />
                <Tooltip
                  formatter={(value: any) => [formatCurrency(Number(value)), 'Amount']}
                  contentStyle={{ borderRadius: '12px', border: '1px solid #EAE6F2', fontSize: '12px' }}
                />
                <Bar dataKey="amount" radius={[8, 8, 0, 0]}>
                  {([
                    { fill: '#8B7CE8' },
                    { fill: '#10B981' },
                    { fill: '#EF4444' },
                  ] as any[]).map((entry, index) => (
                    <Cell key={`bar-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Underwriting Sanctioning Queue Table */}
      <div className="bg-white rounded-2xl border border-[#EAE6F2] shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-[#EAE6F2] flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[#30264A]">Platform Claims & Sanctioning Queue</h2>
            <p className="text-xs text-[#777181]">All microservice-recorded claims awaiting review or resolved</p>
          </div>
          <Link
            to="/admin/claims"
            className="text-xs font-semibold text-[#5B4886] hover:text-[#4E3C75] flex items-center gap-1"
          >
            <span>Manage All Claims</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAF9FC] border-b border-[#EAE6F2] text-[#777181] font-semibold uppercase tracking-wider">
                <th className="py-3 px-6">Claim Number</th>
                <th className="py-3 px-6">Customer</th>
                <th className="py-3 px-6">Policy ID</th>
                <th className="py-3 px-6">Claim Amount</th>
                <th className="py-3 px-6">Status</th>
                <th className="py-3 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAE6F2]">
              {claims.slice(0, 7).map((c) => (
                <tr key={c.id} className="hover:bg-[#F7F6FA] transition-colors">
                  <td className="py-3.5 px-6 font-semibold text-[#30264A]">{c.claimNumber}</td>
                  <td className="py-3.5 px-6 text-[#211D2B]">{c.customerName}</td>
                  <td className="py-3.5 px-6 text-[#777181]">Policy #{c.policyId}</td>
                  <td className="py-3.5 px-6 font-semibold text-[#30264A]">
                    {formatCurrency(Number(c.claimAmount))}
                  </td>
                  <td className="py-3.5 px-6">
                    <StatusBadge status={c.status} size="sm" />
                  </td>
                  <td className="py-3.5 px-6 text-right">
                    <Link
                      to="/admin/claims"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#F0EDFF] hover:bg-[#E4DEFA] text-[#5B4886] font-semibold transition-colors"
                    >
                      <Eye size={12} />
                      <span>Review</span>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
