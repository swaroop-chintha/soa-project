package com.aegis.auth.dto;

import java.util.List;

public class DbaOverviewDTO {
    // Admin Account Metrics
    private long totalAdminsCreated;
    private long activeAdmins;
    private long deactivatedAdmins;
    private long adminsCreatedThisMonth;
    private long adminsNeverLoggedIn;
    private long adminsWithRecentLogin;

    // Administrative Activity Metrics
    private long totalAdminActions;
    private long claimsApproved;
    private long claimsRejected;
    private long policiesCreated;
    private long policiesUpdated;
    private long customerRecordsViewed;
    private long failedLoginAttempts;
    private long securityEvents;

    // Recent Activity
    private List<AuditLogResponseDTO> recentActivity;

    public DbaOverviewDTO() {
    }

    public long getTotalAdminsCreated() {
        return totalAdminsCreated;
    }

    public void setTotalAdminsCreated(long totalAdminsCreated) {
        this.totalAdminsCreated = totalAdminsCreated;
    }

    public long getActiveAdmins() {
        return activeAdmins;
    }

    public void setActiveAdmins(long activeAdmins) {
        this.activeAdmins = activeAdmins;
    }

    public long getDeactivatedAdmins() {
        return deactivatedAdmins;
    }

    public void setDeactivatedAdmins(long deactivatedAdmins) {
        this.deactivatedAdmins = deactivatedAdmins;
    }

    public long getAdminsCreatedThisMonth() {
        return adminsCreatedThisMonth;
    }

    public void setAdminsCreatedThisMonth(long adminsCreatedThisMonth) {
        this.adminsCreatedThisMonth = adminsCreatedThisMonth;
    }

    public long getAdminsNeverLoggedIn() {
        return adminsNeverLoggedIn;
    }

    public void setAdminsNeverLoggedIn(long adminsNeverLoggedIn) {
        this.adminsNeverLoggedIn = adminsNeverLoggedIn;
    }

    public long getAdminsWithRecentLogin() {
        return adminsWithRecentLogin;
    }

    public void setAdminsWithRecentLogin(long adminsWithRecentLogin) {
        this.adminsWithRecentLogin = adminsWithRecentLogin;
    }

    public long getTotalAdminActions() {
        return totalAdminActions;
    }

    public void setTotalAdminActions(long totalAdminActions) {
        this.totalAdminActions = totalAdminActions;
    }

    public long getClaimsApproved() {
        return claimsApproved;
    }

    public void setClaimsApproved(long claimsApproved) {
        this.claimsApproved = claimsApproved;
    }

    public long getClaimsRejected() {
        return claimsRejected;
    }

    public void setClaimsRejected(long claimsRejected) {
        this.claimsRejected = claimsRejected;
    }

    public long getPoliciesCreated() {
        return policiesCreated;
    }

    public void setPoliciesCreated(long policiesCreated) {
        this.policiesCreated = policiesCreated;
    }

    public long getPoliciesUpdated() {
        return policiesUpdated;
    }

    public void setPoliciesUpdated(long policiesUpdated) {
        this.policiesUpdated = policiesUpdated;
    }

    public long getCustomerRecordsViewed() {
        return customerRecordsViewed;
    }

    public void setCustomerRecordsViewed(long customerRecordsViewed) {
        this.customerRecordsViewed = customerRecordsViewed;
    }

    public long getFailedLoginAttempts() {
        return failedLoginAttempts;
    }

    public void setFailedLoginAttempts(long failedLoginAttempts) {
        this.failedLoginAttempts = failedLoginAttempts;
    }

    public long getSecurityEvents() {
        return securityEvents;
    }

    public void setSecurityEvents(long securityEvents) {
        this.securityEvents = securityEvents;
    }

    public List<AuditLogResponseDTO> getRecentActivity() {
        return recentActivity;
    }

    public void setRecentActivity(List<AuditLogResponseDTO> recentActivity) {
        this.recentActivity = recentActivity;
    }
}
