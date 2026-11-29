package com.aegis.auth.dto;

import jakarta.validation.constraints.NotBlank;

public class MfaVerifyRequestDTO {

    @NotBlank(message = "Challenge ID is required")
    private String challengeId;

    @NotBlank(message = "OTP code is required")
    private String otpCode;

    public MfaVerifyRequestDTO() {
    }

    public MfaVerifyRequestDTO(String challengeId, String otpCode) {
        this.challengeId = challengeId;
        this.otpCode = otpCode;
    }

    public String getChallengeId() {
        return challengeId;
    }

    public void setChallengeId(String challengeId) {
        this.challengeId = challengeId;
    }

    public String getOtpCode() {
        return otpCode;
    }

    public void setOtpCode(String otpCode) {
        this.otpCode = otpCode;
    }
}
