package com.aegis.claim.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

public class ClaimDecisionRequestDTO {

    @NotBlank(message = "Decision status is required (APPROVED, PARTIALLY_APPROVED, REJECTED)")
    private String decisionStatus;

    @NotNull(message = "Approved amount is required")
    @DecimalMin(value = "0.00", message = "Approved amount cannot be negative")
    private BigDecimal approvedAmount;

    @NotBlank(message = "Reason code is required")
    private String reasonCode;

    @NotBlank(message = "Customer-facing explanation is required")
    private String customerExplanation;

    private String internalAdminRemarks;

    private String policyReference;

    public ClaimDecisionRequestDTO() {
    }

    public ClaimDecisionRequestDTO(String decisionStatus, BigDecimal approvedAmount, String reasonCode,
                                   String customerExplanation, String internalAdminRemarks, String policyReference) {
        this.decisionStatus = decisionStatus;
        this.approvedAmount = approvedAmount;
        this.reasonCode = reasonCode;
        this.customerExplanation = customerExplanation;
        this.internalAdminRemarks = internalAdminRemarks;
        this.policyReference = policyReference;
    }

    public String getDecisionStatus() { return decisionStatus; }
    public void setDecisionStatus(String decisionStatus) { this.decisionStatus = decisionStatus; }
    public BigDecimal getApprovedAmount() { return approvedAmount; }
    public void setApprovedAmount(BigDecimal approvedAmount) { this.approvedAmount = approvedAmount; }
    public String getReasonCode() { return reasonCode; }
    public void setReasonCode(String reasonCode) { this.reasonCode = reasonCode; }
    public String getCustomerExplanation() { return customerExplanation; }
    public void setCustomerExplanation(String customerExplanation) { this.customerExplanation = customerExplanation; }
    public String getInternalAdminRemarks() { return internalAdminRemarks; }
    public void setInternalAdminRemarks(String internalAdminRemarks) { this.internalAdminRemarks = internalAdminRemarks; }
    public String getPolicyReference() { return policyReference; }
    public void setPolicyReference(String policyReference) { this.policyReference = policyReference; }
}
