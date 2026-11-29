package com.aegis.otp.dto;

public class OtpVerifyResponseDTO {
    private boolean valid;
    private String email;
    private Long accountId;
    private String message;
    private String token; // Optional JWT token if issued directly

    public OtpVerifyResponseDTO() {
    }

    public OtpVerifyResponseDTO(boolean valid, String email, Long accountId, String message) {
        this.valid = valid;
        this.email = email;
        this.accountId = accountId;
        this.message = message;
    }

    public boolean isValid() { return valid; }
    public void setValid(boolean valid) { this.valid = valid; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public Long getAccountId() { return accountId; }
    public void setAccountId(Long accountId) { this.accountId = accountId; }
    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }
    public String getToken() { return token; }
    public void setToken(String token) { this.token = token; }
}
