package com.aegis.auth.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

@JsonInclude(JsonInclude.Include.NON_NULL)
public class LoginResponseDTO {

    private String token;
    private String type = "Bearer";
    private String username;
    private String role;
    private Long expiresInMs;

    private String status;
    private String challengeId;
    private String email;
    private String maskedEmail;
    private String message;

    public LoginResponseDTO() {
    }

    public LoginResponseDTO(String token, String type, String username, String role, long expiresInMs) {
        this.token = token;
        this.type = type;
        this.username = username;
        this.role = role;
        this.expiresInMs = expiresInMs;
        this.status = "SUCCESS";
    }

    public static LoginResponseDTO mfaRequired(String challengeId, String email, String maskedEmail, String username) {
        LoginResponseDTO dto = new LoginResponseDTO();
        dto.setStatus("MFA_REQUIRED");
        dto.setChallengeId(challengeId);
        dto.setEmail(email);
        dto.setMaskedEmail(maskedEmail);
        dto.setUsername(username);
        dto.setRole("ROLE_DBA_ADMIN");
        dto.setMessage("Two-factor authentication required for Database Administrator access.");
        return dto;
    }

    public String getToken() {
        return token;
    }

    public void setToken(String token) {
        this.token = token;
    }

    public String getType() {
        return type;
    }

    public void setType(String type) {
        this.type = type;
    }

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    public Long getExpiresInMs() {
        return expiresInMs;
    }

    public void setExpiresInMs(Long expiresInMs) {
        this.expiresInMs = expiresInMs;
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
}
