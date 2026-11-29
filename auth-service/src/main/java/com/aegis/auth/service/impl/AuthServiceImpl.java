package com.aegis.auth.service.impl;

import com.aegis.auth.dto.*;
import com.aegis.auth.entity.OtpChallenge;
import com.aegis.auth.entity.User;
import com.aegis.auth.exception.InvalidCredentialsException;
import com.aegis.auth.repository.OtpChallengeRepository;
import com.aegis.auth.repository.UserRepository;
import com.aegis.auth.service.AuditService;
import com.aegis.auth.service.AuthService;
import com.aegis.auth.service.OtpService;
import com.aegis.auth.util.JwtTokenProvider;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.*;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.HttpStatusCodeException;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.server.ResponseStatusException;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class AuthServiceImpl implements AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthServiceImpl.class);

    private final UserRepository userRepository;
    private final OtpService otpService;
    private final OtpChallengeRepository otpChallengeRepository;
    private final AuditService auditService;
    private final JwtTokenProvider jwtTokenProvider;
    private final RestTemplate restTemplate;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    private static class OAuthStateData {
        final long expiresAt;
        final String redirectUri;

        OAuthStateData(long expiresAt, String redirectUri) {
            this.expiresAt = expiresAt;
            this.redirectUri = redirectUri;
        }
    }

    private final Map<String, OAuthStateData> validOAuthStates = new ConcurrentHashMap<>();

    @Value("${oauth2.google.client-id:}")
    private String googleClientId;

    @Value("${oauth2.google.client-secret:}")
    private String googleClientSecret;

    @Value("${oauth2.google.redirect-uri:http://localhost:3000/oauth2/callback}")
    private String googleRedirectUri;

    @Value("${dba.email:maheshpavan811@gmail.com}")
    private String dbaEmailConfig;

    @Value("${dba.username:dba_pavan}")
    private String dbaUsernameConfig;

    @Value("${dba.password:DbaSecure2026!#}")
    private String dbaPasswordConfig;

    public AuthServiceImpl(
            UserRepository userRepository,
            OtpService otpService,
            OtpChallengeRepository otpChallengeRepository,
            AuditService auditService,
            JwtTokenProvider jwtTokenProvider,
            RestTemplateBuilder restTemplateBuilder,
            @Value("${auth.users.admin.password:admin123}") String adminPassword,
            @Value("${auth.users.user.password:user123}") String userPassword) {
        this.userRepository = userRepository;
        this.otpService = otpService;
        this.otpChallengeRepository = otpChallengeRepository;
        this.auditService = auditService;
        this.jwtTokenProvider = jwtTokenProvider;
        this.restTemplate = restTemplateBuilder
                .setConnectTimeout(Duration.ofSeconds(10))
                .setReadTimeout(Duration.ofSeconds(10))
                .build();
    }

    @jakarta.annotation.PostConstruct
    @Transactional
    public void initDatabaseAccounts() {
        log.info("Initializing and verifying database security accounts...");

        // 1. Designated DBA Identity (ROLE_DBA_ADMIN)
        Optional<User> existingDba = userRepository.findByEmailIgnoreCase(dbaEmailConfig.trim());
        if (existingDba.isEmpty()) {
            existingDba = userRepository.findByUsernameIgnoreCase(dbaUsernameConfig.trim());
        }
        if (existingDba.isEmpty()) {
            User dba = new User(
                    dbaUsernameConfig.trim(),
                    passwordEncoder.encode(dbaPasswordConfig),
                    dbaEmailConfig.trim().toLowerCase(),
                    "ROLE_DBA_ADMIN",
                    "Database Administrator"
            );
            dba.setAccountStatus("ACTIVE");
            userRepository.save(dba);
            log.info("Successfully provisioned designated DBA account: {} ({})", dba.getUsername(), dba.getEmail());
        } else {
            User dba = existingDba.get();
            if (!"ROLE_DBA_ADMIN".equals(dba.getRole())) {
                dba.setRole("ROLE_DBA_ADMIN");
                userRepository.save(dba);
            }
        }

        // 2. System Administrator (ROLE_ADMIN)
        if (!userRepository.existsByUsernameIgnoreCase("admin")) {
            User admin = new User(
                    "admin",
                    passwordEncoder.encode("admin123"),
                    "admin@aegis.com",
                    "ROLE_ADMIN",
                    "System Administrator"
            );
            admin.setAccountStatus("ACTIVE");
            userRepository.save(admin);
            log.info("Provisioned default admin account in database.");
        }

        // 3. Demo User (ROLE_USER)
        if (!userRepository.existsByUsernameIgnoreCase("user")) {
            User regularUser = new User(
                    "user",
                    passwordEncoder.encode("user123"),
                    "user@aegis.com",
                    "ROLE_USER",
                    "Policy Holder"
            );
            regularUser.setAccountStatus("ACTIVE");
            userRepository.save(regularUser);
        }

        // 4. Seed baseline audit trail if empty
        if (auditService.countTotalActions() == 0) {
            auditService.recordAudit(null, "system", "ROLE_SYSTEM", "SYSTEM_STARTUP", "SECURITY", "0", "SUCCESS", "Security baseline initialized with PostgreSQL persistence", "127.0.0.1");
            auditService.recordAudit(null, "admin", "ROLE_ADMIN", "POLICY_CREATED", "POLICY", "POL-AUTO-001", "SUCCESS", "Comprehensive Motor Shield created", "127.0.0.1");
            auditService.recordAudit(null, "admin", "ROLE_ADMIN", "CLAIM_APPROVED", "CLAIM", "CLM1001", "SUCCESS", "Claim approved for coverage compliance", "127.0.0.1");
            auditService.recordAudit(null, "admin", "ROLE_ADMIN", "CLAIM_REJECTED", "CLAIM", "CLM1005", "SUCCESS", "Claim rejected due to policy exclusions", "127.0.0.1");
        }
    }

    @Override
    @Transactional
    public LoginResponseDTO login(LoginRequestDTO loginRequest) {
        String identifier = loginRequest.getUsername().trim();
        String password = loginRequest.getPassword();

        // 1. Locate user by username or email
        Optional<User> userOpt = userRepository.findByUsernameIgnoreCase(identifier);
        if (userOpt.isEmpty()) {
            userOpt = userRepository.findByEmailIgnoreCase(identifier);
        }

        if (userOpt.isEmpty()) {
            auditService.recordAudit(null, identifier, "UNKNOWN", "LOGIN_FAILED", "USER", identifier, "FAILURE", "Unknown user identifier", null);
            throw new InvalidCredentialsException("Invalid username or password");
        }

        User user = userOpt.get();

        // 2. Validate account status
        if ("DEACTIVATED".equalsIgnoreCase(user.getAccountStatus()) || "LOCKED".equalsIgnoreCase(user.getAccountStatus())) {
            auditService.recordAudit(user.getId(), user.getUsername(), user.getRole(), "LOGIN_BLOCKED", "USER", String.valueOf(user.getId()), "FAILURE", "Deactivated account attempted authentication", null);
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Account is deactivated. Please contact the Database Administrator.");
        }

        // 3. Validate password with BCrypt
        if (!passwordEncoder.matches(password, user.getPassword())) {
            user.setFailedLoginAttempts(user.getFailedLoginAttempts() + 1);
            userRepository.save(user);
            auditService.recordAudit(user.getId(), user.getUsername(), user.getRole(), "LOGIN_FAILED", "USER", String.valueOf(user.getId()), "FAILURE", "Bad password attempt (" + user.getFailedLoginAttempts() + ")", null);
            throw new InvalidCredentialsException("Invalid username or password");
        }

        // Password matches: reset failure count
        user.setFailedLoginAttempts(0);

        // 4. Role-based workflow
        if ("ROLE_DBA_ADMIN".equals(user.getRole())) {
            // STRICT MFA REQUIREMENT: Email OTP applies exclusively to the designated DBA
            MfaChallengeResponseDTO challenge = otpService.generateDbaOtp(user);
            auditService.recordAudit(user.getId(), user.getUsername(), user.getRole(), "DBA_MFA_CHALLENGE_ISSUED", "CHALLENGE", challenge.getChallengeId(), "PENDING", "Email OTP generated and dispatched", null);

            // Do NOT issue full JWT before OTP verification
            return LoginResponseDTO.mfaRequired(
                    challenge.getChallengeId(),
                    challenge.getEmail(),
                    challenge.getMaskedEmail(),
                    user.getUsername()
            );
        }

        // Ordinary accounts (ROLE_USER, ROLE_ADMIN): Issue JWT directly
        user.setLastLoginAt(LocalDateTime.now());
        userRepository.save(user);

        auditService.recordAudit(user.getId(), user.getUsername(), user.getRole(), "LOGIN_SUCCESS", "SESSION", user.getUsername(), "SUCCESS", "Direct login successful", null);

        String token = jwtTokenProvider.generateToken(user.getUsername(), user.getRole());
        return new LoginResponseDTO(
                token,
                "Bearer",
                user.getUsername(),
                user.getRole(),
                jwtTokenProvider.getExpirationMs()
        );
    }

    @Override
    @Transactional(noRollbackFor = InvalidCredentialsException.class)
    public LoginResponseDTO verifyMfaOtp(MfaVerifyRequestDTO verifyRequest) {
        String challengeId = verifyRequest.getChallengeId();
        String otpCode = verifyRequest.getOtpCode();

        // 1. Validate OTP challenge
        otpService.verifyDbaOtp(challengeId, otpCode);

        // 2. Fetch challenge to resolve account
        OtpChallenge challenge = otpChallengeRepository.findByChallengeId(challengeId)
                .orElseThrow(() -> new InvalidCredentialsException("Challenge not found"));

        User dbaUser = null;
        if (challenge.getAccountId() != null) {
            dbaUser = userRepository.findById(challenge.getAccountId()).orElse(null);
        }
        if (dbaUser == null) {
            dbaUser = userRepository.findByEmailIgnoreCase(challenge.getEmail())
                    .orElseThrow(() -> new InvalidCredentialsException("DBA user account not found"));
        }

        // 3. Mark login timestamp
        dbaUser.setLastLoginAt(LocalDateTime.now());
        userRepository.save(dbaUser);

        // 4. Record audit event
        auditService.recordAudit(
                dbaUser.getId(),
                dbaUser.getUsername(),
                "ROLE_DBA_ADMIN",
                "DBA_LOGIN_SUCCESS",
                "SESSION",
                dbaUser.getUsername(),
                "SUCCESS",
                "DBA successfully authenticated via Email OTP",
                null
        );

        // 5. Issue final privileged JWT
        String token = jwtTokenProvider.generateToken(dbaUser.getUsername(), dbaUser.getRole());
        return new LoginResponseDTO(
                token,
                "Bearer",
                dbaUser.getUsername(),
                dbaUser.getRole(),
                jwtTokenProvider.getExpirationMs()
        );
    }

    @Override
    @Transactional
    public MfaChallengeResponseDTO resendMfaOtp(String challengeId) {
        OtpChallenge challenge = otpChallengeRepository.findByChallengeId(challengeId)
                .orElseThrow(() -> new InvalidCredentialsException("Authentication challenge not found"));

        User dbaUser = userRepository.findByEmailIgnoreCase(challenge.getEmail())
                .orElseThrow(() -> new InvalidCredentialsException("DBA user account not found"));

        MfaChallengeResponseDTO response = otpService.resendDbaOtp(challengeId, dbaUser);
        auditService.recordAudit(dbaUser.getId(), dbaUser.getUsername(), "ROLE_DBA_ADMIN", "DBA_MFA_RESEND", "CHALLENGE", response.getChallengeId(), "SUCCESS", "OTP resent via email", null);
        return response;
    }

    @Override
    @Transactional
    public LoginResponseDTO register(RegisterRequestDTO registerRequest) {
        String username = registerRequest.getUsername().trim();
        String email = registerRequest.getEmail().trim();
        String password = registerRequest.getPassword();
        String fullName = registerRequest.getFullName() != null ? registerRequest.getFullName().trim() : username;

        if (userRepository.existsByUsernameIgnoreCase(username)) {
            throw new IllegalArgumentException("Username '" + username + "' is already taken");
        }

        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new IllegalArgumentException("Email '" + email + "' is already registered");
        }

        // Strict role policy: Public registration can NEVER assign ROLE_ADMIN or ROLE_DBA_ADMIN
        String assignedRole = "ROLE_USER";

        String encodedPassword = passwordEncoder.encode(password);
        User newUser = new User(username, encodedPassword, email, assignedRole, fullName);
        newUser.setAccountStatus("ACTIVE");
        User saved = userRepository.save(newUser);

        auditService.recordAudit(saved.getId(), saved.getUsername(), assignedRole, "CUSTOMER_REGISTERED", "USER", String.valueOf(saved.getId()), "SUCCESS", "Public customer registration", null);

        String token = jwtTokenProvider.generateToken(saved.getUsername(), saved.getRole());
        return new LoginResponseDTO(
                token,
                "Bearer",
                saved.getUsername(),
                saved.getRole(),
                jwtTokenProvider.getExpirationMs()
        );
    }

    @Override
    public OAuthUrlResponseDTO getGoogleAuthorizationUrl() {
        if (googleClientId == null || googleClientId.isBlank() ||
                googleClientSecret == null || googleClientSecret.isBlank()) {
            throw new IllegalStateException("Google OAuth credentials are not configured.");
        }

        long now = System.currentTimeMillis();
        validOAuthStates.entrySet().removeIf(entry -> entry.getValue().expiresAt < now);

        String state = UUID.randomUUID().toString();
        String effectiveRedirectUri = (googleRedirectUri != null && !googleRedirectUri.isBlank())
                ? googleRedirectUri.trim()
                : "http://localhost:3000/oauth2/callback";

        validOAuthStates.put(state, new OAuthStateData(now + 600000, effectiveRedirectUri));

        String authUrl = "https://accounts.google.com/o/oauth2/v2/auth?" +
                "client_id=" + URLEncoder.encode(googleClientId.trim(), StandardCharsets.UTF_8) +
                "&redirect_uri=" + URLEncoder.encode(effectiveRedirectUri, StandardCharsets.UTF_8) +
                "&response_type=code" +
                "&scope=" + URLEncoder.encode("openid email profile", StandardCharsets.UTF_8) +
                "&state=" + URLEncoder.encode(state, StandardCharsets.UTF_8) +
                "&access_type=offline" +
                "&prompt=select_account";

        return new OAuthUrlResponseDTO(authUrl, state);
    }

    @Override
    @Transactional
    public LoginResponseDTO processGoogleOAuthCallback(OAuthCallbackRequestDTO callbackRequest) {
        if (googleClientId == null || googleClientId.isBlank() ||
                googleClientSecret == null || googleClientSecret.isBlank()) {
            throw new IllegalStateException("Google OAuth credentials are not configured.");
        }

        String state = callbackRequest.getState();
        String code = callbackRequest.getCode();

        OAuthStateData stateData = validOAuthStates.remove(state);
        if (stateData == null || System.currentTimeMillis() > stateData.expiresAt) {
            throw new IllegalArgumentException("Invalid or expired OAuth state parameter.");
        }

        String exchangeRedirectUri = stateData.redirectUri;

        HttpHeaders tokenHeaders = new HttpHeaders();
        tokenHeaders.setContentType(MediaType.APPLICATION_FORM_URLENCODED);

        MultiValueMap<String, String> tokenParams = new LinkedMultiValueMap<>();
        tokenParams.add("client_id", googleClientId.trim());
        tokenParams.add("client_secret", googleClientSecret.trim());
        tokenParams.add("code", code);
        tokenParams.add("grant_type", "authorization_code");
        tokenParams.add("redirect_uri", exchangeRedirectUri);

        HttpEntity<MultiValueMap<String, String>> tokenRequestEntity = new HttpEntity<>(tokenParams, tokenHeaders);

        ParameterizedTypeReference<Map<String, Object>> mapTypeRef = new ParameterizedTypeReference<>() {};
        ResponseEntity<Map<String, Object>> tokenResponse;
        try {
            tokenResponse = restTemplate.exchange(
                    "https://oauth2.googleapis.com/token",
                    HttpMethod.POST,
                    tokenRequestEntity,
                    mapTypeRef);
        } catch (HttpStatusCodeException ex) {
            log.error("Google token exchange failed: {}", ex.getResponseBodyAsString());
            throw new IllegalArgumentException("Google token exchange failed: " + ex.getResponseBodyAsString());
        }

        Map<String, Object> tokenResponseBody = tokenResponse.getBody();
        if (tokenResponseBody == null || !tokenResponseBody.containsKey("id_token")) {
            throw new IllegalArgumentException("Google did not return an id_token");
        }

        String idToken = (String) tokenResponseBody.get("id_token");

        Map<String, Object> tokenInfo;
        try {
            ResponseEntity<Map<String, Object>> tokenInfoResponse = restTemplate.exchange(
                    "https://oauth2.googleapis.com/tokeninfo?id_token=" + idToken,
                    HttpMethod.GET,
                    null,
                    mapTypeRef);
            tokenInfo = tokenInfoResponse.getBody();
        } catch (Exception ex) {
            throw new IllegalArgumentException("Failed to verify Google token claims: " + ex.getMessage());
        }

        if (tokenInfo == null) {
            throw new IllegalArgumentException("Google tokeninfo returned an empty payload");
        }

        Object emailVerified = tokenInfo.get("email_verified");
        if (emailVerified != null && "false".equalsIgnoreCase(emailVerified.toString())) {
            throw new IllegalArgumentException("Google identity email is not verified");
        }

        String email = (String) tokenInfo.get("email");
        if (email == null || email.isBlank()) {
            throw new IllegalArgumentException("Google identity email claim is missing");
        }

        String name = (String) tokenInfo.getOrDefault("name", email.split("@")[0]);

        // Find or create user
        Optional<User> existingUser = userRepository.findByEmailIgnoreCase(email);
        User user;
        if (existingUser.isPresent()) {
            user = existingUser.get();
            // Strict role separation: Google OAuth cannot be used to log into privileged Administrator or DBA accounts
            if ("ROLE_DBA_ADMIN".equals(user.getRole()) || "ROLE_ADMIN".equals(user.getRole())) {
                throw new IllegalArgumentException("Google OAuth cannot be used to authenticate Administrator or DBA accounts. Please use standard credential login.");
            }
        } else {
            String baseUsername = email.split("@")[0].replaceAll("[^a-zA-Z0-9_]", "");
            if (baseUsername.length() < 3) baseUsername = "user_" + baseUsername;
            String finalUsername = baseUsername;
            int suffix = 1;
            while (userRepository.existsByUsernameIgnoreCase(finalUsername)) {
                finalUsername = baseUsername + suffix++;
            }

            user = new User(finalUsername, passwordEncoder.encode(UUID.randomUUID().toString()), email, "ROLE_USER", name);
            user.setAccountStatus("ACTIVE");
            user = userRepository.save(user);
        }

        String aegisJwt = jwtTokenProvider.generateToken(user.getUsername(), user.getRole());
        return new LoginResponseDTO(
                aegisJwt,
                "Bearer",
                user.getUsername(),
                user.getRole(),
                jwtTokenProvider.getExpirationMs());
    }
}
