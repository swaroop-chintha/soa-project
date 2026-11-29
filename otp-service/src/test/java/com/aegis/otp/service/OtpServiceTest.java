package com.aegis.otp.service;

import com.aegis.otp.dto.MfaChallengeResponseDTO;
import com.aegis.otp.dto.OtpVerifyResponseDTO;
import com.aegis.otp.entity.OtpChallenge;
import com.aegis.otp.repository.OtpChallengeRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class OtpServiceTest {

    @Mock
    private OtpChallengeRepository otpRepository;

    @Mock
    private EmailService emailService;

    private OtpService otpService;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    private static final String VALID_DBA_EMAIL = OtpService.DESIGNATED_DBA_EMAIL;
    private static final String UNAUTHORIZED_EMAIL = "attacker@external.com";

    @BeforeEach
    void setUp() {
        otpService = new OtpService(otpRepository, emailService);
    }

    @Test
    @DisplayName("Should successfully generate 6-digit hashed OTP for designated DBA email")
    void testGenerateOtp_Success() {
        when(emailService.sendOtpEmail(eq(VALID_DBA_EMAIL), anyString(), anyInt())).thenReturn(true);

        MfaChallengeResponseDTO response = otpService.generateOtp(VALID_DBA_EMAIL, 100L);

        assertThat(response).isNotNull();
        assertThat(response.getChallengeId()).isNotBlank();
        assertThat(response.getEmail()).isEqualTo(VALID_DBA_EMAIL);
        assertThat(response.getMaskedEmail()).isNotBlank();

        // Verify repository captured hashed OTP, NOT raw OTP
        ArgumentCaptor<OtpChallenge> captor = ArgumentCaptor.forClass(OtpChallenge.class);
        verify(otpRepository).save(captor.capture());
        OtpChallenge saved = captor.getValue();

        assertThat(saved.getEmail()).isEqualTo(VALID_DBA_EMAIL);
        assertThat(saved.getAccountId()).isEqualTo(100L);
        assertThat(saved.getUsed()).isFalse();
        assertThat(saved.getAttemptCount()).isZero();
        assertThat(saved.getExpiresAt()).isAfter(LocalDateTime.now());

        // Ensure OTP hash is a valid BCrypt hash, not a plaintext 6-digit number
        assertThat(saved.getOtpHash()).startsWith("$2a$");
        assertThat(saved.getOtpHash()).hasSizeGreaterThan(50);
        assertThat(saved.getOtpHash()).doesNotMatch("^\\d{6}$");

        // Verify email was dispatched with a 6-digit code
        ArgumentCaptor<String> otpCodeCaptor = ArgumentCaptor.forClass(String.class);
        verify(emailService).sendOtpEmail(eq(VALID_DBA_EMAIL), otpCodeCaptor.capture(), eq(5));
        String rawOtp = otpCodeCaptor.getValue();
        assertThat(rawOtp).matches("^\\d{6}$");
        assertThat(Integer.parseInt(rawOtp)).isBetween(100000, 999999);

        // Verify the BCrypt hash matches the raw OTP sent
        assertThat(passwordEncoder.matches(rawOtp, saved.getOtpHash())).isTrue();
    }

    @Test
    @DisplayName("Should reject OTP generation for unauthorized non-DBA email with 403 Forbidden")
    void testGenerateOtp_UnauthorizedEmail_ThrowsForbidden() {
        assertThatThrownBy(() -> otpService.generateOtp(UNAUTHORIZED_EMAIL, 200L))
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(ex -> {
                    ResponseStatusException rse = (ResponseStatusException) ex;
                    assertThat(rse.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
                    assertThat(rse.getReason()).contains("strictly restricted");
                });

        verifyNoInteractions(emailService);
        verifyNoInteractions(otpRepository);
    }

    @Test
    @DisplayName("Should successfully verify correct OTP code")
    void testVerifyOtp_Success() {
        String rawCode = "654321";
        String hashedCode = passwordEncoder.encode(rawCode);
        String challengeId = "test-challenge-uuid";

        OtpChallenge challenge = new OtpChallenge(101L, VALID_DBA_EMAIL, challengeId, hashedCode, LocalDateTime.now().plusMinutes(5));
        when(otpRepository.findByChallengeId(challengeId)).thenReturn(Optional.of(challenge));

        OtpVerifyResponseDTO result = otpService.verifyOtp(challengeId, rawCode);

        assertThat(result.isValid()).isTrue();
        assertThat(result.getEmail()).isEqualTo(VALID_DBA_EMAIL);
        assertThat(result.getAccountId()).isEqualTo(101L);
        assertThat(challenge.getUsed()).isTrue();
        verify(otpRepository).save(challenge);
    }

    @Test
    @DisplayName("Should reject incorrect OTP and increment attempt count")
    void testVerifyOtp_IncorrectCode_IncrementsAttempts() {
        String correctCode = "123456";
        String wrongCode = "999999";
        String hashedCode = passwordEncoder.encode(correctCode);
        String challengeId = "test-challenge-uuid";

        OtpChallenge challenge = new OtpChallenge(101L, VALID_DBA_EMAIL, challengeId, hashedCode, LocalDateTime.now().plusMinutes(5));
        when(otpRepository.findByChallengeId(challengeId)).thenReturn(Optional.of(challenge));

        assertThatThrownBy(() -> otpService.verifyOtp(challengeId, wrongCode))
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(ex -> {
                    ResponseStatusException rse = (ResponseStatusException) ex;
                    assertThat(rse.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
                    assertThat(rse.getReason()).contains("Invalid OTP code");
                });

        assertThat(challenge.getAttemptCount()).isEqualTo(1);
        assertThat(challenge.getUsed()).isFalse();
        verify(otpRepository).save(challenge);
    }

    @Test
    @DisplayName("Should reject already used OTP (Single-Use Enforcement)")
    void testVerifyOtp_AlreadyUsed_ThrowsUnauthorized() {
        String challengeId = "used-challenge-uuid";
        OtpChallenge challenge = new OtpChallenge(101L, VALID_DBA_EMAIL, challengeId, "hash", LocalDateTime.now().plusMinutes(5));
        challenge.setUsed(true);

        when(otpRepository.findByChallengeId(challengeId)).thenReturn(Optional.of(challenge));

        assertThatThrownBy(() -> otpService.verifyOtp(challengeId, "123456"))
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(ex -> {
                    ResponseStatusException rse = (ResponseStatusException) ex;
                    assertThat(rse.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
                    assertThat(rse.getReason()).contains("already been used");
                });
    }

    @Test
    @DisplayName("Should reject expired OTP")
    void testVerifyOtp_Expired_ThrowsUnauthorized() {
        String challengeId = "expired-challenge-uuid";
        OtpChallenge challenge = new OtpChallenge(101L, VALID_DBA_EMAIL, challengeId, "hash", LocalDateTime.now().minusMinutes(1));

        when(otpRepository.findByChallengeId(challengeId)).thenReturn(Optional.of(challenge));

        assertThatThrownBy(() -> otpService.verifyOtp(challengeId, "123456"))
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(ex -> {
                    ResponseStatusException rse = (ResponseStatusException) ex;
                    assertThat(rse.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
                    assertThat(rse.getReason()).contains("expired");
                });
    }

    @Test
    @DisplayName("Should lock out challenge after maximum verification attempts exceeded")
    void testVerifyOtp_MaxAttemptsExceeded_LocksChallenge() {
        String challengeId = "max-attempts-uuid";
        OtpChallenge challenge = new OtpChallenge(101L, VALID_DBA_EMAIL, challengeId, "hash", LocalDateTime.now().plusMinutes(5));
        challenge.setAttemptCount(5);

        when(otpRepository.findByChallengeId(challengeId)).thenReturn(Optional.of(challenge));

        assertThatThrownBy(() -> otpService.verifyOtp(challengeId, "123456"))
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(ex -> {
                    ResponseStatusException rse = (ResponseStatusException) ex;
                    assertThat(rse.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
                    assertThat(rse.getReason()).contains("Maximum attempts exceeded");
                });

        assertThat(challenge.getUsed()).isTrue();
        verify(otpRepository).save(challenge);
    }

    @Test
    @DisplayName("Should reject unknown challengeId with 401 Unauthorized")
    void testVerifyOtp_UnknownChallenge_ThrowsUnauthorized() {
        when(otpRepository.findByChallengeId("non-existent-id")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> otpService.verifyOtp("non-existent-id", "123456"))
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(ex -> {
                    ResponseStatusException rse = (ResponseStatusException) ex;
                    assertThat(rse.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
                });
    }

    @Test
    @DisplayName("Should reject resend within cooldown window with 429 Too Many Requests")
    void testResendOtp_WithinCooldown_ThrowsTooManyRequests() {
        String challengeId = "recent-challenge";
        OtpChallenge challenge = new OtpChallenge(101L, VALID_DBA_EMAIL, challengeId, "hash", LocalDateTime.now().plusMinutes(5));
        // Created just now (< 60 seconds ago)
        challenge.setCreatedAt(LocalDateTime.now().minusSeconds(10));

        when(otpRepository.findByChallengeId(challengeId)).thenReturn(Optional.of(challenge));

        assertThatThrownBy(() -> otpService.resendOtp(challengeId))
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(ex -> {
                    ResponseStatusException rse = (ResponseStatusException) ex;
                    assertThat(rse.getStatusCode()).isEqualTo(HttpStatus.TOO_MANY_REQUESTS);
                    assertThat(rse.getReason()).contains("Please wait");
                });
    }

    @Test
    @DisplayName("Should mask email addresses safely for logs and UI display")
    void testMaskEmail() {
        assertThat(EmailService.maskEmail("maheshpavan811@gmail.com"))
                .matches("m[\\*]+1@gmail\\.com");
        assertThat(EmailService.maskEmail("admin@aegis.com"))
                .matches("a[\\*]+n@aegis\\.com");
        assertThat(EmailService.maskEmail(null)).isEqualTo("***");
        assertThat(EmailService.maskEmail("invalid-email")).isEqualTo("***");
    }
}
