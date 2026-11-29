export interface AdminUser {
  id: number;
  fullName: string;
  username: string;
  email: string;
  role: string;
  accountStatus: 'ACTIVE' | 'DEACTIVATED' | 'LOCKED';
  createdAt: string;
  lastLoginAt: string | null;
  lastPasswordChangeAt: string | null;
  failedLoginAttempts: number;
  totalActions: number;
  lastActivityAt: string | null;
}

export interface CreateAdminRequest {
  fullName: string;
  email: string;
  username: string;
  password: string;
  confirmPassword: string;
  phoneNumber?: string;
  role: 'ROLE_ADMIN';
}

export interface AuditLog {
  id: number;
  actorAdminId: number | null;
  actorUsername: string;
  actorRole: string;
  actionType: string;
  targetType: string;
  targetId: string;
  outcome: string;
  metadata: string | null;
  ipAddress: string | null;
  createdAt: string;
}

export interface DbaOverview {
  totalAdminsCreated: number;
  activeAdmins: number;
  deactivatedAdmins: number;
  adminsCreatedThisMonth: number;
  adminsNeverLoggedIn: number;
  adminsWithRecentLogin: number;
  totalAdminActions: number;
  claimsApproved: number;
  claimsRejected: number;
  policiesCreated: number;
  policiesUpdated: number;
  customerRecordsViewed: number;
  failedLoginAttempts: number;
  securityEvents: number;
  recentActivity: AuditLog[];
}

export interface AdminPerformance {
  adminId: number;
  username: string;
  fullName: string;
  totalClaimsReviewed: number;
  claimsApproved: number;
  claimsRejected: number;
  policiesCreated: number;
  policiesUpdated: number;
  totalActions: number;
  avgClaimProcessingTime: string;
  lastLoginDate: string | null;
  failedLoginAttempts: number;
}
