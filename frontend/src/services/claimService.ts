import { api } from './api';
import {
  Claim,
  ClaimRequest,
  ClaimStatus,
  ClaimStatusHistory,
  ApprovalResponse,
  ClaimDecision,
  ClaimDecisionRequest
} from '../types/claim';
import { Policy } from '../types/policy';

export const claimService = {
  async getClaims(): Promise<Claim[]> {
    const response = await api.get<Claim[]>('/claims');
    return response.data;
  },

  async getMyClaims(): Promise<Claim[]> {
    const response = await api.get<Claim[]>('/claims/my');
    return response.data;
  },

  async getAnalyticsOverview(params?: { dateRange?: string; category?: string; status?: string }): Promise<{
    totalRegisteredCustomers: number;
    totalActivePolicies: number;
    totalClaims: number;
    pendingClaims: number;
    activeClaims: number;
    submittedClaims: number;
    policyValidatedClaims: number;
    underReviewClaims: number;
    approvedClaims: number;
    rejectedClaims: number;
    totalClaimedAmount: number;
    totalApprovedAmount: number;
    totalRejectedAmount: number;
    approvalRate: number;
    rejectionRate: number;
    averageClaimAmount: number;
    averageApprovedAmount: number;
    currency: string;
  }> {
    const response = await api.get('/claims/analytics/overview', { params });
    return response.data;
  },

  async getStatusDistribution(params?: { dateRange?: string }): Promise<Array<{
    status: string;
    count: number;
    percentage: number;
  }>> {
    const response = await api.get('/claims/analytics/status-distribution', { params });
    return response.data;
  },

  async getTrends(params?: { dateRange?: string }): Promise<Array<{
    period: string;
    totalClaims: number;
    approved: number;
    rejected: number;
    pending: number;
    totalAmount: number;
    approvedAmount: number;
    rejectedAmount: number;
  }>> {
    const response = await api.get('/claims/analytics/trends', { params });
    return response.data;
  },

  async getClaimAmountDistribution(): Promise<Array<{
    tier: string;
    count: number;
    range: string;
  }>> {
    const response = await api.get('/claims/analytics/claim-amount-distribution');
    return response.data;
  },

  async getProcessingTime(): Promise<{
    submissionToValidationHours: number;
    validationToReviewHours: number;
    reviewToDecisionHours: number;
    totalProcessingHours: number;
    stages: Array<{ stage: string; hours: number }>;
  }> {
    const response = await api.get('/claims/analytics/processing-time');
    return response.data;
  },

  async getPolicyAnalytics(): Promise<{
    categoryDistribution: Array<{ category: string; count: number }>;
    renewals: Array<{ status: string; count: number }>;
    premiumVsCoverage: Array<{ category: string; coverage: number; premium: number }>;
  }> {
    const response = await api.get('/claims/analytics/policy-analytics');
    return response.data;
  },

  async getCustomerGrowth(): Promise<{
    customerPolicyDistribution: Array<{ group: string; customers: number }>;
    registrationGrowth: Array<{ period: string; newRegistrations: number; cumulativeCustomers: number }>;
  }> {
    const response = await api.get('/claims/analytics/customer-growth');
    return response.data;
  },

  async getFinancialSummary(params?: { dateRange?: string }): Promise<{
    totalClaimed: number;
    totalApproved: number;
    totalRejected: number;
    totalPendingLiability: number;
    averageClaimAmount: number;
    averageApprovedAmount: number;
    currency: string;
  }> {
    const response = await api.get('/claims/analytics/financial-summary', { params });
    return response.data;
  },

  async getDecisionOutcomes(): Promise<{
    totalDecisions: number;
    approved: number;
    partiallyApproved: number;
    rejected: number;
    reasonsBreakdown: Array<{ reason: string; count: number }>;
  }> {
    const response = await api.get('/claims/analytics/decision-outcomes');
    return response.data;
  },

  async getClaimDecision(claimId: number): Promise<ClaimDecision | null> {
    try {
      const response = await api.get<ClaimDecision>(`/claims/${claimId}/decision`);
      return response.data || null;
    } catch (err) {
      return null;
    }
  },

  async getClaimDecisionHistory(claimId: number): Promise<ClaimDecision[]> {
    const response = await api.get<ClaimDecision[]>(`/claims/${claimId}/decision-history`);
    return response.data || [];
  },

  async submitClaimDecision(claimId: number, decision: ClaimDecisionRequest): Promise<ClaimDecision> {
    const response = await api.put<ClaimDecision>(`/claims/${claimId}/decision`, decision);
    return response.data;
  },

  async getClaimById(id: number): Promise<Claim> {
    const response = await api.get<Claim>(`/claims/${id}`);
    return response.data;
  },

  async createClaim(claim: ClaimRequest, idempotencyKey?: string): Promise<Claim> {
    const headers: Record<string, string> = {};
    if (idempotencyKey) {
      headers['Idempotency-Key'] = idempotencyKey;
    }
    const response = await api.post<Claim>('/claims', claim, { headers });
    return response.data;
  },

  async updateClaimStatus(
    id: number,
    status: ClaimStatus,
    reason?: string
  ): Promise<Claim> {
    const response = await api.put<Claim>(`/claims/${id}/status`, {
      status,
      reason
    });
    return response.data;
  },

  async processClaim(claim: Claim): Promise<Claim> {
    // 1. Fetch policy to get coverageAmount
    const policyRes = await api.get<Policy>(`/policies/${claim.policyId}`);
    const coverageAmount = policyRes.data.coverageAmount;

    // 2. Request Approval from Approval Service
    const approvalRes = await api.post<ApprovalResponse>('/approvals', {
      claimId: claim.id,
      policyId: claim.policyId,
      claimAmount: claim.claimAmount,
      coverageAmount: coverageAmount,
      description: claim.description || 'Claim processing'
    });

    // 3. Update Claim status in Claim Service
    const targetStatus: ClaimStatus =
      approvalRes.data.status === 'APPROVED' ? 'APPROVED' : 'REJECTED';
    const reason =
      approvalRes.data.reason ||
      (targetStatus === 'APPROVED'
        ? 'Claim approved by adjudication'
        : 'Claim rejected by adjudication');

    const updatedClaim = await this.updateClaimStatus(claim.id, targetStatus, reason);
    return updatedClaim;
  },

  async getClaimHistory(id: number): Promise<ClaimStatusHistory[]> {
    const response = await api.get<ClaimStatusHistory[]>(`/claims/${id}/history`);
    return response.data;
  },

  async checkBackendHealth(): Promise<boolean> {
    try {
      const response = await api.get('/actuator/health', { timeout: 3000 });
      return response.status === 200;
    } catch {
      return false;
    }
  }
};
