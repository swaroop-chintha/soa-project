package com.aegis.auth.dto;

public class MfaChallengeResponseDTO {
    private String status = "MFA_REQUIRED";
    private String challengeId;
    private String email;
    private String maskedEmail;
    private String message;
    private String role = "ROLE_DBA_ADMIN";
    private int expiresInSeconds = 300;
    private int cooldownSeconds = 60;

    public MfaChallengeResponseDTO() {
    }

    public MfaChallengeResponseDTO(String challengeId, String email, String maskedEmail, String message) {
        this.status = "MFA_REQUIRED";
        this.challengeId = challengeId;
        this.email = email;
        this.maskedEmail = maskedEmail;
        this.message = message;
        this.role = "ROLE_DBA_ADMIN";
        this.expiresInSeconds = 300;
        this.cooldownSeconds = 60;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getChallengeId() {
        return challengeId;
    }

    public void setChallengeId(String challengeId) {
        this.challengeId = challengeId;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getMaskedEmail() {
        return maskedEmail;
    }

    public void setMaskedEmail(String maskedEmail) {
        this.maskedEmail = maskedEmail;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    public int getExpiresInSeconds() {
        return expiresInSeconds;
    }

    public void setExpiresInSeconds(int expiresInSeconds) {
        this.expiresInSeconds = expiresInSeconds;
    }

    public int getCooldownSeconds() {
        return cooldownSeconds;
    }

    public void setCooldownSeconds(int cooldownSeconds) {
        this.cooldownSeconds = cooldownSeconds;
    }
}
