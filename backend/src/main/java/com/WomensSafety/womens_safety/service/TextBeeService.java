
package com.WomensSafety.womens_safety.service;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

@Service
public class TextBeeService {

    private final RestClient restClient;
    private final String apiKey;
    private final String deviceId;

    public TextBeeService(
            @Value("${textbee.api.url:https://api.textbee.dev/api/v1}") String apiUrl,
            @Value("${textbee.api.key:}") String apiKey,
            @Value("${textbee.device.id:}") String deviceId) {

        String cleanUrl = (apiUrl == null || apiUrl.isBlank())
                ? "https://api.textbee.dev/api/v1"
                : apiUrl.trim().replaceAll("/+$", "");

        this.restClient = RestClient.builder()
                .baseUrl(cleanUrl)
                .build();

        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.deviceId = deviceId == null ? "" : deviceId.trim();

        if (this.apiKey.isBlank() || this.deviceId.isBlank()) {
            System.out.println("TextBee service initialized without API key or device ID; SMS sending will fail until configured.");
        } else {
            System.out.println("TextBee service initialized successfully.");
        }
    }

    public void sendSms(String phoneNumber, String message) {

        if (apiKey.isBlank()) {
            throw new IllegalStateException("TextBee API key is missing");
        }

        if (deviceId.isBlank()) {
            throw new IllegalStateException("TextBee device ID is missing");
        }

        if (phoneNumber == null || phoneNumber.isBlank()) {
            throw new IllegalArgumentException(
                    "Phone number is required");
        }

        if (message == null || message.isBlank()) {
            throw new IllegalArgumentException(
                    "SMS message is required");
        }

        phoneNumber = normalizePhoneNumber(phoneNumber);

        Map<String, Object> request = new HashMap<>();

        request.put("recipients", List.of(phoneNumber));
        request.put("message", message);
        request.put("deviceId", deviceId);

        System.out.println(
                "Sending TextBee SMS to recipient: " + phoneNumber);

        try {

            ResponseEntity<String> response = restClient.post()
                    .uri("/gateway/send-sms")
                    .header("x-api-key", apiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(request)
                    .retrieve()
                    .toEntity(String.class);

            if (!response.getStatusCode().is2xxSuccessful()) {
                throw new IllegalStateException(
                        "TextBee returned HTTP status: "
                                + response.getStatusCode());
            }

            System.out.println(
                    "TextBee accepted SMS request. HTTP status: "
                            + response.getStatusCode());

            System.out.println(
                    "TextBee response: " + response.getBody());

        } catch (RestClientResponseException e) {

            System.err.println(
                    "TextBee API rejected SMS request.");

            System.err.println(
                    "HTTP status: " + e.getStatusCode());

            System.err.println(
                    "Response body: " + e.getResponseBodyAsString());

            throw new IllegalStateException(
                    "TextBee SMS failed with HTTP "
                            + e.getStatusCode()
                            + ": " + e.getResponseBodyAsString(), e);

        } catch (RestClientException e) {

            System.err.println(
                    "TextBee connection error: " + e.getMessage());

            throw new IllegalStateException(
                    "Unable to connect to TextBee API", e);
        }
    }

    private String normalizePhoneNumber(String phoneNumber) {

        String phone = phoneNumber.replaceAll("[\\s()-]", "");

        if (phone.matches("\\d{10}")) {

            phone = "+91" + phone;

        } else if (phone.matches("91\\d{10}")) {

            phone = "+" + phone;

        } else if (!phone.matches("\\+91\\d{10}")) {

            throw new IllegalArgumentException(
                    "Invalid Indian mobile number: " + phoneNumber);
        }

        return phone;
    }
}
