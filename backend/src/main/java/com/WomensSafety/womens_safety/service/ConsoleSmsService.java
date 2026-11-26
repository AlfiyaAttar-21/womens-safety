
package com.WomensSafety.womens_safety.service;

import org.springframework.stereotype.Service;

@Service
public class ConsoleSmsService implements SmsService {

    private final TextBeeService textBeeService;

    public ConsoleSmsService(TextBeeService textBeeService) {
        this.textBeeService = textBeeService;
    }

    @Override
    public void send(String phoneNumber, String message) {

        // Send SMS immediately through TextBee
        textBeeService.sendSms(phoneNumber, message);
    }
}
