import { api } from './api';
import { AdminUser, CreateAdminRequest, DbaOverview, AdminPerformance, AuditLog } from '../types/dba';

export const dbaService = {
  async getOverview(): Promise<DbaOverview> {
    const response = await api.get<DbaOverview>('/dba/analytics/overview');
    return response.data;
  },

  async getAdmins(params?: { status?: string; search?: string }): Promise<AdminUser[]> {
    const response = await api.get<AdminUser[]>('/dba/admins', { params });
    return response.data;
  },

  async getAdminById(id: number): Promise<AdminUser> {
    const response = await api.get<AdminUser>(`/dba/admins/${id}`);
    return response.data;
  },

  async createAdmin(data: CreateAdminRequest): Promise<AdminUser> {
    const response = await api.post<AdminUser>('/dba/admins', data);
    return response.data;
  },

  async updateAdminStatus(id: number, status: 'ACTIVE' | 'DEACTIVATED'): Promise<AdminUser> {
    const response = await api.patch<AdminUser>(`/dba/admins/${id}/status`, { status });
    return response.data;
  },

  async deleteAdmin(id: number): Promise<{ message: string }> {
    const response = await api.delete<{ message: string }>(`/dba/admins/${id}`);
    return response.data;
  },

  async getAdminActivity(id: number): Promise<AuditLog[]> {
    const response = await api.get<AuditLog[]>(`/dba/admins/${id}/activity`);
    return response.data;
  },

  async getAdminPerformance(): Promise<AdminPerformance[]> {
    const response = await api.get<AdminPerformance[]>('/dba/analytics/admin-performance');
    return response.data;
  },

  async getAuditLogs(params?: { actor?: string; actionType?: string; limit?: number }): Promise<AuditLog[]> {
    const response = await api.get<AuditLog[]>('/dba/audit-logs', { params });
    return response.data;
  },

  async getSecurityEvents(): Promise<AuditLog[]> {
    const response = await api.get<AuditLog[]>('/dba/security/events');
    return response.data;
  }
};
