package com.aegis.auth.service;

import com.aegis.auth.dto.*;

public interface AuthService {
    LoginResponseDTO login(LoginRequestDTO loginRequest);
    LoginResponseDTO register(RegisterRequestDTO registerRequest);
    OAuthUrlResponseDTO getGoogleAuthorizationUrl();
    LoginResponseDTO processGoogleOAuthCallback(OAuthCallbackRequestDTO callbackRequest);
    LoginResponseDTO verifyMfaOtp(MfaVerifyRequestDTO verifyRequest);
    MfaChallengeResponseDTO resendMfaOtp(String challengeId);
}
