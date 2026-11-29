package com.aegis.auth.controller;

import com.aegis.auth.dto.*;
import com.aegis.auth.service.AuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

import java.util.Map;

@RestController
@RequestMapping("/auth")
@Tag(name = "Authentication Management", description = "Endpoints for user authentication, registration, Google OAuth, and JWT token issuance")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    @Operation(summary = "Authenticate user", description = "Authenticates user credentials. Returns JWT for customers and admins, or MFA_REQUIRED challenge for DBA.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Authentication successful or MFA challenge issued"),
            @ApiResponse(responseCode = "401", description = "Invalid credentials"),
            @ApiResponse(responseCode = "400", description = "Validation error on credentials payload")
    })
    public ResponseEntity<LoginResponseDTO> login(@Valid @RequestBody LoginRequestDTO loginRequest) {
        LoginResponseDTO response = authService.login(loginRequest);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/mfa/verify")
    @Operation(summary = "Verify DBA Email OTP", description = "Validates single-use 6-digit OTP for the active DBA challenge and issues final ROLE_DBA_ADMIN JWT token.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "OTP verified successfully and JWT issued"),
            @ApiResponse(responseCode = "401", description = "Invalid OTP code or expired challenge")
    })
    public ResponseEntity<LoginResponseDTO> verifyMfa(@Valid @RequestBody MfaVerifyRequestDTO verifyRequest) {
        LoginResponseDTO response = authService.verifyMfaOtp(verifyRequest);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/mfa/resend")
    @Operation(summary = "Resend DBA Email OTP", description = "Enforces 60s cooldown, invalidates prior challenge, generates new OTP, and dispatches via email.")
    public ResponseEntity<MfaChallengeResponseDTO> resendMfa(@RequestBody Map<String, String> request) {
        String challengeId = request.get("challengeId");
        if (challengeId == null || challengeId.isBlank()) {
            throw new IllegalArgumentException("challengeId is required");
        }
        MfaChallengeResponseDTO response = authService.resendMfaOtp(challengeId);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/register")
    @Operation(summary = "Register customer account", description = "Registers a new user account strictly with ROLE_USER and returns a signed JWT bearer token")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "201", description = "Registration successful"),
            @ApiResponse(responseCode = "400", description = "Validation error, duplicate username, or duplicate email")
    })
    public ResponseEntity<LoginResponseDTO> register(@Valid @RequestBody RegisterRequestDTO registerRequest) {
        LoginResponseDTO response = authService.register(registerRequest);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/oauth2/google/url")
    @Operation(summary = "Get Google OAuth authorization URL", description = "Generates a cryptographically random OAuth state and constructs Google OAuth 2.0 authorization URL")
    public ResponseEntity<OAuthUrlResponseDTO> getGoogleAuthorizationUrl() {
        OAuthUrlResponseDTO response = authService.getGoogleAuthorizationUrl();
        return ResponseEntity.ok(response);
    }

    @PostMapping("/oauth2/callback/google")
    @Operation(summary = "Exchange Google OAuth code", description = "Exchanges Google authorization code for identity tokens, validates ID claims, resolves/registers user, and issues Aegis JWT")
    public ResponseEntity<LoginResponseDTO> processGoogleOAuthCallback(@Valid @RequestBody OAuthCallbackRequestDTO callbackRequest) {
        LoginResponseDTO response = authService.processGoogleOAuthCallback(callbackRequest);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/oauth2/callback/google")
    @Operation(summary = "Fallback Google OAuth GET Redirect", description = "Redirects browser from Google callback to frontend React callback handler")
    public void handleGoogleRedirect(
            @RequestParam("code") String code,
            @RequestParam("state") String state,
            HttpServletResponse response) throws IOException {
        String targetUrl = "http://localhost:3000/oauth2/callback?code=" +
                URLEncoder.encode(code, StandardCharsets.UTF_8) +
                "&state=" + URLEncoder.encode(state, StandardCharsets.UTF_8);
        response.sendRedirect(targetUrl);
    }

    @GetMapping("/login/oauth2/code/google")
    @Operation(summary = "Fallback Google OAuth Code GET Redirect", description = "Redirects browser from alternative Google callback to frontend React callback handler")
    public void handleGoogleRedirectCode(
            @RequestParam("code") String code,
            @RequestParam("state") String state,
            HttpServletResponse response) throws IOException {
        String targetUrl = "http://localhost:3000/oauth2/callback?code=" +
                URLEncoder.encode(code, StandardCharsets.UTF_8) +
                "&state=" + URLEncoder.encode(state, StandardCharsets.UTF_8);
        response.sendRedirect(targetUrl);
    }
}
