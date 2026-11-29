import React, { useState, useEffect } from 'react';
import { claimService } from '../../services/claimService';
import { Claim, ClaimStatus } from '../../types/claim';
import { getErrorMessage } from '../../services/api';
import {
  Search,
  CheckCircle2,
  XCircle,
  RefreshCw,
  AlertCircle,
  X
} from 'lucide-react';

export const AdminClaimsPage: React.FC = () => {
  const [claims, setClaims] = useState<Claim[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Sanction Modal State
  const [selectedClaim, setSelectedClaim] = useState<Claim | null>(null);
  const [actionType, setActionType] = useState<'APPROVE' | 'REJECT' | null>(null);
  const [decisionReason, setDecisionReason] = useState('');
  const [submittingAction, setSubmittingAction] = useState(false);

  useEffect(() => {
    fetchClaims();
  }, []);

  const fetchClaims = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await claimService.getClaims();
      setClaims(data);
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleOpenSanction = (claim: Claim, type: 'APPROVE' | 'REJECT') => {
    setSelectedClaim(claim);
    setActionType(type);
    setDecisionReason(
      type === 'APPROVE' ? 'Approved by underwriting review' : 'Claim exceeds policy threshold or missing documentation'
    );
  };

  const handleCloseSanction = () => {
    setSelectedClaim(null);
    setActionType(null);
    setDecisionReason('');
  };

  const handleSubmitSanction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClaim || !actionType) return;

    setSubmittingAction(true);
    setError(null);
    setSuccessMsg(null);

    const targetStatus: ClaimStatus = actionType === 'APPROVE' ? 'APPROVED' : 'REJECTED';

    try {
      await claimService.updateClaimStatus(selectedClaim.id, targetStatus, decisionReason);
      setSuccessMsg(`Claim #${selectedClaim.claimNumber} successfully ${targetStatus.toLowerCase()}!`);
      handleCloseSanction();
      fetchClaims();
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setSubmittingAction(false);
    }
  };

  // Filtered claims
  const filteredClaims = claims.filter((c) => {
    const matchesSearch =
      c.claimNumber?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.customerName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.description?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = statusFilter === 'ALL' || c.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const formatCurrency = (val: number | undefined) => {
    if (val === undefined || isNaN(val)) return '$0.00';
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-6 border-b border-[#EAE6F2]">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#30264A]">Claims Sanctioning & Adjudication</h1>
          <p className="text-sm text-[#777181] mt-1">
            Review submitted policyholder claims, verify coverage rules, and execute administrative decisions.
          </p>
        </div>
        <button
          onClick={fetchClaims}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#D4C7F5] bg-white text-[#5B4886] text-xs font-semibold hover:bg-[#F0EDFF] transition-all cursor-pointer shadow-xs self-start"
        >
          <RefreshCw size={14} />
          <span>Refresh Claims</span>
        </button>
      </div>

      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-sm flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={16} />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg(null)}>
            <X size={16} />
          </button>
        </div>
      )}

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-sm flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)}>
            <X size={16} />
          </button>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-[#EAE6F2] shadow-xs flex flex-col md:flex-row gap-4 justify-between items-center">
        {/* Search */}
        <div className="relative w-full md:w-80">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8E8A98]" />
          <input
            type="text"
            placeholder="Search claim # or customer..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-xs rounded-xl border border-[#D4C7F5] bg-[#F7F6FA] focus:outline-none focus:border-[#5B4886] transition-all text-[#211D2B]"
          />
        </div>

        {/* Status Filters */}
        <div className="flex flex-wrap gap-1.5 w-full md:w-auto">
          {['ALL', 'UNDER_REVIEW', 'SUBMITTED', 'APPROVED', 'REJECTED'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                statusFilter === st
                  ? 'bg-[#5B4886] text-white shadow-xs'
                  : 'bg-[#F7F6FA] text-[#777181] hover:bg-[#F0EDFF] hover:text-[#5B4886]'
              }`}
            >
              {st.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Claims Table */}
      <div className="bg-white rounded-2xl border border-[#EAE6F2] shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 flex flex-col items-center justify-center space-y-3">
            <RefreshCw className="w-8 h-8 text-[#5B4886] animate-spin" />
            <p className="text-xs text-[#777181]">Loading platform claims records...</p>
          </div>
        ) : filteredClaims.length === 0 ? (
          <div className="p-12 text-center text-xs text-[#777181]">
            No claims matched your search query or filter selection.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAF9FC] border-b border-[#EAE6F2] text-[#777181] font-semibold uppercase tracking-wider">
                  <th className="py-3 px-6">Claim #</th>
                  <th className="py-3 px-6">Claimant Name</th>
                  <th className="py-3 px-6">Policy #</th>
                  <th className="py-3 px-6">Claim Amount</th>
                  <th className="py-3 px-6">Date</th>
                  <th className="py-3 px-6">Status</th>
                  <th className="py-3 px-6 text-right">Sanction Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE6F2]">
                {filteredClaims.map((c) => {
                  const isActionable =
                    c.status === 'UNDER_REVIEW' || c.status === 'SUBMITTED' || c.status === 'POLICY_VALIDATED';

                  return (
                    <tr key={c.id} className="hover:bg-[#F7F6FA] transition-colors">
                      <td className="py-3.5 px-6 font-bold text-[#30264A]">{c.claimNumber}</td>
                      <td className="py-3.5 px-6 font-medium text-[#211D2B]">{c.customerName}</td>
                      <td className="py-3.5 px-6 text-[#777181]">Policy #{c.policyId}</td>
                      <td className="py-3.5 px-6 font-bold text-[#30264A]">
                        {formatCurrency(Number(c.claimAmount))}
                      </td>
                      <td className="py-3.5 px-6 text-[#777181]">{c.claimDate || 'N/A'}</td>
                      <td className="py-3.5 px-6">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                            c.status === 'APPROVED'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : c.status === 'REJECTED'
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : c.status === 'UNDER_REVIEW'
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'bg-[#F0EDFF] text-[#5B4886] border border-[#D4C7F5]'
                          }`}
                        >
                          {c.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-6 text-right space-x-2">
                        {isActionable ? (
                          <>
                            <button
                              onClick={() => handleOpenSanction(c, 'APPROVE')}
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-semibold border border-emerald-300 transition-colors cursor-pointer"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => handleOpenSanction(c, 'REJECT')}
                              className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold border border-rose-300 transition-colors cursor-pointer"
                            >
                              Reject
                            </button>
                          </>
                        ) : (
                          <span className="text-[11px] text-[#A69EBF] italic">Decision Executed</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Sanction Decision Modal */}
      {selectedClaim && actionType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-[#EAE6F2] space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#EAE6F2]">
              <div className="flex items-center gap-2">
                {actionType === 'APPROVE' ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                ) : (
                  <XCircle className="w-5 h-5 text-rose-600" />
                )}
                <h3 className="font-bold text-base text-[#30264A]">
                  {actionType === 'APPROVE' ? 'Approve Insurance Claim' : 'Reject Insurance Claim'}
                </h3>
              </div>
              <button onClick={handleCloseSanction} className="text-[#777181] hover:text-[#211D2B]">
                <X size={18} />
              </button>
            </div>

            <div className="text-xs text-[#777181] space-y-2 bg-[#F7F6FA] p-3 rounded-xl">
              <div>
                <span className="font-semibold text-[#30264A]">Claim #:</span> {selectedClaim.claimNumber}
              </div>
              <div>
                <span className="font-semibold text-[#30264A]">Policyholder:</span> {selectedClaim.customerName}
              </div>
              <div>
                <span className="font-semibold text-[#30264A]">Amount:</span>{' '}
                {formatCurrency(Number(selectedClaim.claimAmount))}
              </div>
              <div>
                <span className="font-semibold text-[#30264A]">Description:</span>{' '}
                {selectedClaim.description || 'No description provided'}
              </div>
            </div>

            <form onSubmit={handleSubmitSanction} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#30264A] mb-1">
                  {actionType === 'APPROVE' ? 'Approval Remarks (Optional)' : 'Rejection Reason (Required)'}
                </label>
                <textarea
                  rows={3}
                  required={actionType === 'REJECT'}
                  value={decisionReason}
                  onChange={(e) => setDecisionReason(e.target.value)}
                  className="w-full p-2.5 text-xs rounded-xl border border-[#D4C7F5] focus:outline-none focus:border-[#5B4886]"
                  placeholder={
                    actionType === 'APPROVE'
                      ? 'e.g. Validated against policy coverage cap'
                      : 'e.g. Missing damage repair estimates'
                  }
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleCloseSanction}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-[#777181] hover:bg-[#F7F6FA]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingAction}
                  className={`px-5 py-2 rounded-xl text-xs font-semibold text-white shadow-xs cursor-pointer ${
                    actionType === 'APPROVE'
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  {submittingAction ? 'Executing...' : `Confirm ${actionType === 'APPROVE' ? 'Approval' : 'Rejection'}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminClaimsPage;
