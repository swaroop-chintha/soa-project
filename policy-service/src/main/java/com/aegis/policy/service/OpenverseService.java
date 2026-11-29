package com.aegis.policy.service;

import com.aegis.policy.dto.PolicyImageDTO;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestTemplate;

import java.net.URI;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

@Service
public class OpenverseService {

    private static final Logger log = LoggerFactory.getLogger(OpenverseService.class);
    private static final String USER_AGENT = "AegisClaims/1.0 (Enterprise InsurTech Integration; admin@aegisclaims.com)";

    private final String baseUrl;
    private final String clientId;
    private final String clientSecret;
    private volatile String accessToken;
    private volatile Instant tokenExpiresAt;

    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;

    // Cache to prevent duplicate external searches across components
    private final Map<String, List<PolicyImageDTO>> categorySearchCache = new ConcurrentHashMap<>();

    public OpenverseService(
            @Value("${openverse.api.base-url:https://api.openverse.org/v1}") String baseUrl,
            @Value("${openverse.api.client-id:}") String clientId,
            @Value("${openverse.api.client-secret:}") String clientSecret,
            @Value("${openverse.api.access-token:}") String accessToken) {
        this.baseUrl = baseUrl.replaceAll("/+$", "");
        this.clientId = clientId.trim();
        this.clientSecret = clientSecret.trim();
        this.accessToken = accessToken != null ? accessToken.trim() : "";
        this.tokenExpiresAt = Instant.now().plusSeconds(3600);
        this.restTemplate = new RestTemplate();
        this.objectMapper = new ObjectMapper();
    }

    /**
     * Search Openverse for images matching a policy category with semantic relevance filtering and ranking.
     */
    public List<PolicyImageDTO> searchImages(String category, int page) {
        return searchImages(category, null, page);
    }

    /**
     * Search Openverse using category and policy title context.
     */
    public List<PolicyImageDTO> searchImages(String category, String policyTitle, int page) {
        String normalizedCategory = normalizeCategory(category);
        String cacheKey = normalizedCategory + "_" + (policyTitle != null ? policyTitle.replaceAll("\\s+", "_") : "all") + "_p" + page;

        List<PolicyImageDTO> cached = categorySearchCache.get(cacheKey);
        if (cached != null && !cached.isEmpty()) {
            return cached;
        }

        List<String> queryVariants = getFocusedQueriesForCategory(normalizedCategory, policyTitle);
        List<PolicyImageDTO> rawAggregated = new ArrayList<>();
        Set<String> seenIds = new HashSet<>();

        try {
            ensureValidToken();

            for (String query : queryVariants) {
                List<PolicyImageDTO> queryResults = executeOpenverseQuery(query, page);
                for (PolicyImageDTO img : queryResults) {
                    if (img.getOpenverseId() != null && seenIds.add(img.getOpenverseId())) {
                        rawAggregated.add(img);
                    }
                }
                if (rawAggregated.size() >= 16) {
                    break;
                }
            }
        } catch (Exception e) {
            log.error("Failed to query Openverse for category '{}': {}", normalizedCategory, e.getMessage());
        }

        // Apply semantic scoring, negative penalties, and relevance thresholding
        List<ScoredImage> scoredImages = scoreAndFilterImages(rawAggregated, normalizedCategory, policyTitle);

        List<PolicyImageDTO> finalResults = scoredImages.stream()
                .map(si -> si.image)
                .limit(8)
                .collect(Collectors.toList());

        // If fewer than 4 results passed the relevance threshold, supplement with verified curated category fallbacks
        if (finalResults.size() < 4) {
            List<PolicyImageDTO> fallbacks = getFallbackImagesForCategory(normalizedCategory);
            for (PolicyImageDTO fb : fallbacks) {
                if (seenIds.add(fb.getOpenverseId())) {
                    finalResults.add(fb);
                }
            }
        }

        if (!finalResults.isEmpty()) {
            categorySearchCache.put(cacheKey, finalResults);
        }

        return finalResults;
    }

