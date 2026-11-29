package com.aegis.policy.controller;

import com.aegis.policy.dto.PolicyImageDTO;
import com.aegis.policy.dto.PolicyRequestDTO;
import com.aegis.policy.dto.PolicyResponseDTO;
import com.aegis.policy.dto.PolicyValidationResponseDTO;
import com.aegis.policy.dto.SelectPolicyImageRequestDTO;
import com.aegis.policy.service.PolicyService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/policies")
@Tag(name = "Policy Management", description = "Endpoints for policy creation, management, image curation, and validation")
public class PolicyController {

    private final PolicyService policyService;

    public PolicyController(PolicyService policyService) {
        this.policyService = policyService;
    }

    @PostMapping
    @Operation(summary = "Create an insurance policy", description = "Creates a new insurance policy with coverage and validity window")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "201", description = "Policy created successfully"),
            @ApiResponse(responseCode = "400", description = "Invalid policy data or duplicate policy number")
    })
    public ResponseEntity<PolicyResponseDTO> createPolicy(@Valid @RequestBody PolicyRequestDTO requestDTO) {
        PolicyResponseDTO response = policyService.createPolicy(requestDTO);
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    @GetMapping
    @Operation(summary = "List all policies", description = "Retrieves all policies with attached cover images and friendly titles")
    @ApiResponse(responseCode = "200", description = "Policies retrieved successfully")
    public ResponseEntity<List<PolicyResponseDTO>> getAllPolicies() {
        List<PolicyResponseDTO> policies = policyService.getAllPolicies();
        return ResponseEntity.ok(policies);
    }

    @GetMapping("/my")
    @Operation(summary = "Get policies for the authenticated customer", description = "Retrieves only policies belonging to the current user")
    @ApiResponse(responseCode = "200", description = "Customer policies retrieved successfully")
    public ResponseEntity<List<PolicyResponseDTO>> getMyPolicies(
            @RequestHeader(value = "X-User-Name", required = false) String userName) {
        if (userName == null || userName.isBlank()) {
            return ResponseEntity.ok(List.of());
        }
        List<PolicyResponseDTO> policies = policyService.getPoliciesByCustomerName(userName);
        return ResponseEntity.ok(policies);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get policy by ID", description = "Retrieves details of a specific policy by its ID")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Policy found"),
            @ApiResponse(responseCode = "403", description = "Access denied: unauthorized customer"),
            @ApiResponse(responseCode = "404", description = "Policy not found")
    })
    public ResponseEntity<PolicyResponseDTO> getPolicyById(
            @PathVariable Long id,
            @RequestHeader(value = "X-User-Name", required = false) String userName,
            @RequestHeader(value = "X-User-Roles", required = false) String userRoles) {
        PolicyResponseDTO policy = policyService.getPolicyById(id);
        if (userRoles != null && !userRoles.contains("ROLE_ADMIN") && userName != null && !userName.isBlank()) {
            if (!policy.getCustomerName().equalsIgnoreCase(userName.trim())) {
                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN, "Access Denied: You do not have permission to view this policy");
            }
        }
        return ResponseEntity.ok(policy);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update policy", description = "Updates an existing policy's details")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Policy updated successfully"),
            @ApiResponse(responseCode = "400", description = "Invalid update parameters"),
            @ApiResponse(responseCode = "404", description = "Policy not found")
    })
    public ResponseEntity<PolicyResponseDTO> updatePolicy(
            @PathVariable Long id,
            @Valid @RequestBody PolicyRequestDTO requestDTO) {
        PolicyResponseDTO response = policyService.updatePolicy(id, requestDTO);
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete policy", description = "Deletes a policy by ID")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "204", description = "Policy deleted successfully"),
            @ApiResponse(responseCode = "404", description = "Policy not found")
    })
    public ResponseEntity<Void> deletePolicy(@PathVariable Long id) {
        policyService.deletePolicy(id);
        return ResponseEntity.noContent().build();
    }

    @RequestMapping(value = "/{id}/validate", method = {RequestMethod.GET, RequestMethod.POST})
    @Operation(summary = "Validate policy", description = "Validates if policy is active, within date window, and has positive coverage")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Policy validation evaluation result"),
            @ApiResponse(responseCode = "404", description = "Policy not found")
    })
    public ResponseEntity<PolicyValidationResponseDTO> validatePolicy(@PathVariable Long id) {
        PolicyValidationResponseDTO validationResponse = policyService.validatePolicy(id);
        return ResponseEntity.ok(validationResponse);
    }

    // ==========================================
    // OPENVERSE IMAGE INTEGRATION ENDPOINTS
    // ==========================================

    @GetMapping("/images/search")
    @Operation(summary = "Search Openverse images with semantic relevance", description = "Discovers relevant CC-licensed images for a policy category and title")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Images discovered successfully"),
            @ApiResponse(responseCode = "403", description = "Access denied: Requires administrator privilege")
    })
    public ResponseEntity<List<PolicyImageDTO>> searchImages(
            @RequestParam(defaultValue = "COMPREHENSIVE") String category,
            @RequestParam(required = false) String title,
            @RequestParam(defaultValue = "1") int page,
            @RequestHeader(value = "X-User-Roles", required = false) String userRoles) {
        if (userRoles != null && !userRoles.contains("ROLE_ADMIN") && !userRoles.contains("ROLE_DBA_ADMIN")) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only administrators can search policy images");
        }
        List<PolicyImageDTO> images = policyService.searchOpenverseImages(category, title, page);
        return ResponseEntity.ok(images);
    }

    @GetMapping("/images/catalogue")
    @Operation(summary = "Get curated catalogue cover images", description = "Retrieves active curated cover images for customer insurance product catalogue")
    @ApiResponse(responseCode = "200", description = "Catalogue cover images retrieved successfully")
    public ResponseEntity<Map<String, PolicyImageDTO>> getCatalogueImages() {
        // Read-only endpoint accessible to customers and administrators
        Map<String, PolicyImageDTO> catalogueImages = policyService.getCatalogueImages();
        return ResponseEntity.ok(catalogueImages);
    }

    @GetMapping("/{id}/image")
    @Operation(summary = "Get policy cover image", description = "Retrieves the persisted or default cover image and licensing metadata")
    public ResponseEntity<PolicyImageDTO> getPolicyImage(@PathVariable Long id) {
        PolicyImageDTO image = policyService.getPolicyImage(id);
        return ResponseEntity.ok(image);
    }

    @PutMapping("/{id}/image")
    @Operation(summary = "Select and persist policy cover image", description = "Sets an administrator-chosen Openverse cover image")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Policy image updated and persisted successfully"),
            @ApiResponse(responseCode = "403", description = "Access denied: Requires administrator privilege"),
            @ApiResponse(responseCode = "404", description = "Policy not found")
    })
    public ResponseEntity<PolicyImageDTO> selectPolicyImage(
            @PathVariable Long id,
            @Valid @RequestBody SelectPolicyImageRequestDTO requestDTO,
            @RequestHeader(value = "X-User-Roles", required = false) String userRoles,
            @RequestHeader(value = "X-User-Name", required = false) String userName) {
        if (userRoles != null && !userRoles.contains("ROLE_ADMIN") && !userRoles.contains("ROLE_DBA_ADMIN")) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only administrators can modify policy images");
        }
        PolicyImageDTO saved = policyService.selectPolicyImage(id, requestDTO, userName);
        return ResponseEntity.ok(saved);
    }
}
