package com.WomensSafety.womens_safety.controller;

import com.WomensSafety.womens_safety.entity.SafeJourney;
import com.WomensSafety.womens_safety.service.SafeJourneyService;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/journeys")
@CrossOrigin(origins = "*")
public class JourneyController {

    private final SafeJourneyService safeJourneyService;

    public JourneyController(
            SafeJourneyService safeJourneyService) {

        this.safeJourneyService = safeJourneyService;
    }

    public static class StartJourneyRequest {

        private String destination;
        private java.time.LocalDateTime expectedArrivalTime;

        public String getDestination() {
            return destination;
        }

        public void setDestination(String destination) {
            this.destination = destination;
        }

        public java.time.LocalDateTime getExpectedArrivalTime() {
            return expectedArrivalTime;
        }

        public void setExpectedArrivalTime(
                java.time.LocalDateTime expectedArrivalTime) {

            this.expectedArrivalTime = expectedArrivalTime;
        }
    }

    // Convert SafeJourney entity into response
    private Map<String, Object> journeyResponse(
            SafeJourney journey) {

        Map<String, Object> response = new LinkedHashMap<>();

        response.put("id", journey.getId());
        response.put("destination", journey.getDestination());
        response.put("startTime", journey.getStartTime());

        response.put(
                "expectedArrivalTime",
                journey.getExpectedArrivalTime()
        );

        response.put(
                "lastCheckInTime",
                journey.getLastCheckInTime()
        );

        response.put("status", journey.getStatus());

        response.put(
                "completedAt",
                journey.getCompletedAt()
        );

        response.put(
                "sosTriggeredAt",
                journey.getSosTriggeredAt()
        );

        return response;
    }

    // Start a safe journey
    @PostMapping("/start/{userId}")
    public ResponseEntity<?> startJourney(
            @PathVariable Long userId,
            @RequestBody StartJourneyRequest request) {

        try {

            SafeJourney journey =
                    safeJourneyService.startJourney(
                            userId,
                            request.getDestination(),
                            request.getExpectedArrivalTime()
                    );

            return ResponseEntity.ok(
                    journeyResponse(journey)
            );

        } catch (IllegalArgumentException e) {

            return ResponseEntity.badRequest()
                    .body(e.getMessage());

        } catch (RuntimeException e) {

            return ResponseEntity.badRequest()
                    .body(e.getMessage());
        }
    }

    // Get active journey after refresh
    @GetMapping("/active/{userId}")
    public ResponseEntity<?> getActiveJourney(
            @PathVariable Long userId) {

        Optional<SafeJourney> journey =
                safeJourneyService.getActiveJourney(userId);

        if (journey.isPresent()) {

            return ResponseEntity.ok(
                    journeyResponse(journey.get())
            );
        }

        return ResponseEntity.noContent().build();
    }

    // Check in during journey
    @PutMapping("/{journeyId}/check-in/{userId}")
    public ResponseEntity<?> checkIn(
            @PathVariable Long journeyId,
            @PathVariable Long userId) {

        try {

            SafeJourney journey =
                    safeJourneyService.checkIn(
                            journeyId,
                            userId
                    );

            return ResponseEntity.ok(
                    journeyResponse(journey)
            );

        } catch (RuntimeException e) {

            return ResponseEntity.badRequest()
                    .body(e.getMessage());
        }
    }

    // Complete journey
    @PutMapping("/{journeyId}/complete/{userId}")
    public ResponseEntity<?> completeJourney(
            @PathVariable Long journeyId,
            @PathVariable Long userId) {

        try {

            SafeJourney journey =
                    safeJourneyService.completeJourney(
                            journeyId,
                            userId
                    );

            return ResponseEntity.ok(
                    journeyResponse(journey)
            );

        } catch (RuntimeException e) {

            return ResponseEntity.badRequest()
                    .body(e.getMessage());
        }
    }

    // Cancel journey
    @PutMapping("/{journeyId}/cancel/{userId}")
    public ResponseEntity<?> cancelJourney(
            @PathVariable Long journeyId,
            @PathVariable Long userId) {

        try {

            SafeJourney journey =
                    safeJourneyService.cancelJourney(
                            journeyId,
                            userId
                    );

            return ResponseEntity.ok(
                    journeyResponse(journey)
            );

        } catch (RuntimeException e) {

            return ResponseEntity.badRequest()
                    .body(e.getMessage());
        }
    }
}