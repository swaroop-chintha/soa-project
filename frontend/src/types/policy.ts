export type PolicyStatus = 'ACTIVE' | 'EXPIRED' | 'CANCELLED';

export interface PolicyImage {
  id?: number;
  policyId?: number;
  openverseId?: string;
  imageUrl: string;
  thumbnailUrl?: string;
  title?: string;
  creator?: string;
  creatorUrl?: string;
  sourceUrl?: string;
  license?: string;
  licenseVersion?: string;
  licenseUrl?: string;
  provider?: string;
  attribution?: string;
  selectedBy?: string;
  updatedAt?: string;
}

export interface Policy {
  id: number;
  policyNumber: string;
  customerName: string;
  policyType: string;
  coverageAmount: number;
  startDate: string;
  endDate: string;
  status: PolicyStatus;
  coverImage?: PolicyImage;
  friendlyTitle?: string;
}

export interface PolicyRequest {
  policyNumber: string;
  customerName: string;
  policyType: string;
  coverageAmount: number;
  startDate: string;
  endDate: string;
  status: PolicyStatus;
}

export interface PolicyValidationResponse {
  valid: boolean;
  policyId?: number;
  policyNumber?: string;
  customerName?: string;
  coverageAmount?: number;
  status?: PolicyStatus;
  message: string;
}