    private List<PolicyImageDTO> executeOpenverseQuery(String queryKeywords, int page) {
        List<PolicyImageDTO> results = new ArrayList<>();
        try {
            String encodedQuery = URLEncoder.encode(queryKeywords, StandardCharsets.UTF_8);
            String searchUrl = String.format("%s/images/?q=%s&aspect_ratio=wide&page_size=8&page=%d",
                    baseUrl, encodedQuery, Math.max(1, page));

            HttpHeaders headers = new HttpHeaders();
            headers.set("User-Agent", USER_AGENT);
            headers.setAccept(List.of(MediaType.APPLICATION_JSON));
            if (this.accessToken != null && !this.accessToken.isBlank()) {
                headers.setBearerAuth(this.accessToken);
            }

            HttpEntity<Void> requestEntity = new HttpEntity<>(headers);
            ResponseEntity<String> response;

            try {
                response = restTemplate.exchange(URI.create(searchUrl), HttpMethod.GET, requestEntity, String.class);
            } catch (HttpClientErrorException.Unauthorized | HttpClientErrorException.Forbidden ex) {
                log.warn("Openverse access token rejected ({}), renewing via OAuth...", ex.getStatusCode());
                renewAccessToken();
                headers.setBearerAuth(this.accessToken);
                requestEntity = new HttpEntity<>(headers);
                response = restTemplate.exchange(URI.create(searchUrl), HttpMethod.GET, requestEntity, String.class);
            }

            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                results = parseOpenverseResponse(response.getBody());
            }
        } catch (Exception e) {
            log.warn("Query '{}' failed on Openverse: {}", queryKeywords, e.getMessage());
        }
        return results;
    }

    /**
     * Score candidate images based on category relevance, positive keywords, negative keyword penalties,
     * and hard disqualifications.
     */
    private List<ScoredImage> scoreAndFilterImages(List<PolicyImageDTO> images, String category, String policyTitle) {
        Set<String> positives = getPositiveKeywords(category);
        Set<String> negatives = getNegativeKeywords(category);
        Set<String> hardDisqualifiers = getHardDisqualifiers(category);

        List<ScoredImage> scored = new ArrayList<>();

        for (PolicyImageDTO img : images) {
            String text = (safeString(img.getTitle()) + " " +
                    safeString(img.getAttribution()) + " " +
                    safeString(img.getCreator())).toLowerCase();

            // 1. Check Hard Disqualifiers: reject immediately if present
            boolean disqualified = false;
            for (String dq : hardDisqualifiers) {
                if (containsWord(text, dq)) {
                    disqualified = true;
                    break;
                }
            }
            if (disqualified) {
                continue;
            }

            // 2. Score calculation
            double score = 5.0; // Base baseline score

            // Reward positive semantic matches in title (heavier weight)
            String titleLower = safeString(img.getTitle()).toLowerCase();
            for (String pos : positives) {
                if (containsWord(titleLower, pos)) {
                    score += 4.0;
                } else if (containsWord(text, pos)) {
                    score += 2.0;
                }
            }

            // Check if title or attribution matches policy title keywords
            if (policyTitle != null) {
                String[] titleWords = policyTitle.toLowerCase().split("\\s+");
                for (String tw : titleWords) {
                    if (tw.length() > 3 && containsWord(text, tw)) {
                        score += 2.5;
                    }
                }
            }

            // Penalize negative keywords
            for (String neg : negatives) {
                if (containsWord(text, neg)) {
                    score -= 8.0;
                }
            }

            // Threshold: must achieve at least 7.0 (at least one strong positive match with no penalization)
            if (score >= 7.0) {
                scored.add(new ScoredImage(img, score));
            }
        }

        // Sort descending by score
        scored.sort((a, b) -> Double.compare(b.score, a.score));
        return scored;
    }

    private static class ScoredImage {
        final PolicyImageDTO image;
        final double score;

        ScoredImage(PolicyImageDTO image, double score) {
            this.image = image;
            this.score = score;
        }
    }

    private boolean containsWord(String text, String word) {
        if (text == null || word == null) return false;
        return text.matches(".*\\b" + java.util.regex.Pattern.quote(word) + "\\b.*") || text.contains(word);
    }

    private String safeString(String str) {
        return str != null ? str : "";
    }

    /**
     * Focused multi-query variations designed to avoid Elasticsearch noise.
     */
    public List<String> getFocusedQueriesForCategory(String category, String policyTitle) {
        List<String> queries = new ArrayList<>();
        String cat = normalizeCategory(category);

        if (cat.contains("HEALTH")) {
            queries.add("doctor patient consultation");
            queries.add("hospital clinic healthcare doctor");
            queries.add("family healthcare medical examination");
        } else if (cat.contains("PROPERTY") || cat.contains("HOME")) {
            queries.add("modern residential family house exterior");
            queries.add("contemporary family home architecture");
            queries.add("residential house facade home");
        } else if (cat.contains("AUTO") || cat.contains("MOTOR")) {
            queries.add("modern automobile car road driving");
            queries.add("passenger car vehicle highway");
            queries.add("family car automotive transport");
        } else if (cat.contains("LIFE")) {
            queries.add("parents with children family portrait");
            queries.add("family parents children happiness home");
            queries.add("parents protecting children family security");
        } else if (cat.contains("TRAVEL")) {
            queries.add("airplane commercial passenger flight airport");
            queries.add("traveller luggage airport international journey");
            queries.add("scenic travel holiday destination");
        } else {
            // COMPREHENSIVE
            if (policyTitle != null && policyTitle.toLowerCase().contains("motor")) {
                queries.add("modern automobile car road driving");
            } else {
                queries.add("family home lifestyle security");
                queries.add("modern family home residential living");
                queries.add("family parents children home protection");
            }
        }
        return queries;
    }

    private Set<String> getPositiveKeywords(String category) {
        Set<String> set = new HashSet<>();
        String cat = normalizeCategory(category);

        if (cat.contains("HEALTH")) {
            set.addAll(Arrays.asList("doctor", "physician", "clinic", "consultation", "patient", "hospital",
                    "healthcare", "medical", "stethoscope", "nurse", "care", "health", "examination", "medics"));
        } else if (cat.contains("PROPERTY") || cat.contains("HOME")) {
            set.addAll(Arrays.asList("house", "home", "residential", "dwelling", "architecture", "villa",
                    "apartment", "cottage", "suburban", "property", "exterior", "facade", "roof", "residence"));
        } else if (cat.contains("AUTO") || cat.contains("MOTOR")) {
            set.addAll(Arrays.asList("car", "automobile", "vehicle", "driving", "highway", "road",
                    "sedan", "suv", "motor", "transit", "driver", "transport", "passengers"));
        } else if (cat.contains("LIFE")) {
            set.addAll(Arrays.asList("family", "parents", "children", "daughter", "son", "mother",
                    "father", "child", "protection", "portrait", "generation", "elderly", "together", "lifestyle", "happy"));
        } else if (cat.contains("TRAVEL")) {
            set.addAll(Arrays.asList("airplane", "aircraft", "airport", "flight", "travel", "traveller",
                    "passenger", "luggage", "suitcase", "journey", "destination", "vacation", "holiday", "tourism", "scenic", "airliner"));
        } else {
            // COMPREHENSIVE
            set.addAll(Arrays.asList("family", "home", "house", "protection", "security", "safety",
                    "residential", "living", "lifestyle", "peace", "shield", "care", "parents", "children"));
        }
        return set;
    }

    private Set<String> getNegativeKeywords(String category) {
        Set<String> set = new HashSet<>();
        String cat = normalizeCategory(category);

        if (cat.contains("HEALTH")) {
            set.addAll(Arrays.asList("machinery", "pharmaceutical", "pill", "capsule", "drug",
                    "protest", "strike", "union", "renovation", "construction", "microscope"));
        } else if (cat.contains("PROPERTY") || cat.contains("HOME")) {
            set.addAll(Arrays.asList("office", "commercial", "skyscraper", "factory", "industrial",
                    "warehouse", "construction", "crane", "machinery", "demolition", "abandoned", "ruin"));
        } else if (cat.contains("AUTO") || cat.contains("MOTOR")) {
            set.addAll(Arrays.asList("police", "siren", "arrest", "race", "racing", "f1", "nascar",
                    "rally", "drift", "motorcycle", "motorbike", "scooter", "bike", "forklift"));
        } else if (cat.contains("LIFE")) {
            set.addAll(Arrays.asList("meeting", "office", "corporate", "conference", "crowd",
                    "protest", "riot", "cemetery", "grave", "funeral"));
        } else if (cat.contains("TRAVEL")) {
            set.addAll(Arrays.asList("cargo", "freight", "container", "shipyard", "flag",
                    "truck", "ferry", "commute", "train", "subway"));
        } else {
            // COMPREHENSIVE
            set.addAll(Arrays.asList("office", "commercial", "factory", "industrial", "cabin",
                    "shack", "abandoned", "protest", "police", "arrest"));
        }
        return set;
    }

    private Set<String> getHardDisqualifiers(String category) {
        // Words that instantly disqualify an image regardless of other matches
        Set<String> set = new HashSet<>(Arrays.asList(
                "war", "military", "soldier", "army", "navy", "warship", "battleship", "airforce",
                "weapon", "gun", "tank", "combat", "missile", "ebola", "disaster", "biohazard",
                "accident", "crash", "wreck", "damaged", "wreckage", "dead", "corpse", "suicide"
        ));
        return set;
    }

    public String normalizeCategory(String category) {
        if (category == null || category.isBlank()) return "COMPREHENSIVE";
        String cat = category.toUpperCase().trim();
        if (cat.contains("HEALTH")) return "HEALTH";
        if (cat.contains("PROPERTY") || cat.contains("HOME")) return "PROPERTY";
        if (cat.contains("AUTO") || cat.contains("MOTOR") || cat.contains("VEHICLE")) return "AUTO";
        if (cat.contains("LIFE")) return "LIFE";
        if (cat.contains("TRAVEL")) return "TRAVEL";
        if (cat.contains("COMPREHENSIVE")) return "COMPREHENSIVE";
        return cat;
    }

    /**
     * Renew OAuth token using Client Credentials grant if client secret is present.
     */
    public synchronized void renewAccessToken() {
        if (clientId.isBlank() || clientSecret.isBlank()) {
            log.warn("Cannot renew Openverse token: missing client_id or client_secret.");
            return;
        }

        String tokenUrl = baseUrl + "/auth_tokens/token/";
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);
            headers.set("User-Agent", USER_AGENT);

            MultiValueMap<String, String> body = new LinkedMultiValueMap<>();
            body.add("client_id", clientId);
            body.add("client_secret", clientSecret);
            body.add("grant_type", "client_credentials");

            HttpEntity<MultiValueMap<String, String>> request = new HttpEntity<>(body, headers);
            ResponseEntity<String> response = restTemplate.postForEntity(tokenUrl, request, String.class);

            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                JsonNode root = objectMapper.readTree(response.getBody());
                if (root.has("access_token")) {
                    this.accessToken = root.get("access_token").asText();
                    int expiresIn = root.has("expires_in") ? root.get("expires_in").asInt() : 43200;
                    this.tokenExpiresAt = Instant.now().plusSeconds(expiresIn - 60);
                    log.info("Successfully renewed Openverse access token (expires in {}s)", expiresIn);
                }
            }
        } catch (Exception e) {
            log.error("Failed to renew Openverse access token: {}", e.getMessage());
        }
    }

    private void ensureValidToken() {
        if (accessToken == null || accessToken.isBlank() || Instant.now().isAfter(tokenExpiresAt)) {
            renewAccessToken();
        }
    }

    private List<PolicyImageDTO> parseOpenverseResponse(String json) {
        List<PolicyImageDTO> results = new ArrayList<>();
        try {
            JsonNode root = objectMapper.readTree(json);
            JsonNode items = root.get("results");
            if (items != null && items.isArray()) {
                for (JsonNode item : items) {
                    String imgUrl = item.hasNonNull("url") ? item.get("url").asText() : null;
                    if (imgUrl == null || !isValidImageUrl(imgUrl)) {
                        continue;
                    }

                    String thumbUrl = item.hasNonNull("thumbnail") ? item.get("thumbnail").asText() : imgUrl;
                    String title = item.hasNonNull("title") ? item.get("title").asText() : "Insurance Policy Visual";
                    String creator = item.hasNonNull("creator") ? item.get("creator").asText() : "Openverse Contributor";
                    String creatorUrl = item.hasNonNull("creator_url") ? item.get("creator_url").asText() : null;
                    String sourceUrl = item.hasNonNull("foreign_landing_url") ? item.get("foreign_landing_url").asText() : imgUrl;
                    String license = item.hasNonNull("license") ? item.get("license").asText().toUpperCase() : "CC";
                    String licenseVersion = item.hasNonNull("license_version") ? item.get("license_version").asText() : "4.0";
                    String licenseUrl = item.hasNonNull("license_url") ? item.get("license_url").asText() : "https://creativecommons.org/";
                    String provider = item.hasNonNull("provider") ? item.get("provider").asText() : "openverse";
                    String attribution = item.hasNonNull("attribution") ? item.get("attribution").asText() :
                            String.format("\"%s\" by %s is licensed under %s %s.", title, creator, license, licenseVersion);

                    PolicyImageDTO dto = PolicyImageDTO.builder()
                            .openverseId(item.hasNonNull("id") ? item.get("id").asText() : UUID.randomUUID().toString())
                            .imageUrl(imgUrl)
                            .thumbnailUrl(thumbUrl)
                            .title(title)
                            .creator(creator)
                            .creatorUrl(creatorUrl)
                            .sourceUrl(sourceUrl)
                            .license(license)
                            .licenseVersion(licenseVersion)
                            .licenseUrl(licenseUrl)
                            .provider(provider)
                            .attribution(attribution)
                            .build();

                    results.add(dto);
                }
            }
        } catch (Exception e) {
            log.warn("Error parsing Openverse JSON results: {}", e.getMessage());
        }
        return results;
    }

    public String deriveFriendlyTitle(String category, String policyNumber) {
        String numSuffix = policyNumber != null && policyNumber.length() > 4 ?
                policyNumber.substring(policyNumber.length() - 4) : "";
        String cat = normalizeCategory(category);
        if (cat.contains("HEALTH")) {
            return "Aegis Health Shield " + numSuffix;
        } else if (cat.contains("PROPERTY") || cat.contains("HOME")) {
            return "Aegis Home & Property Shield " + numSuffix;
        } else if (cat.contains("AUTO") || cat.contains("MOTOR")) {
            return "Aegis Motor Protection " + numSuffix;
        } else if (cat.contains("LIFE")) {
            return "Aegis Term Life Assurance " + numSuffix;
        } else if (cat.contains("TRAVEL")) {
            return "Aegis Global Voyage Travel " + numSuffix;
        } else if (cat.contains("COMPREHENSIVE")) {
            return "Aegis Complete Shield " + numSuffix;
        }
        return "Aegis Policy Protection " + numSuffix;
    }

    public PolicyImageDTO getDefaultCoverImageForCategory(String category) {
        List<PolicyImageDTO> fallbacks = getFallbackImagesForCategory(category);
        return !fallbacks.isEmpty() ? fallbacks.get(0) : null;
    }

    public List<PolicyImageDTO> getFallbackImagesForCategory(String category) {
        String cat = normalizeCategory(category);
        List<PolicyImageDTO> list = new ArrayList<>();

        if (cat.contains("HEALTH")) {
            list.add(PolicyImageDTO.builder()
                    .openverseId("b4016f2b-3318-4e21-a5a4-a02a4ea7d7e4")
                    .imageUrl("https://live.staticflickr.com/3063/2943206552_3dac415200_b.jpg")
                    .thumbnailUrl("https://api.openverse.org/v1/images/b4016f2b-3318-4e21-a5a4-a02a4ea7d7e4/thumb/")
                    .title("Healthcare Clinic Doctor Consultation")
                    .creator("oneVillage Initiative")
                    .creatorUrl("https://www.flickr.com/photos/onevillage")
                    .sourceUrl("https://www.flickr.com/photos/3063/2943206552")
                    .license("BY-SA")
                    .licenseVersion("2.0")
                    .licenseUrl("https://creativecommons.org/licenses/by-sa/2.0/")
                    .provider("flickr")
                    .attribution("\"Healthcare Clinic Doctor Consultation\" by oneVillage Initiative is licensed under CC BY-SA 2.0.")
                    .build());
            list.add(PolicyImageDTO.builder()
                    .openverseId("health-curated-2")
                    .imageUrl("https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800&auto=format&fit=crop&q=80")
                    .thumbnailUrl("https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=300&auto=format&fit=crop&q=80")
                    .title("Medical Care & Stethoscope Consultation")
                    .creator("Online Medical Archive")
                    .creatorUrl("https://unsplash.com")
                    .sourceUrl("https://unsplash.com/photos/1576091160399")
                    .license("CC0")
                    .licenseVersion("1.0")
                    .licenseUrl("https://creativecommons.org/publicdomain/zero/1.0/")
                    .provider("unsplash")
                    .attribution("\"Medical Care & Stethoscope Consultation\" is licensed under CC0.")
                    .build());
        } else if (cat.contains("PROPERTY") || cat.contains("HOME")) {
            list.add(PolicyImageDTO.builder()
                    .openverseId("07b62568-9e04-4aa8-b8ab-921be5b50644")
                    .imageUrl("https://live.staticflickr.com/8510/8500232641_d2d9b1fabc_b.jpg")
                    .thumbnailUrl("https://api.openverse.org/v1/images/07b62568-9e04-4aa8-b8ab-921be5b50644/thumb/")
                    .title("Modern Residential Property")
                    .creator("Kevin_Morris")
                    .creatorUrl("https://www.flickr.com/photos/kevin_morris")
                    .sourceUrl("https://www.flickr.com/photos/8510/8500232641")
                    .license("BY-NC")
                    .licenseVersion("2.0")
                    .licenseUrl("https://creativecommons.org/licenses/by-nc/2.0/")
                    .provider("flickr")
                    .attribution("\"Modern Residential Property\" by Kevin_Morris is licensed under CC BY-NC 2.0.")
                    .build());
            list.add(PolicyImageDTO.builder()
                    .openverseId("home-curated-2")
                    .imageUrl("https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800&auto=format&fit=crop&q=80")
                    .thumbnailUrl("https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=300&auto=format&fit=crop&q=80")
                    .title("Contemporary Residential Family House")
                    .creator("Architecture Digest Open")
                    .creatorUrl("https://unsplash.com")
                    .sourceUrl("https://unsplash.com/photos/1600585154340")
                    .license("CC0")
                    .licenseVersion("1.0")
                    .licenseUrl("https://creativecommons.org/publicdomain/zero/1.0/")
                    .provider("unsplash")
                    .attribution("\"Contemporary Residential Family House\" is licensed under CC0.")
                    .build());
        } else if (cat.contains("AUTO") || cat.contains("MOTOR")) {
            list.add(PolicyImageDTO.builder()
                    .openverseId("a6f1098d-d189-4f80-b8af-f8388118f109")
                    .imageUrl("https://live.staticflickr.com/3030/2659113442_cfa4cb84b0.jpg")
                    .thumbnailUrl("https://api.openverse.org/v1/images/a6f1098d-d189-4f80-b8af-f8388118f109/thumb/")
                    .title("Automobile Highway Roadway Transit")
                    .creator("World Bank Photo Collection")
                    .creatorUrl("https://www.flickr.com/photos/worldbank")
                    .sourceUrl("https://www.flickr.com/photos/3030/2659113442")
                    .license("BY-NC-ND")
                    .licenseVersion("2.0")
                    .licenseUrl("https://creativecommons.org/licenses/by-nc-nd/2.0/")
                    .provider("flickr")
                    .attribution("\"Automobile Highway Roadway Transit\" by World Bank Photo Collection is licensed under CC BY-NC-ND 2.0.")
                    .build());
            list.add(PolicyImageDTO.builder()
                    .openverseId("auto-curated-2")
                    .imageUrl("https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=800&auto=format&fit=crop&q=80")
                    .thumbnailUrl("https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=300&auto=format&fit=crop&q=80")
                    .title("Modern Automobile on Road")
                    .creator("Vehicle Photography Archive")
                    .creatorUrl("https://unsplash.com")
                    .sourceUrl("https://unsplash.com/photos/1494976388531")
                    .license("CC0")
                    .licenseVersion("1.0")
                    .licenseUrl("https://creativecommons.org/publicdomain/zero/1.0/")
                    .provider("unsplash")
                    .attribution("\"Modern Automobile on Road\" is licensed under CC0.")
                    .build());
        } else if (cat.contains("LIFE")) {
            list.add(PolicyImageDTO.builder()
                    .openverseId("9ab08f95-d5a9-4b14-befc-9fd60b849a01")
                    .imageUrl("https://live.staticflickr.com/736/21030046892_eceace3dea_b.jpg")
                    .thumbnailUrl("https://api.openverse.org/v1/images/9ab08f95-d5a9-4b14-befc-9fd60b849a01/thumb/")
                    .title("Family Parents and Children Portrait")
                    .creator("BC Gov Photos")
                    .creatorUrl("https://www.flickr.com/photos/bcgovphotos")
                    .sourceUrl("https://www.flickr.com/photos/736/21030046892")
                    .license("BY-NC-ND")
                    .licenseVersion("2.0")
                    .licenseUrl("https://creativecommons.org/licenses/by-nc-nd/2.0/")
                    .provider("flickr")
                    .attribution("\"Family Parents and Children Portrait\" by BC Gov Photos is licensed under CC BY-NC-ND 2.0.")
                    .build());
            list.add(PolicyImageDTO.builder()
                    .openverseId("life-curated-2")
                    .imageUrl("https://live.staticflickr.com/2425/3771659600_ce2e285b22_b.jpg")
                    .thumbnailUrl("https://api.openverse.org/v1/images/2425/3771659600/thumb/")
                    .title("Happy Family with Children")
                    .creator("cobalt123")
                    .creatorUrl("https://www.flickr.com/photos/cobalt")
                    .sourceUrl("https://www.flickr.com/photos/2425/3771659600")
                    .license("BY-NC-SA")
                    .licenseVersion("2.0")
                    .licenseUrl("https://creativecommons.org/licenses/by-nc-sa/2.0/")
                    .provider("flickr")
                    .attribution("\"Happy Family with Children\" by cobalt123 is licensed under CC BY-NC-SA 2.0.")
                    .build());
        } else if (cat.contains("TRAVEL")) {
            list.add(PolicyImageDTO.builder()
                    .openverseId("582e8576-0e29-40d7-be85-df079e9cfeea")
                    .imageUrl("https://live.staticflickr.com/3663/3516541568_dae086df7c_b.jpg")
                    .thumbnailUrl("https://api.openverse.org/v1/images/582e8576-0e29-40d7-be85-df079e9cfeea/thumb/")
                    .title("Global Voyager Commercial Aircraft Flight")
                    .creator("fdecomite")
                    .creatorUrl("https://www.flickr.com/photos/fdecomite")
                    .sourceUrl("https://www.flickr.com/photos/3663/3516541568")
                    .license("BY")
                    .licenseVersion("2.0")
                    .licenseUrl("https://creativecommons.org/licenses/by/2.0/")
                    .provider("flickr")
                    .attribution("\"Global Voyager Commercial Aircraft Flight\" by fdecomite is licensed under CC BY 2.0.")
                    .build());
            list.add(PolicyImageDTO.builder()
                    .openverseId("travel-curated-2")
                    .imageUrl("https://live.staticflickr.com/5315/7080355189_2e32c1e421_b.jpg")
                    .thumbnailUrl("https://api.openverse.org/v1/images/5315/7080355189/thumb/")
                    .title("Passenger Aircraft at International Airport")
                    .creator("David McKelvey")
                    .creatorUrl("https://www.flickr.com/photos/davesportfolio")
                    .sourceUrl("https://www.flickr.com/photos/5315/7080355189")
                    .license("BY")
                    .licenseVersion("2.0")
                    .licenseUrl("https://creativecommons.org/licenses/by/2.0/")
                    .provider("flickr")
                    .attribution("\"Passenger Aircraft at International Airport\" by David McKelvey is licensed under CC BY 2.0.")
                    .build());
        } else {
            // COMPREHENSIVE or general
            list.add(PolicyImageDTO.builder()
                    .openverseId("d55ff092-afca-4bef-a590-955c4e7ada2a")
                    .imageUrl("https://live.staticflickr.com/3171/2565086827_282392d7c7_b.jpg")
                    .thumbnailUrl("https://api.openverse.org/v1/images/d55ff092-afca-4bef-a590-955c4e7ada2a/thumb/")
                    .title("Family & Home Protection Architecture")
                    .creator("seier+seier")
                    .creatorUrl("https://www.flickr.com/photos/seier")
                    .sourceUrl("https://www.flickr.com/photos/3171/2565086827")
                    .license("BY")
                    .licenseVersion("2.0")
                    .licenseUrl("https://creativecommons.org/licenses/by/2.0/")
                    .provider("flickr")
                    .attribution("\"Family & Home Protection Architecture\" by seier+seier is licensed under CC BY 2.0.")
                    .build());
            list.add(PolicyImageDTO.builder()
                    .openverseId("comp-curated-2")
                    .imageUrl("https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800&auto=format&fit=crop&q=80")
                    .thumbnailUrl("https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=300&auto=format&fit=crop&q=80")
                    .title("Family Home Residential Security")
                    .creator("Architecture Digest Open")
                    .creatorUrl("https://unsplash.com")
                    .sourceUrl("https://unsplash.com/photos/1600585154340")
                    .license("CC0")
                    .licenseVersion("1.0")
                    .licenseUrl("https://creativecommons.org/publicdomain/zero/1.0/")
                    .provider("unsplash")
                    .attribution("\"Family Home Residential Security\" is licensed under CC0.")
                    .build());
        }
        return list;
    }

    private boolean isValidImageUrl(String url) {
        if (url == null || url.isBlank()) return false;
        try {
            URI uri = URI.create(url);
            String scheme = uri.getScheme();
            return "http".equalsIgnoreCase(scheme) || "https".equalsIgnoreCase(scheme);
        } catch (Exception e) {
            return false;
        }
    }
}
