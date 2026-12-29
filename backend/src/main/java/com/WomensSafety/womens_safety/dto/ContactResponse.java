package com.WomensSafety.womens_safety.dto;

import com.WomensSafety.womens_safety.entity.Contact;
import com.WomensSafety.womens_safety.entity.Contact.ConsentStatus;

public record ContactResponse(Long id, String name, String phone, String email,
                              String relationship, String consentStatus,
                              String consentToken) {

    public static ContactResponse from(Contact c) {
        String token = c.getConsentStatus() == ConsentStatus.PENDING
                ? c.getConsentToken()
                : null;
        return new ContactResponse(c.getId(), c.getName(), c.getPhone(), c.getEmail(),
                c.getRelationship(), c.getConsentStatus().name(), token);
    }
}
