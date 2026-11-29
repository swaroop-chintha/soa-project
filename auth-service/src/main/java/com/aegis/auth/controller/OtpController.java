package com.aegis.auth.controller;

import com.aegis.auth.dto.LoginResponseDTO;
import com.aegis.auth.dto.MfaChallengeResponseDTO;
import com.aegis.auth.dto.MfaVerifyRequestDTO;
import com.aegis.auth.entity.User;
import com.aegis.auth.repository.UserRepository;
import com.aegis.auth.service.AuthService;
import com.aegis.auth.service.OtpService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/otp")
public class OtpController {

    private final OtpService otpService;
    private final AuthService authService;
    private final UserRepository userRepository;

    public OtpController(OtpService otpService, AuthService authService, UserRepository userRepository) {
        this.otpService = otpService;
        this.authService = authService;
        this.userRepository = userRepository;
    }

    @PostMapping("/generate")
    public ResponseEntity<MfaChallengeResponseDTO> generateOtp(@RequestBody Map<String, String> request) {
        String email = request.get("email");
        if (email == null || email.isBlank()) {
            throw new IllegalArgumentException("email is required");
        }

        // Strict backend enforcement: OTP generation applies exclusively to the pre-registered DBA
        if (!OtpService.DESIGNATED_DBA_EMAIL.equalsIgnoreCase(email.trim())) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.FORBIDDEN,
                    "Access Denied: Email OTP generation is exclusively restricted to the designated DBA identity."
            );
        }

        User dbaUser = userRepository.findByEmailIgnoreCase(email.trim())
                .orElseThrow(() -> new IllegalArgumentException("Designated DBA user record not found"));

        return ResponseEntity.ok(otpService.generateDbaOtp(dbaUser));
    }

    @PostMapping("/verify")
    public ResponseEntity<LoginResponseDTO> verifyOtp(@Valid @RequestBody MfaVerifyRequestDTO request) {
        LoginResponseDTO response = authService.verifyMfaOtp(request);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/resend")
    public ResponseEntity<MfaChallengeResponseDTO> resendOtp(@RequestBody Map<String, String> request) {
        String challengeId = request.get("challengeId");
        if (challengeId == null || challengeId.isBlank()) {
            throw new IllegalArgumentException("challengeId is required");
        }
        return ResponseEntity.ok(authService.resendMfaOtp(challengeId));
    }
}
