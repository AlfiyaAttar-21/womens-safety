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

    private static final Logger log = LoggerFactory.getLogger(AIChatService.class);

    private static final String DEFAULT_GEMINI_MODEL = "gemini-2.5-flash";
    private static final String DEFAULT_GROQ_MODEL = "llama-3.3-70b-versatile";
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
            @Value("${gemini.model:" + DEFAULT_GEMINI_MODEL + "}") String geminiModel,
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
                client = Client.builder().apiKey(resolvedGeminiKey).build();
            } catch (Exception e) {
                log.warn("Failed to initialize Gemini client: {}", e.getMessage());
            }
        }
        this.geminiClient = client;
        this.geminiModel = (geminiModel == null || geminiModel.isBlank())
                ? DEFAULT_GEMINI_MODEL
                : geminiModel.trim();

        this.groqApiKey = firstRealKey(
                System.getenv("GROQ_API_KEY"),
                groqApiKeyProperty
        );
        this.groqRestClient = RestClient.builder()
                .baseUrl("https://api.groq.com/openai/v1")
                .build();

        if (this.geminiClient == null && this.groqApiKey == null) {
            log.warn("No Gemini or Groq API key configured. Chatbot requests will return service unavailable until configured.");
        }
    }

    public String getChatResponse(String message, List<ChatHistory> history) {
        if (geminiClient != null) {
            try {
                return callGemini(message, history);
            } catch (Exception e) {
                if (groqApiKey == null) {
                    throw e;
                }
                log.warn("Gemini call failed ({}), falling back to Groq.", e.getMessage());
            }
        }

        if (groqApiKey != null) {
            return callGroq(message, history);
        }

        throw new IllegalStateException("No AI API key configured (set GOOGLE_API_KEY, GEMINI_API_KEY, or GROQ_API_KEY).");
    }

    private String callGemini(String message, List<ChatHistory> history) {
        StringBuilder prompt = new StringBuilder();
        prompt.append(SYSTEM_PROMPT).append("\nPrevious conversation:\n");

        if (history != null) {
            int start = Math.max(0, history.size() - 12);
            for (int i = start; i < history.size(); i++) {
                ChatHistory item = history.get(i);
                String role = "bot".equalsIgnoreCase(item.sender())
                        ? "SafeHer Assistant"
                        : "User";
                prompt.append("\n").append(role).append(": ").append(item.text());
            }
        }

        prompt.append("\n\nUser: ").append(message);
        prompt.append("\nSafeHer Assistant:");

        GenerateContentResponse response =
                geminiClient.models.generateContent(geminiModel, prompt.toString(), null);

        String answer = response.text();
        if (answer == null || answer.isBlank()) {
            return "Sorry, I could not generate a response. Please try again.";
        }
        return answer.trim();
    }

    private String callGroq(String message, List<ChatHistory> history) {
        List<Map<String, String>> messages = new ArrayList<>();
        messages.add(Map.of("role", "system", "content", SYSTEM_PROMPT));

        if (history != null) {
            int start = Math.max(0, history.size() - 12);
            for (int i = start; i < history.size(); i++) {
                ChatHistory item = history.get(i);
                if (item.text() == null || item.text().isBlank()) {
                    continue;
                }
                String role = "bot".equalsIgnoreCase(item.sender()) ? "assistant" : "user";
                messages.add(Map.of("role", role, "content", item.text()));
            }
        }

        messages.add(Map.of("role", "user", "content", message));

        Map<String, Object> requestBody = Map.of(
                "model", DEFAULT_GROQ_MODEL,
                "messages", messages
        );

        Map<?, ?> response = groqRestClient.post()
                .uri("/chat/completions")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + groqApiKey)
                .contentType(MediaType.APPLICATION_JSON)
                .body(requestBody)
                .retrieve()
                .body(Map.class);

        if (response == null) {
            throw new IllegalStateException("Empty response from Groq");
        }

        Object choicesObj = response.get("choices");
        if (!(choicesObj instanceof List<?> choices) || choices.isEmpty()) {
            throw new IllegalStateException("No answer received from Groq");
        }

        Object firstChoiceObj = choices.get(0);
        if (!(firstChoiceObj instanceof Map<?, ?> firstChoice)) {
            throw new IllegalStateException("Invalid choice format from Groq");
        }

        Object msgObj = firstChoice.get("message");
        if (!(msgObj instanceof Map<?, ?> msg) || msg.get("content") == null) {
            throw new IllegalStateException("Invalid message format from Groq");
        }

        String answer = msg.get("content").toString().trim();
        return answer.isEmpty()
                ? "Sorry, I could not generate a response. Please try again."
                : answer;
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