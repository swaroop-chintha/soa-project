package com.aegis.otp.service;

import com.aegis.otp.dto.MfaChallengeResponseDTO;
import com.aegis.otp.dto.OtpVerifyResponseDTO;
import com.aegis.otp.entity.OtpChallenge;
import com.aegis.otp.repository.OtpChallengeRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.UUID;

@Service
public class OtpService {

    private static final Logger log = LoggerFactory.getLogger(OtpService.class);
    public static final String DESIGNATED_DBA_EMAIL = "maheshpavan811@gmail.com";
    private static final int OTP_EXPIRY_MINUTES = 5;
    private static final int MAX_ATTEMPTS = 5;
    private static final int COOLDOWN_SECONDS = 60;

    private final OtpChallengeRepository otpRepository;
    private final EmailService emailService;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();
    private final SecureRandom secureRandom = new SecureRandom();

    public OtpService(OtpChallengeRepository otpRepository, EmailService emailService) {
        this.otpRepository = otpRepository;
        this.emailService = emailService;
    }

    public boolean sendTestEmail(String email) {
        String target = (email != null && !email.isBlank()) ? email : DESIGNATED_DBA_EMAIL;
        if (!DESIGNATED_DBA_EMAIL.equalsIgnoreCase(target)) {
            log.error("Access Denied: Attempted to send test email to non-DBA email: {}", target);
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access Denied: Test email is strictly restricted to designated DBA.");
        }
        return emailService.sendTestEmail(target);
    }

    @Transactional
    public MfaChallengeResponseDTO generateOtp(String email, Long accountId) {
        // Strict enforcement: only designated DBA email can generate OTP
        if (!DESIGNATED_DBA_EMAIL.equalsIgnoreCase(email)) {
            log.error("Access Denied: Attempted to generate OTP for non-DBA email: {}", email);
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access Denied: OTP generation is strictly restricted to the designated DBA.");
        }

        int codeInt = 100000 + secureRandom.nextInt(900000);
        String otpCode = String.valueOf(codeInt);
        String otpHash = passwordEncoder.encode(otpCode);
        String challengeId = UUID.randomUUID().toString();
        LocalDateTime expiresAt = LocalDateTime.now().plusMinutes(OTP_EXPIRY_MINUTES);

        OtpChallenge challenge = new OtpChallenge(accountId, email, challengeId, otpHash, expiresAt);
        otpRepository.save(challenge);

        // Send email
        emailService.sendOtpEmail(email, otpCode, OTP_EXPIRY_MINUTES);

        log.info("OTP challenge generated: challengeId={}, expiresAt={}", challengeId, expiresAt);
        return new MfaChallengeResponseDTO(
                challengeId,
                email,
                EmailService.maskEmail(email),
                "OTP successfully generated and dispatched via email."
        );
    }

    @Transactional
    public OtpVerifyResponseDTO verifyOtp(String challengeId, String otpCode) {
        OtpChallenge challenge = otpRepository.findByChallengeId(challengeId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid or expired challenge"));

        if (Boolean.TRUE.equals(challenge.getUsed())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "This OTP has already been used");
        }

        if (LocalDateTime.now().isAfter(challenge.getExpiresAt())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "OTP code has expired");
        }

        if (challenge.getAttemptCount() >= MAX_ATTEMPTS) {
            challenge.setUsed(true);
            otpRepository.save(challenge);
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Maximum attempts exceeded");
        }

        boolean matches = passwordEncoder.matches(otpCode.trim(), challenge.getOtpHash());
        if (!matches) {
            challenge.setAttemptCount(challenge.getAttemptCount() + 1);
            otpRepository.save(challenge);
            int remaining = MAX_ATTEMPTS - challenge.getAttemptCount();
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid OTP code. " + remaining + " attempts remaining.");
        }

        challenge.setUsed(true);
        otpRepository.save(challenge);
        log.info("OTP successfully verified for challenge: {}", challengeId);
        return new OtpVerifyResponseDTO(true, challenge.getEmail(), challenge.getAccountId(), "OTP verified successfully");
    }

    @Transactional
    public MfaChallengeResponseDTO resendOtp(String challengeId) {
        OtpChallenge existing = otpRepository.findByChallengeId(challengeId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Challenge not found"));

        long elapsed = Duration.between(existing.getCreatedAt(), LocalDateTime.now()).getSeconds();
        if (elapsed < COOLDOWN_SECONDS) {
            long remaining = COOLDOWN_SECONDS - elapsed;
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Please wait " + remaining + " seconds before resending.");
        }

        existing.setUsed(true);
        otpRepository.save(existing);

        return generateOtp(existing.getEmail(), existing.getAccountId());
    }
}
