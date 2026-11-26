
package com.WomensSafety.womens_safety.service;

import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

@Service
public class TextBeeService {

    private final RestClient restClient;
    private final String apiKey;
    private final String deviceId;

    public TextBeeService(
            @Value("${textbee.api.url}") String apiUrl,
            @Value("${textbee.api.key}") String apiKey,
            @Value("${textbee.device.id}") String deviceId) {

        this.restClient = RestClient.builder()
                .baseUrl(apiUrl)
                .build();

        this.apiKey = apiKey;
        this.deviceId = deviceId;
    }

    public void sendSms(String phoneNumber, String message) {

        if (phoneNumber == null || phoneNumber.isBlank()) {
            throw new IllegalArgumentException("Phone number is required");
        }

        if (message == null || message.isBlank()) {
            throw new IllegalArgumentException("SMS message is required");
        }

        // Normalize Indian phone number
        phoneNumber = phoneNumber.replaceAll("[\\s()-]", "");

        if (phoneNumber.matches("\\d{10}")) {
            phoneNumber = "+91" + phoneNumber;
        } else if (phoneNumber.matches("91\\d{10}")) {
            phoneNumber = "+" + phoneNumber;
        } else if (!phoneNumber.matches("\\+91\\d{10}")) {
            throw new IllegalArgumentException(
                    "Invalid Indian mobile number");
        }

        Map<String, Object> request = Map.of(
                "recipients", List.of(phoneNumber),
                "message", message,
                "deviceId", deviceId
        );

        ResponseEntity<String> response = restClient.post()
                .uri("/gateway/send-sms")
                .header("x-api-key", apiKey)
                .contentType(MediaType.APPLICATION_JSON)
                .body(request)
                .retrieve()
                .toEntity(String.class);

        if (!response.getStatusCode().is2xxSuccessful()) {
            throw new RuntimeException("SMS sending failed");
        }

        System.out.println("TextBee SMS request successful: "
                + response.getBody());
    }
}
