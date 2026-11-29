package com.aegis.claim.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public class ClaimDecisionResponseDTO {

    private Long id;
    private Long claimId;
    private String claimNumber;
    private String decisionStatus;
    private BigDecimal requestedAmount;
    private BigDecimal approvedAmount;
    private BigDecimal rejectedAmount;
    private String reasonCode;
    private String customerExplanation;
    private String internalAdminRemarks; // Null for customer callers
    private String policyReference;
    private String decisionMadeBy; // Null for customer callers
    private LocalDateTime decisionTimestamp;
    private LocalDateTime createdAt;

    public ClaimDecisionResponseDTO() {
    }

    public static Builder builder() {
        return new Builder();
    }

    public static class Builder {
        private Long id;
        private Long claimId;
        private String claimNumber;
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

        public Builder id(Long id) { this.id = id; return this; }
        public Builder claimId(Long claimId) { this.claimId = claimId; return this; }
        public Builder claimNumber(String claimNumber) { this.claimNumber = claimNumber; return this; }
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

        public ClaimDecisionResponseDTO build() {
            ClaimDecisionResponseDTO dto = new ClaimDecisionResponseDTO();
            dto.id = this.id;
            dto.claimId = this.claimId;
            dto.claimNumber = this.claimNumber;
            dto.decisionStatus = this.decisionStatus;
            dto.requestedAmount = this.requestedAmount;
            dto.approvedAmount = this.approvedAmount;
            dto.rejectedAmount = this.rejectedAmount;
            dto.reasonCode = this.reasonCode;
            dto.customerExplanation = this.customerExplanation;
            dto.internalAdminRemarks = this.internalAdminRemarks;
            dto.policyReference = this.policyReference;
            dto.decisionMadeBy = this.decisionMadeBy;
            dto.decisionTimestamp = this.decisionTimestamp;
            dto.createdAt = this.createdAt;
            return dto;
        }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getClaimId() { return claimId; }
    public void setClaimId(Long claimId) { this.claimId = claimId; }
    public String getClaimNumber() { return claimNumber; }
    public void setClaimNumber(String claimNumber) { this.claimNumber = claimNumber; }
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
}
