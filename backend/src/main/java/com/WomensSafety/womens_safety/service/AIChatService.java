
package com.WomensSafety.womens_safety.service;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import com.google.genai.Client;
import com.google.genai.types.GenerateContentResponse;

@Service
public class AIChatService {

    private static final Logger log =
            LoggerFactory.getLogger(AIChatService.class);

    private static final String DEFAULT_GEMINI_MODEL =
            "gemini-3.5-flash-lite";

    private static final String DEFAULT_GROQ_MODEL =
            "openai/gpt-oss-120b";

    private static final String SYSTEM_PROMPT = """
            You are SafeHer AI Assistant, a supportive women's safety
            assistant for users in India.

            Follow these rules:
            1. Give clear, simple and supportive answers.
            2. Answer questions about personal safety, travel safety,
               stalking, harassment, abuse and emergency situations.
            3. Explain general legal information about FIR, Zero FIR,
               police complaints and women's legal rights in India.
            4. Do not pretend to be a lawyer, police officer or emergency service.
            5. Do not invent laws, phone numbers, addresses or support centres.
            6. If someone is in immediate danger, advise them to move
               to a safer public place if possible and call 112 in India.
            7. Never ask for passwords, OTPs or sensitive personal information.
            8. Use simple English unless the user writes in another language.
            9. Be respectful, non-judgmental and concise.
            10. Clearly state that your guidance is general information,
                not a substitute for professional legal or emergency help.
            """;

    private final Client geminiClient;
    private final String geminiModel;
    private final String groqApiKey;
    private final RestClient groqRestClient;

    public AIChatService(
            @Value("${google.api.key:}") String googleApiKey,
            @Value("${gemini.api.key:}") String geminiApiKey,
            @Value("${gemini.model:gemini-3.5-flash-lite}") String geminiModel,
            @Value("${groq.api.key:}") String groqApiKeyProperty) {

        String resolvedGeminiKey = firstRealKey(
                googleApiKey,
                geminiApiKey,
                System.getenv("GOOGLE_API_KEY"),
                System.getenv("GEMINI_API_KEY")
        );

        Client client = null;

        if (resolvedGeminiKey != null) {
            try {
                client = Client.builder()
                        .apiKey(resolvedGeminiKey)
                        .build();

                log.info("Gemini client initialized successfully.");

            } catch (Exception e) {
                log.error("Gemini client initialization failed: {}",
                        e.getMessage());
            }
        } else {
            log.warn("Gemini API key is not configured.");
        }

        this.geminiClient = client;

        this.geminiModel =
                (geminiModel == null || geminiModel.isBlank())
                ? DEFAULT_GEMINI_MODEL
                : geminiModel.trim();

        this.groqApiKey = firstRealKey(
                System.getenv("GROQ_API_KEY"),
                groqApiKeyProperty
        );

        this.groqRestClient = RestClient.builder()
                .baseUrl("https://api.groq.com/openai/v1")
                .build();

        if (this.groqApiKey == null) {
            log.warn("Groq API key is not configured.");
        } else {
            log.info("Groq backup AI is configured.");
        }
    }

    public String getChatResponse(
            String message,
            List<ChatHistory> history) {

        if (message == null || message.isBlank()) {
            return "Please enter your question.";
        }

        // First try Gemini
        if (geminiClient != null) {
            try {
                log.info("Trying Gemini model: {}", geminiModel);

                String answer = callGemini(message, history);

                log.info("Gemini response received.");

                return answer;

            } catch (Exception e) {
                log.error("Gemini request failed: {}", e.getMessage());
            }
        }

        // If Gemini fails, try Groq backup
        if (groqApiKey != null) {
            try {
                log.info("Trying Groq backup AI.");

                String answer = callGroq(message, history);

                log.info("Groq response received.");

                return answer;

            } catch (Exception e) {
                log.error("Groq request failed: {}", e.getMessage());

                throw new IllegalStateException(
                        "Both Gemini and Groq AI services failed."
                );
            }
        }

        throw new IllegalStateException(
                "No working AI provider is configured. "
                + "Please configure Gemini or Groq API key."
        );
    }

