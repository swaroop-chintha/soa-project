import { api } from './api';
import { Policy, PolicyImage, PolicyRequest, PolicyValidationResponse } from '../types/policy';

export const policyService = {
  async getPolicies(): Promise<Policy[]> {
    const response = await api.get<Policy[]>('/policies');
    return response.data;
  },

  async getMyPolicies(): Promise<Policy[]> {
    const response = await api.get<Policy[]>('/policies/my');
    return response.data;
  },

  async getPolicyById(id: number): Promise<Policy> {
    const response = await api.get<Policy>(`/policies/${id}`);
    return response.data;
  },

  async createPolicy(policy: PolicyRequest): Promise<Policy> {
    const response = await api.post<Policy>('/policies', policy);
    return response.data;
  },

  async updatePolicy(id: number, policy: PolicyRequest): Promise<Policy> {
    const response = await api.put<Policy>(`/policies/${id}`, policy);
    return response.data;
  },

  async deletePolicy(id: number): Promise<void> {
    await api.delete(`/policies/${id}`);
  },

  async validatePolicy(id: number): Promise<PolicyValidationResponse> {
    const response = await api.post<PolicyValidationResponse>(`/policies/${id}/validate`);
    return response.data;
  },

  // Openverse Image Integration
  async searchPolicyImages(category: string, title?: string, page = 1): Promise<PolicyImage[]> {
    const response = await api.get<PolicyImage[]>('/policies/images/search', {
      params: { category, title, page }
    });
    return response.data;
  },

  async getCatalogueImages(): Promise<Record<string, PolicyImage>> {
    const response = await api.get<Record<string, PolicyImage>>('/policies/images/catalogue');
    return response.data;
  },

  async getPolicyImage(policyId: number): Promise<PolicyImage> {
    const response = await api.get<PolicyImage>(`/policies/${policyId}/image`);
    return response.data;
  },

  async selectPolicyImage(policyId: number, image: Partial<PolicyImage>): Promise<PolicyImage> {
    const response = await api.put<PolicyImage>(`/policies/${policyId}/image`, image);
    return response.data;
  }
};
