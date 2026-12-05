package com.WomensSafety.womens_safety.dto;

public class AuthResponse {

    private String token;
    private Long userId;
    private String name;
    private String email;
    private String phoneNumber;

    public AuthResponse(
            String token,
            Long userId,
            String name,
            String email) {
        this(token, userId, name, email, null);
    }

    public AuthResponse(
            String token,
            Long userId,
            String name,
            String email,
            String phoneNumber) {
        this.token = token;
        this.userId = userId;
        this.name = name;
        this.email = email;
        this.phoneNumber = phoneNumber;
    }

    public String getToken() {
        return token;
    }

    public Long getUserId() {
        return userId;
    }

    public String getName() {
        return name;
    }

    public String getEmail() {
        return email;
    }

    public String getPhoneNumber() {
        return phoneNumber;
    }
}