    private String callGemini(
            String message,
            List<ChatHistory> history) {

        StringBuilder prompt = new StringBuilder();

        prompt.append(SYSTEM_PROMPT);
        prompt.append("\nPrevious conversation:\n");

        if (history != null) {
            int start = Math.max(0, history.size() - 12);

            for (int i = start; i < history.size(); i++) {
                ChatHistory item = history.get(i);

                if (item == null || item.text() == null
                        || item.text().isBlank()) {
                    continue;
                }

                String role = "bot".equalsIgnoreCase(item.sender())
                        ? "SafeHer Assistant"
                        : "User";

                prompt.append("\n")
                        .append(role)
                        .append(": ")
                        .append(item.text());
            }
        }

        prompt.append("\n\nUser: ").append(message);
        prompt.append("\nSafeHer Assistant:");

        GenerateContentResponse response =
                geminiClient.models.generateContent(
                        geminiModel,
                        prompt.toString(),
                        null
                );

        String answer = response.text();

        if (answer == null || answer.isBlank()) {
            throw new IllegalStateException(
                    "Empty response received from Gemini."
            );
        }

        return answer.trim();
    }

    private String callGroq(
            String message,
            List<ChatHistory> history) {

        List<Map<String, String>> messages = new ArrayList<>();

        messages.add(Map.of(
                "role", "system",
                "content", SYSTEM_PROMPT
        ));

        if (history != null) {
            int start = Math.max(0, history.size() - 12);

            for (int i = start; i < history.size(); i++) {
                ChatHistory item = history.get(i);

                if (item == null || item.text() == null
                        || item.text().isBlank()) {
                    continue;
                }

                String role = "bot".equalsIgnoreCase(item.sender())
                        ? "assistant"
                        : "user";

                messages.add(Map.of(
                        "role", role,
                        "content", item.text()
                ));
            }
        }

        messages.add(Map.of(
                "role", "user",
                "content", message
        ));

        Map<String, Object> requestBody = Map.of(
                "model", DEFAULT_GROQ_MODEL,
                "messages", messages
        );

        Map<?, ?> response = groqRestClient.post()
                .uri("/chat/completions")
                .header(
                        HttpHeaders.AUTHORIZATION,
                        "Bearer " + groqApiKey
                )
                .contentType(MediaType.APPLICATION_JSON)
                .body(requestBody)
                .retrieve()
                .body(Map.class);

        if (response == null) {
            throw new IllegalStateException(
                    "Empty response received from Groq."
            );
        }

        Object choicesObject = response.get("choices");

        if (!(choicesObject instanceof List<?> choices)
                || choices.isEmpty()) {
            throw new IllegalStateException(
                    "No answer received from Groq."
            );
        }

        Object firstChoiceObject = choices.get(0);

        if (!(firstChoiceObject instanceof Map<?, ?> firstChoice)) {
            throw new IllegalStateException(
                    "Invalid Groq response format."
            );
        }

        Object messageObject = firstChoice.get("message");

        if (!(messageObject instanceof Map<?, ?> responseMessage)
                || responseMessage.get("content") == null) {
            throw new IllegalStateException(
                    "Invalid Groq message format."
            );
        }

        String answer = responseMessage.get("content")
                .toString()
                .trim();

        if (answer.isEmpty()) {
            throw new IllegalStateException(
                    "Groq returned an empty answer."
            );
        }

        return answer;
    }

    private static String firstRealKey(String... candidates) {

        for (String candidate : candidates) {

            if (candidate == null) {
                continue;
            }

            String trimmed = candidate.trim();

            if (!trimmed.isEmpty()
                    && !trimmed.startsWith("YOUR_")
                    && !trimmed.startsWith("your_")
                    && !trimmed.equalsIgnoreCase("CHANGE_ME")) {

                return trimmed;
            }
        }

        return null;
    }

    public record ChatHistory(String text, String sender) {
    }
}
