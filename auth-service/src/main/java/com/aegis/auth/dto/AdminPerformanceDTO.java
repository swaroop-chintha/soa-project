package com.aegis.auth.dto;

import java.time.LocalDateTime;

public class AdminPerformanceDTO {
    private Long adminId;
    private String username;
    private String fullName;
    private long totalClaimsReviewed;
    private long claimsApproved;
    private long claimsRejected;
    private long policiesCreated;
    private long policiesUpdated;
    private long totalActions;
    private String avgClaimProcessingTime;
    private LocalDateTime lastLoginDate;
    private int failedLoginAttempts;

    public AdminPerformanceDTO() {
    }

    public Long getAdminId() {
        return adminId;
    }

    public void setAdminId(Long adminId) {
        this.adminId = adminId;
    }

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public long getTotalClaimsReviewed() {
        return totalClaimsReviewed;
    }

    public void setTotalClaimsReviewed(long totalClaimsReviewed) {
        this.totalClaimsReviewed = totalClaimsReviewed;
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

    public long getTotalActions() {
        return totalActions;
    }

    public void setTotalActions(long totalActions) {
        this.totalActions = totalActions;
    }

    public String getAvgClaimProcessingTime() {
        return avgClaimProcessingTime;
    }

    public void setAvgClaimProcessingTime(String avgClaimProcessingTime) {
        this.avgClaimProcessingTime = avgClaimProcessingTime;
    }

    public LocalDateTime getLastLoginDate() {
        return lastLoginDate;
    }

    public void setLastLoginDate(LocalDateTime lastLoginDate) {
        this.lastLoginDate = lastLoginDate;
    }

    public int getFailedLoginAttempts() {
        return failedLoginAttempts;
    }

    public void setFailedLoginAttempts(int failedLoginAttempts) {
        this.failedLoginAttempts = failedLoginAttempts;
    }
}
