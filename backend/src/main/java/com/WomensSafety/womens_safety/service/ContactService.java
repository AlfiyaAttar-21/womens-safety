
package com.WomensSafety.womens_safety.service;

import com.WomensSafety.womens_safety.dto.ContactRequest;
import com.WomensSafety.womens_safety.dto.ContactResponse;
import com.WomensSafety.womens_safety.entity.Contact;
import com.WomensSafety.womens_safety.entity.Contact.ConsentStatus;
import com.WomensSafety.womens_safety.entity.User;
import com.WomensSafety.womens_safety.exception.ApiException;
import com.WomensSafety.womens_safety.repository.ContactRepository;
import com.WomensSafety.womens_safety.repository.UserRepository;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.List;

@Service
public class ContactService {

    private static final int MAX_CONTACTS = 5;
    private static final int CONSENT_VALID_DAYS = 7;

    // Deployed React frontend URL
    private static final String DEFAULT_FRONTEND_URL =
            "https://womens-safety-1-zlzi.onrender.com";

    private final ContactRepository contactRepository;
    private final UserRepository userRepository;
    private final TextBeeService textBeeService;
    private final EmailService emailService;
    private final String frontendUrl;

    private final SecureRandom random = new SecureRandom();

    public ContactService(
            ContactRepository contactRepository,
            UserRepository userRepository,
            TextBeeService textBeeService,
            EmailService emailService,
            @Value("${app.frontend-url:https://womens-safety-1-zlzi.onrender.com}")
            String frontendUrl) {

        this.contactRepository = contactRepository;
        this.userRepository = userRepository;
        this.textBeeService = textBeeService;
        this.emailService = emailService;

        String configuredUrl = frontendUrl == null
                ? DEFAULT_FRONTEND_URL
                : frontendUrl.trim();

        configuredUrl = configuredUrl.replaceAll("/+$", "");

        // Accept any valid HTTP or HTTPS frontend URL.
        // Do not restrict this to the backend URL.
        if (configuredUrl.isEmpty()
                || (!configuredUrl.startsWith("http://")
                && !configuredUrl.startsWith("https://"))) {

            throw new IllegalArgumentException(
                    "APP_FRONTEND_URL must start with http:// or https://");
        }

        this.frontendUrl = configuredUrl;
    }

