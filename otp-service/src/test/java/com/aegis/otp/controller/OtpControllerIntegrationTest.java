package com.aegis.otp.controller;

import com.aegis.otp.dto.MfaChallengeResponseDTO;
import com.aegis.otp.dto.MfaVerifyRequestDTO;
import com.aegis.otp.dto.OtpVerifyResponseDTO;
import com.aegis.otp.service.OtpService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(OtpController.class)
@ActiveProfiles("test")
class OtpControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private OtpService otpService;

    @MockBean
    private JavaMailSender mailSender;

    private static final String DBA_EMAIL = OtpService.DESIGNATED_DBA_EMAIL;

    @Test
    @DisplayName("POST /otp/generate returns 200 OK with challenge metadata for valid DBA email")
    void testGenerateOtp_Success() throws Exception {
        MfaChallengeResponseDTO mockResponse = new MfaChallengeResponseDTO(
                "chal-1234",
                DBA_EMAIL,
                "m***1@gmail.com",
                "OTP dispatched"
        );
        when(otpService.generateOtp(eq(DBA_EMAIL), eq(42L))).thenReturn(mockResponse);

        mockMvc.perform(post("/otp/generate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", DBA_EMAIL,
                                "accountId", 42
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.challengeId").value("chal-1234"))
                .andExpect(jsonPath("$.email").value(DBA_EMAIL))
                .andExpect(jsonPath("$.maskedEmail").value("m***1@gmail.com"));
    }

    @Test
    @DisplayName("POST /otp/generate returns 403 Forbidden for unauthorized non-DBA email")
    void testGenerateOtp_Unauthorized_Returns403() throws Exception {
        when(otpService.generateOtp(eq("external@domain.com"), eq(null)))
                .thenThrow(new ResponseStatusException(HttpStatus.FORBIDDEN, "Access Denied"));

        mockMvc.perform(post("/otp/generate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", "external@domain.com"
                        ))))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("POST /otp/verify returns 200 OK on correct OTP")
    void testVerifyOtp_Success() throws Exception {
        OtpVerifyResponseDTO mockResponse = new OtpVerifyResponseDTO(
                true,
                DBA_EMAIL,
                42L,
                "OTP verified successfully"
        );
        when(otpService.verifyOtp("chal-1234", "123456")).thenReturn(mockResponse);

        MfaVerifyRequestDTO req = new MfaVerifyRequestDTO();
        req.setChallengeId("chal-1234");
        req.setOtpCode("123456");

        mockMvc.perform(post("/otp/verify")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.valid").value(true))
                .andExpect(jsonPath("$.email").value(DBA_EMAIL));
    }

    @Test
    @DisplayName("POST /otp/verify returns 401 Unauthorized on invalid OTP code")
    void testVerifyOtp_InvalidCode_Returns401() throws Exception {
        when(otpService.verifyOtp("chal-1234", "999999"))
                .thenThrow(new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid OTP code"));

        MfaVerifyRequestDTO req = new MfaVerifyRequestDTO();
        req.setChallengeId("chal-1234");
        req.setOtpCode("999999");

        mockMvc.perform(post("/otp/verify")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("POST /otp/resend returns 429 Too Many Requests when cooldown is active")
    void testResendOtp_Cooldown_Returns429() throws Exception {
        when(otpService.resendOtp("chal-1234"))
                .thenThrow(new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Please wait"));

        mockMvc.perform(post("/otp/resend")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("challengeId", "chal-1234"))))
                .andExpect(status().isTooManyRequests());
    }

    @Test
    @DisplayName("POST /otp/test-email returns 200 OK when SMTP accepts test email")
    void testSendTestEmail_Success() throws Exception {
        when(otpService.sendTestEmail(DBA_EMAIL)).thenReturn(true);

        mockMvc.perform(post("/otp/test-email")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", DBA_EMAIL))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("SUCCESS"))
                .andExpect(jsonPath("$.recipient").value(DBA_EMAIL))
                .andExpect(jsonPath("$.smtpAccepted").value(true));
    }
}
