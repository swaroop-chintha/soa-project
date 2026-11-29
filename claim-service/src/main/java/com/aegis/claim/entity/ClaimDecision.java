package com.aegis.claim.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "claim_decisions")
public class ClaimDecision {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "claim_id", nullable = false)
    private Long claimId;

    @Column(name = "decision_status", nullable = false, length = 30)
    private String decisionStatus;

    @Column(name = "requested_amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal requestedAmount;

    @Column(name = "approved_amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal approvedAmount;

    @Column(name = "rejected_amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal rejectedAmount;

    @Column(name = "reason_code", nullable = false, length = 100)
    private String reasonCode;

    @Column(name = "customer_explanation", nullable = false, columnDefinition = "TEXT")
    private String customerExplanation;

    @Column(name = "internal_admin_remarks", columnDefinition = "TEXT")
    private String internalAdminRemarks;

    @Column(name = "policy_reference", length = 100)
    private String policyReference;

    @Column(name = "decision_made_by", nullable = false, length = 100)
    private String decisionMadeBy;

    @Column(name = "decision_timestamp", nullable = false)
    private LocalDateTime decisionTimestamp;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
        if (updatedAt == null) {
            updatedAt = LocalDateTime.now();
        }
        if (decisionTimestamp == null) {
            decisionTimestamp = LocalDateTime.now();
        }
        if (approvedAmount == null) {
            approvedAmount = BigDecimal.ZERO;
        }
        if (rejectedAmount == null) {
            rejectedAmount = BigDecimal.ZERO;
        }
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public ClaimDecision() {
    }

    public static Builder builder() {
        return new Builder();
    }

    public static class Builder {
        private Long id;
        private Long claimId;
        private String decisionStatus;
        private BigDecimal requestedAmount;
        private BigDecimal approvedAmount;
        private BigDecimal rejectedAmount;
        private String reasonCode;
        private String customerExplanation;
        private String internalAdminRemarks;
        private String policyReference;
        private String decisionMadeBy;
        private LocalDateTime decisionTimestamp;
        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;

        public Builder id(Long id) { this.id = id; return this; }
        public Builder claimId(Long claimId) { this.claimId = claimId; return this; }
        public Builder decisionStatus(String decisionStatus) { this.decisionStatus = decisionStatus; return this; }
        public Builder requestedAmount(BigDecimal requestedAmount) { this.requestedAmount = requestedAmount; return this; }
        public Builder approvedAmount(BigDecimal approvedAmount) { this.approvedAmount = approvedAmount; return this; }
        public Builder rejectedAmount(BigDecimal rejectedAmount) { this.rejectedAmount = rejectedAmount; return this; }
        public Builder reasonCode(String reasonCode) { this.reasonCode = reasonCode; return this; }
        public Builder customerExplanation(String customerExplanation) { this.customerExplanation = customerExplanation; return this; }
        public Builder internalAdminRemarks(String internalAdminRemarks) { this.internalAdminRemarks = internalAdminRemarks; return this; }
        public Builder policyReference(String policyReference) { this.policyReference = policyReference; return this; }
        public Builder decisionMadeBy(String decisionMadeBy) { this.decisionMadeBy = decisionMadeBy; return this; }
        public Builder decisionTimestamp(LocalDateTime decisionTimestamp) { this.decisionTimestamp = decisionTimestamp; return this; }
        public Builder createdAt(LocalDateTime createdAt) { this.createdAt = createdAt; return this; }
        public Builder updatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; return this; }

        public ClaimDecision build() {
            ClaimDecision decision = new ClaimDecision();
            decision.id = this.id;
            decision.claimId = this.claimId;
            decision.decisionStatus = this.decisionStatus;
            decision.requestedAmount = this.requestedAmount;
            decision.approvedAmount = this.approvedAmount;
            decision.rejectedAmount = this.rejectedAmount;
            decision.reasonCode = this.reasonCode;
            decision.customerExplanation = this.customerExplanation;
            decision.internalAdminRemarks = this.internalAdminRemarks;
            decision.policyReference = this.policyReference;
            decision.decisionMadeBy = this.decisionMadeBy;
            decision.decisionTimestamp = this.decisionTimestamp;
            decision.createdAt = this.createdAt;
            decision.updatedAt = this.updatedAt;
            return decision;
        }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getClaimId() { return claimId; }
    public void setClaimId(Long claimId) { this.claimId = claimId; }
    public String getDecisionStatus() { return decisionStatus; }
    public void setDecisionStatus(String decisionStatus) { this.decisionStatus = decisionStatus; }
    public BigDecimal getRequestedAmount() { return requestedAmount; }
    public void setRequestedAmount(BigDecimal requestedAmount) { this.requestedAmount = requestedAmount; }
    public BigDecimal getApprovedAmount() { return approvedAmount; }
    public void setApprovedAmount(BigDecimal approvedAmount) { this.approvedAmount = approvedAmount; }
    public BigDecimal getRejectedAmount() { return rejectedAmount; }
    public void setRejectedAmount(BigDecimal rejectedAmount) { this.rejectedAmount = rejectedAmount; }
    public String getReasonCode() { return reasonCode; }
    public void setReasonCode(String reasonCode) { this.reasonCode = reasonCode; }
    public String getCustomerExplanation() { return customerExplanation; }
    public void setCustomerExplanation(String customerExplanation) { this.customerExplanation = customerExplanation; }
    public String getInternalAdminRemarks() { return internalAdminRemarks; }
    public void setInternalAdminRemarks(String internalAdminRemarks) { this.internalAdminRemarks = internalAdminRemarks; }
    public String getPolicyReference() { return policyReference; }
    public void setPolicyReference(String policyReference) { this.policyReference = policyReference; }
    public String getDecisionMadeBy() { return decisionMadeBy; }
    public void setDecisionMadeBy(String decisionMadeBy) { this.decisionMadeBy = decisionMadeBy; }
    public LocalDateTime getDecisionTimestamp() { return decisionTimestamp; }
    public void setDecisionTimestamp(LocalDateTime decisionTimestamp) { this.decisionTimestamp = decisionTimestamp; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