    // Add trusted contact
    @Transactional
    public ContactResponse addContact(Long userId, ContactRequest req) {

        User user = findUser(userId);

        if (req.getPhone().equals(user.getPhoneNumber())) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "You cannot add your own number");
        }

        long current = contactRepository.countByUserIdAndConsentStatusNot(
                userId, ConsentStatus.OPTED_OUT);

        if (current >= MAX_CONTACTS) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "You can add up to " + MAX_CONTACTS + " trusted contacts");
        }

        if (contactRepository.existsByUserIdAndPhone(userId, req.getPhone())) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "This number is already in your contacts (delete it first to add it again)");
        }

        Contact contact = new Contact();

        contact.setUser(user);
        contact.setName(req.getName().trim());
        contact.setPhone(req.getPhone());
        contact.setEmail(req.getEmail());
        contact.setRelationship(req.getRelationship());

        contact.setConsentStatus(ConsentStatus.PENDING);
        contact.setStatus(ConsentStatus.PENDING.name());

        newConsentRequest(contact);

        contactRepository.save(contact);

        sendConsentSms(user, contact);

        return ContactResponse.from(contact);
    }

    // Get all trusted contacts
    @Transactional(readOnly = true)
    public List<ContactResponse> listContacts(Long userId) {

        return contactRepository.findByUserId(userId)
                .stream()
                .map(ContactResponse::from)
                .toList();
    }

    // Update trusted contact
    @Transactional
    public ContactResponse updateContact(
            Long userId,
            Long contactId,
            ContactRequest req) {

        User user = findUser(userId);

        Contact contact = contactRepository.findByIdAndUserId(
                        contactId, userId)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        "Contact not found"));

        if (req.getPhone().equals(user.getPhoneNumber())) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "You cannot add your own number");
        }

        boolean phoneChanged = !contact.getPhone().equals(req.getPhone());

        if (phoneChanged
                && contactRepository.existsByUserIdAndPhone(
                        userId, req.getPhone())) {

            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "This number is already in your contacts");
        }

        contact.setName(req.getName().trim());
        contact.setPhone(req.getPhone());
        contact.setEmail(req.getEmail());
        contact.setRelationship(req.getRelationship());

        if (phoneChanged) {
            contact.setConsentStatus(ConsentStatus.PENDING);
            contact.setStatus(ConsentStatus.PENDING.name());

            newConsentRequest(contact);
        }

        contactRepository.save(contact);

        if (phoneChanged) {
            sendConsentSms(user, contact);
        }

        return ContactResponse.from(contact);
    }

    // Remove trusted contact
    @Transactional
    public void removeContact(Long userId, Long contactId) {

        Contact contact = contactRepository.findByIdAndUserId(
                        contactId, userId)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        "Contact not found"));

        contactRepository.delete(contact);
    }

    // Resend consent request
    @Transactional
    public void resendConsent(Long userId, Long contactId) {

        User user = findUser(userId);

        Contact contact = contactRepository.findByIdAndUserId(
                        contactId, userId)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        "Contact not found"));

        if (contact.getConsentStatus() != ConsentStatus.PENDING) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "This contact has already answered");
        }

        newConsentRequest(contact);

        contactRepository.save(contact);

        String deliveryError = sendConsentNotifications(user, contact);
        if (deliveryError != null) {
            throw new ApiException(HttpStatus.BAD_GATEWAY, deliveryError);
        }
    }

    // Get consent request details for the public consent page
    @Transactional(readOnly = true)
    public java.util.Map<String, String> getConsentDetails(String token) {

        Contact contact = findByToken(token);

        if (contact.getConsentStatus() == ConsentStatus.PENDING
                && contact.getConsentRequestedAt() != null
                && contact.getConsentRequestedAt()
                .plusDays(CONSENT_VALID_DAYS)
                .isBefore(LocalDateTime.now())) {

            throw new ApiException(
                    HttpStatus.GONE,
                    "This link has expired. Ask to receive a new one");
        }

        return java.util.Map.of(
                "requesterName", contact.getUser().getName(),
                "contactName", contact.getName(),
                "consentStatus", contact.getConsentStatus().name()
        );
    }

    // Accept consent request
    @Transactional
    public void accept(String token) {

        Contact contact = findByToken(token);

        if (contact.getConsentStatus() == ConsentStatus.OPTED_OUT) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "You opted out. Ask to be added again");
        }

        if (contact.getConsentStatus() == ConsentStatus.PENDING
                && contact.getConsentRequestedAt()
                .plusDays(CONSENT_VALID_DAYS)
                .isBefore(LocalDateTime.now())) {

            throw new ApiException(
                    HttpStatus.GONE,
                    "This link has expired. Ask to receive a new one");
        }

        contact.setConsentStatus(ConsentStatus.ACCEPTED);
        contact.setStatus(ConsentStatus.ACCEPTED.name());

        contactRepository.save(contact);
    }

    // Opt out of trusted contact request
    @Transactional
    public void optOut(String token) {

        Contact contact = findByToken(token);

        contact.setConsentStatus(ConsentStatus.OPTED_OUT);
        contact.setStatus(ConsentStatus.OPTED_OUT.name());

        contactRepository.save(contact);
    }

    // Get accepted trusted contacts
    @Transactional(readOnly = true)
    public List<Contact> getConfirmedContacts(Long userId) {

        return contactRepository.findByUserIdAndConsentStatus(
                userId,
                ConsentStatus.ACCEPTED);
    }

    // Find user by ID
    private User findUser(Long userId) {

        return userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        "User not found"));
    }

    // Find contact using consent token
    private Contact findByToken(String token) {

        return contactRepository.findByConsentToken(token)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        "Invalid link"));
    }

    // Generate secure consent token
    private void newConsentRequest(Contact contact) {

        byte[] bytes = new byte[16];

        random.nextBytes(bytes);

        String token = Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(bytes);

        contact.setConsentToken(token);
        contact.setConsentRequestedAt(LocalDateTime.now());
    }

    // Send consent SMS and email; returns an error summary if every channel failed
    private void sendConsentSms(User user, Contact contact) {
        sendConsentNotifications(user, contact);
    }

    private String sendConsentNotifications(User user, Contact contact) {

        String link = frontendUrl + "/consent/" + contact.getConsentToken();

        String message = user.getName()
                + " added you as a trusted contact on Women's Safety Companion. "
                + "You will get alerts only if you accept. "
                + "Accept or decline here:\n"
                + link;

        boolean emailSent = false;
        String emailError = null;

        // Send consent email if an email address is available
        if (contact.getEmail() != null && !contact.getEmail().isBlank()) {

            try {

                emailService.send(
                        contact.getEmail().trim(),
                        "Trusted contact request from " + user.getName(),
                        "Hello " + contact.getName() + ",\n\n"
                                + message
                                + "\n\nIf you do not know this person, "
                                + "you can ignore this message."
                );

                emailSent = true;
                System.out.println(
                        "Consent email sent to " + contact.getEmail());

            } catch (Exception e) {

                emailError = e.getMessage();
                System.err.println(
                        "Consent email failed: " + emailError);
            }
        }

        boolean smsSent = false;
        String smsError = null;

        // Send consent SMS using TextBee
        try {

            textBeeService.sendSms(contact.getPhone(), message);

            smsSent = true;
            System.out.println(
                    "Consent SMS request sent to " + contact.getPhone());

        } catch (Exception e) {

            smsError = e.getMessage();
            System.err.println(
                    "Consent SMS failed: " + smsError);
        }

        if (!smsSent && !emailSent) {
            return "Unable to deliver consent message"
                    + (smsError != null ? " (SMS: " + smsError + ")" : "")
                    + (emailError != null ? " (Email: " + emailError + ")" : "");
        }

        return null;
    }
}
