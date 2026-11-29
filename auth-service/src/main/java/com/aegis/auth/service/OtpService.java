package com.aegis.auth.service;

import com.aegis.auth.dto.MfaChallengeResponseDTO;
import com.aegis.auth.entity.OtpChallenge;
import com.aegis.auth.entity.User;
import com.aegis.auth.exception.InvalidCredentialsException;
import com.aegis.auth.repository.OtpChallengeRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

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

    @Transactional
    public MfaChallengeResponseDTO generateDbaOtp(User dbaUser) {
        // Strict backend enforcement: OTP generation is exclusively for the designated DBA email
        if (!DESIGNATED_DBA_EMAIL.equalsIgnoreCase(dbaUser.getEmail())) {
            log.error("Security violation: Attempted to trigger DBA OTP for non-DBA email: {}", dbaUser.getEmail());
            throw new IllegalArgumentException("OTP MFA generation is restricted exclusively to the designated DBA identity.");
        }

        // Generate cryptographically secure 6-digit OTP
        int codeInt = 100000 + secureRandom.nextInt(900000);
        String otpCode = String.valueOf(codeInt);

        // Hash OTP before persistence
        String otpHash = passwordEncoder.encode(otpCode);
        String challengeId = UUID.randomUUID().toString();
        LocalDateTime expiresAt = LocalDateTime.now().plusMinutes(OTP_EXPIRY_MINUTES);

        OtpChallenge challenge = new OtpChallenge(
                dbaUser.getId(),
                dbaUser.getEmail(),
                challengeId,
                otpHash,
                expiresAt
        );
        otpRepository.save(challenge);

        // Deliver OTP via Email
        emailService.sendOtpEmail(dbaUser.getEmail(), otpCode, OTP_EXPIRY_MINUTES);

        log.info("DBA OTP challenge created: challengeId={}, account={}, expiresAt={}",
                challengeId, dbaUser.getUsername(), expiresAt);

        return new MfaChallengeResponseDTO(
                challengeId,
                dbaUser.getEmail(),
                EmailService.maskEmail(dbaUser.getEmail()),
                "Two-factor authentication required. An email OTP has been dispatched to your pre-registered address."
        );
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW, noRollbackFor = InvalidCredentialsException.class)
    public boolean verifyDbaOtp(String challengeId, String otpCode) {
        if (challengeId == null || challengeId.isBlank() || otpCode == null || otpCode.isBlank()) {
            throw new InvalidCredentialsException("Challenge ID and OTP code are required");
        }

        OtpChallenge challenge = otpRepository.findByChallengeId(challengeId)
                .orElseThrow(() -> new InvalidCredentialsException("Invalid or expired authentication challenge"));

        // Check if used
        if (Boolean.TRUE.equals(challenge.getUsed())) {
            log.warn("Attempted reuse of OTP challenge: {}", challengeId);
            throw new InvalidCredentialsException("This OTP challenge has already been used. Please log in again.");
        }

        // Check if expired
        if (LocalDateTime.now().isAfter(challenge.getExpiresAt())) {
            log.warn("Expired OTP challenge attempted: {}", challengeId);
            throw new InvalidCredentialsException("OTP code has expired. Please request a new code.");
        }

        // Check maximum attempts
        if (challenge.getAttemptCount() >= MAX_ATTEMPTS) {
            log.warn("Maximum OTP verification attempts exceeded for challenge: {}", challengeId);
            challenge.setUsed(true); // Invalidate challenge
            otpRepository.save(challenge);
            throw new InvalidCredentialsException("Maximum verification attempts exceeded. Please initiate a new login.");
        }

        // Validate OTP code hash
        boolean matches = passwordEncoder.matches(otpCode.trim(), challenge.getOtpHash());
        if (!matches) {
            challenge.setAttemptCount(challenge.getAttemptCount() + 1);
            otpRepository.saveAndFlush(challenge);
            int remaining = MAX_ATTEMPTS - challenge.getAttemptCount();
            log.warn("Failed OTP verification attempt ({}/{}) for challenge: {}", challenge.getAttemptCount(), MAX_ATTEMPTS, challengeId);
            throw new InvalidCredentialsException("Invalid OTP code. " + remaining + " attempts remaining.");
        }

        // Single-use: Mark as used
        challenge.setUsed(true);
        otpRepository.save(challenge);
        log.info("DBA OTP successfully validated for challenge: {}", challengeId);
        return true;
    }

    @Transactional
    public MfaChallengeResponseDTO resendDbaOtp(String challengeId, User dbaUser) {
        OtpChallenge existingChallenge = otpRepository.findByChallengeId(challengeId)
                .orElseThrow(() -> new InvalidCredentialsException("Invalid or expired authentication challenge"));

        // Enforce 60-second cooldown
        long elapsedSeconds = Duration.between(existingChallenge.getCreatedAt(), LocalDateTime.now()).getSeconds();
        if (elapsedSeconds < COOLDOWN_SECONDS) {
            long remainingSeconds = COOLDOWN_SECONDS - elapsedSeconds;
            throw new IllegalArgumentException("Please wait " + remainingSeconds + " seconds before requesting a new OTP.");
        }

        // Invalidate old challenge
        existingChallenge.setUsed(true);
        otpRepository.save(existingChallenge);

        // Generate and dispatch new challenge
        return generateDbaOtp(dbaUser);
    }
}
