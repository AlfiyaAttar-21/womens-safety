package com.WomensSafety.womens_safety.service;

import com.WomensSafety.womens_safety.dto.*;
import com.WomensSafety.womens_safety.entity.Role;
import com.WomensSafety.womens_safety.entity.User;
import com.WomensSafety.womens_safety.exception.ApiException;
import com.WomensSafety.womens_safety.repository.UserRepository;
import com.WomensSafety.womens_safety.security.JwtService;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.util.Map;
import java.util.Objects;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final OtpService otpService;
    private final JwtService jwtService;
    private final RestClient restClient = RestClient.create();

    @Value("${app.google.client-id:}")
    private String googleClientId;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            OtpService otpService,
            JwtService jwtService) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.otpService = otpService;
        this.jwtService = jwtService;
    }

    // Register
    @Transactional
    public void register(RegisterRequest req) {

        if (userRepository.existsByPhoneNumber(req.getPhoneNumber())) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "Phone number already registered"
            );
        }

        String email = req.getEmail() == null
                ? ""
                : req.getEmail().trim().toLowerCase();

        if (email.isEmpty()) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "Email is required"
            );
        }

        if (userRepository.existsByEmail(email)) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "Email already registered"
            );
        }

        if (Objects.equals(req.getNormalPin(), req.getDuressPin())) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "Duress PIN must be different from normal PIN"
            );
        }

        User user = new User();

        user.setName(req.getName().trim());
        user.setPhoneNumber(req.getPhoneNumber());
        user.setEmail(email);

        user.setPasswordHash(
                passwordEncoder.encode(req.getPassword())
        );

        user.setNormalPinHash(
                passwordEncoder.encode(req.getNormalPin())
        );

        user.setDuressPinHash(
                passwordEncoder.encode(req.getDuressPin())
        );

        user.setRole(Role.ROLE_USER);

        userRepository.saveAndFlush(user);

        // Send registration OTP
        otpService.sendOtp(user.getPhoneNumber());
    }

    // Resend Registration OTP
    public void resendOtp(String phoneNumber) {

        User user = userRepository.findByPhoneNumber(phoneNumber)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        "User not found"
                ));

        if (user.isPhoneVerified()) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "Account already verified"
            );
        }

        otpService.sendOtp(phoneNumber);
    }

    // Verify Registration OTP and automatically log in
    @Transactional(noRollbackFor = ApiException.class)
    public AuthResponse verifyOtp(VerifyOtpRequest req) {

        User user = userRepository.findByPhoneNumber(req.getPhoneNumber())
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        "User not found"
                ));

        otpService.verifyOtp(
                req.getPhoneNumber(),
                req.getOtp()
        );

        user.setPhoneVerified(true);
        userRepository.save(user);

        if (!user.isActive()) {
            throw new ApiException(
                    HttpStatus.FORBIDDEN,
                    "Account suspended"
            );
        }

        return generateAuthResponse(user);
    }

    // Login
    public AuthResponse login(LoginRequest req) {

        User user = userRepository.findByPhoneNumber(req.getPhoneNumber())
                .orElseThrow(() -> new ApiException(
                        HttpStatus.UNAUTHORIZED,
                        "Invalid phone number or password"
                ));

        if (user.getPasswordHash() == null || !passwordEncoder.matches(
                req.getPassword(),
                user.getPasswordHash())) {

            throw new ApiException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid phone number or password"
            );
        }

        if (!user.isPhoneVerified()) {
            throw new ApiException(
                    HttpStatus.FORBIDDEN,
                    "Verify your account with the OTP first"
            );
        }

        if (!user.isActive()) {
            throw new ApiException(
                    HttpStatus.FORBIDDEN,
                    "Account suspended"
            );
        }

        return generateAuthResponse(user);
    }

    // Google Login
    @Transactional
    public AuthResponse googleLogin(String accessToken) {

        if (googleClientId == null || googleClientId.isBlank()) {
            throw new ApiException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Google Client ID is not configured on the server"
            );
        }

        if (accessToken == null || accessToken.isBlank()) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "Google access token is required"
            );
        }

        Map<String, Object> tokenInfo;
        Map<String, Object> userInfo;

        try {
            // Verify token was issued for our SafeHer Google OAuth Client
            tokenInfo = restClient.get()
                    .uri(uriBuilder -> uriBuilder
                            .scheme("https")
                            .host("oauth2.googleapis.com")
                            .path("/tokeninfo")
                            .queryParam("access_token", accessToken)
                            .build())
                    .retrieve()
                    .body(new ParameterizedTypeReference<>() {});

            // Fetch verified profile from Google
            userInfo = restClient.get()
                    .uri("https://www.googleapis.com/oauth2/v3/userinfo")
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken)
                    .retrieve()
                    .body(new ParameterizedTypeReference<>() {});
        } catch (RestClientException ex) {
            throw new ApiException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid or expired Google token"
            );
        }

        if (tokenInfo == null || userInfo == null) {
            throw new ApiException(
                    HttpStatus.UNAUTHORIZED,
                    "Unable to verify Google account"
            );
        }

        String audience = String.valueOf(tokenInfo.getOrDefault("aud", ""));
        if (!googleClientId.trim().equals(audience)) {
            throw new ApiException(
                    HttpStatus.UNAUTHORIZED,
                    "Google token client mismatch"
            );
        }

        Object verifiedObj = userInfo.get("email_verified");
        boolean emailVerified = Boolean.TRUE.equals(verifiedObj)
                || "true".equalsIgnoreCase(String.valueOf(verifiedObj));

        String email = userInfo.get("email") == null
                ? ""
                : String.valueOf(userInfo.get("email")).trim().toLowerCase();

        if (!emailVerified || email.isEmpty()) {
            throw new ApiException(
                    HttpStatus.UNAUTHORIZED,
                    "Google email is not verified"
            );
        }

        String googleName = userInfo.get("name") == null
                ? email.split("@")[0]
                : String.valueOf(userInfo.get("name")).trim();

        User user = userRepository.findByEmail(email)
                .orElseGet(() -> {
                    User newUser = new User();
                    newUser.setName(googleName);
                    newUser.setEmail(email);
                    newUser.setRole(Role.ROLE_USER);
                    newUser.setActive(true);
                    newUser.setPhoneVerified(false);
                    return userRepository.save(newUser);
                });

        if (!user.isActive()) {
            throw new ApiException(
                    HttpStatus.FORBIDDEN,
                    "Account suspended"
            );
        }

        return generateAuthResponse(user);
    }

    // Request Forgot Password OTP
    public void requestPasswordResetOtp(String phoneNumber) {

        User user = userRepository.findByPhoneNumber(phoneNumber)
                .orElse(null);

        if (user == null ||
                !user.isPhoneVerified() ||
                !user.isActive()) {
            return;
        }

        otpService.sendPasswordResetOtp(phoneNumber);
    }

    // Reset Password
    @Transactional(noRollbackFor = ApiException.class)
    public void resetPassword(
            String phoneNumber,
            String otp,
            String newPassword,
            String confirmPassword) {

        if (phoneNumber == null ||
                !phoneNumber.matches("[6-9][0-9]{9}")) {

            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "Enter a valid 10-digit phone number"
            );
        }

        if (newPassword == null || newPassword.length() < 8) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "Password must contain at least 8 characters"
            );
        }

        if (!newPassword.equals(confirmPassword)) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "Passwords do not match"
            );
        }

        User user = userRepository.findByPhoneNumber(phoneNumber)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid password reset request"
                ));

        if (!user.isPhoneVerified() || !user.isActive()) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "Password reset is not available for this account"
            );
        }

        otpService.verifyPasswordResetOtp(phoneNumber, otp);

        user.setPasswordHash(
                passwordEncoder.encode(newPassword)
        );

        userRepository.save(user);
    }

    // Generate authentication response with one access token
    private AuthResponse generateAuthResponse(User user) {

        String accessToken =
                jwtService.generateAccessToken(user);

        return new AuthResponse(
                accessToken,
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getPhoneNumber()
        );
    }
}