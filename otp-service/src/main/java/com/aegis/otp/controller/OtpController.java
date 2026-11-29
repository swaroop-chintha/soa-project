package com.aegis.otp.controller;

import com.aegis.otp.dto.MfaChallengeResponseDTO;
import com.aegis.otp.dto.MfaVerifyRequestDTO;
import com.aegis.otp.dto.OtpVerifyResponseDTO;
import com.aegis.otp.service.OtpService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/otp")
public class OtpController {

    private final OtpService otpService;

    public OtpController(OtpService otpService) {
        this.otpService = otpService;
    }

    @PostMapping("/generate")
    public ResponseEntity<MfaChallengeResponseDTO> generateOtp(@RequestBody Map<String, Object> request) {
        String email = (String) request.get("email");
        Long accountId = null;
        if (request.containsKey("accountId") && request.get("accountId") != null) {
            accountId = Long.valueOf(String.valueOf(request.get("accountId")));
        }
        return ResponseEntity.ok(otpService.generateOtp(email, accountId));
    }

    @PostMapping("/verify")
    public ResponseEntity<OtpVerifyResponseDTO> verifyOtp(@Valid @RequestBody MfaVerifyRequestDTO request) {
        return ResponseEntity.ok(otpService.verifyOtp(request.getChallengeId(), request.getOtpCode()));
    }

    @PostMapping("/resend")
    public ResponseEntity<MfaChallengeResponseDTO> resendOtp(@RequestBody Map<String, String> request) {
        String challengeId = request.get("challengeId");
        return ResponseEntity.ok(otpService.resendOtp(challengeId));
    }

    @PostMapping("/test-email")
    public ResponseEntity<Map<String, Object>> sendTestEmail(@RequestBody(required = false) Map<String, String> request) {
        String targetEmail = (request != null && request.containsKey("email")) ? request.get("email") : OtpService.DESIGNATED_DBA_EMAIL;
        try {
            boolean sent = otpService.sendTestEmail(targetEmail);
            return ResponseEntity.ok(Map.of(
                    "status", "SUCCESS",
                    "subject", "AEGIS — DBA OTP Email Delivery Test",
                    "recipient", targetEmail,
                    "smtpAccepted", sent,
                    "message", "Test email accepted by SMTP server for delivery."
            ));
        } catch (org.springframework.web.server.ResponseStatusException rse) {
            throw rse;
        } catch (Exception e) {
            return ResponseEntity.status(org.springframework.http.HttpStatus.INTERNAL_SERVER_ERROR).body(Map.of(
                    "status", "FAILED",
                    "recipient", targetEmail,
                    "error", e.getMessage() != null ? e.getMessage() : "SMTP Delivery Error"
            ));
        }
    }
}
