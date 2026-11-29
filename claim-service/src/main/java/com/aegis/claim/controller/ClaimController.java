package com.aegis.claim.controller;

import com.aegis.claim.dto.ClaimDecisionRequestDTO;
import com.aegis.claim.dto.ClaimDecisionResponseDTO;
import com.aegis.claim.dto.ClaimRequestDTO;
import com.aegis.claim.dto.ClaimResponseDTO;
import com.aegis.claim.dto.ClaimStatusHistoryResponseDTO;
import com.aegis.claim.dto.ClaimStatusUpdateDTO;
import com.aegis.claim.service.ClaimService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/claims")
@Tag(name = "Claim Management", description = "Endpoints for creating, managing, and tracking insurance claims")
public class ClaimController {

    private final ClaimService claimService;

    public ClaimController(ClaimService claimService) {
        this.claimService = claimService;
    }

    @PostMapping
    @Operation(summary = "Submit an insurance claim", description = "Submits a new insurance claim with optional idempotency key. Executes policy validation and automated approval adjudication.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "201", description = "Claim successfully created and adjudicated"),
            @ApiResponse(responseCode = "400", description = "Invalid claim request parameters"),
            @ApiResponse(responseCode = "503", description = "Downstream policy or approval service unavailable")
    })
    public ResponseEntity<ClaimResponseDTO> submitClaim(
            @Valid @RequestBody ClaimRequestDTO requestDTO,
            @Parameter(description = "Optional unique idempotency key to prevent duplicate claim creation")
            @RequestHeader(value = "Idempotency-Key", required = false) String idempotencyKey,
            @Parameter(hidden = true)
            @RequestHeader(value = "X-User-Name", required = false) String userName) {
        ClaimResponseDTO response = claimService.createClaim(requestDTO, idempotencyKey, userName);
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    @GetMapping
    @Operation(summary = "List all claims", description = "Returns all claims currently recorded in the system")
    @ApiResponse(responseCode = "200", description = "List of claims retrieved successfully")
    public ResponseEntity<List<ClaimResponseDTO>> getAllClaims() {
        List<ClaimResponseDTO> claims = claimService.getAllClaims();
        return ResponseEntity.ok(claims);
    }

    @GetMapping("/my")
    @Operation(summary = "Get claims for the authenticated customer", description = "Retrieves only claims belonging to the current user")
    @ApiResponse(responseCode = "200", description = "Customer claims retrieved successfully")
    public ResponseEntity<List<ClaimResponseDTO>> getMyClaims(
            @RequestHeader(value = "X-User-Name", required = false) String userName) {
        if (userName == null || userName.isBlank()) {
            return ResponseEntity.ok(List.of());
        }
        List<ClaimResponseDTO> claims = claimService.getClaimsByCustomerName(userName);
        return ResponseEntity.ok(claims);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get claim by ID", description = "Retrieves claim details by unique claim identifier")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Claim found"),
            @ApiResponse(responseCode = "403", description = "Access denied: unauthorized customer"),
            @ApiResponse(responseCode = "404", description = "Claim not found")
    })
    public ResponseEntity<ClaimResponseDTO> getClaimById(
            @PathVariable Long id,
            @RequestHeader(value = "X-User-Name", required = false) String userName,
            @RequestHeader(value = "X-User-Roles", required = false) String userRoles) {
        ClaimResponseDTO claim = claimService.getClaimById(id);
        if (userRoles != null && !userRoles.contains("ROLE_ADMIN") && userName != null && !userName.isBlank()) {
            if (!claim.getCustomerName().equalsIgnoreCase(userName.trim())) {
                throw new org.springframework.web.server.ResponseStatusException(
                        HttpStatus.FORBIDDEN, "Access Denied: You do not have permission to view this claim");
            }
        }
        return ResponseEntity.ok(claim);
    }

    @PutMapping("/{id}/status")
    @Operation(summary = "Update claim status", description = "Updates a claim's status enforcing lifecycle validation rules")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Claim status successfully updated"),
            @ApiResponse(responseCode = "400", description = "Illegal status transition attempted"),
            @ApiResponse(responseCode = "404", description = "Claim not found")
    })
    public ResponseEntity<ClaimResponseDTO> updateClaimStatus(
            @PathVariable Long id,
            @Valid @RequestBody ClaimStatusUpdateDTO statusUpdateDTO,
            @Parameter(hidden = true)
            @RequestHeader(value = "X-User-Name", required = false) String userName) {
        ClaimResponseDTO response = claimService.updateClaimStatus(id, statusUpdateDTO, userName);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{id}/history")
    @Operation(summary = "Get claim status history", description = "Returns the complete chronological status transition audit log for a claim")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Claim history retrieved successfully"),
            @ApiResponse(responseCode = "404", description = "Claim not found")
    })
    public ResponseEntity<List<ClaimStatusHistoryResponseDTO>> getClaimHistory(@PathVariable Long id) {
        List<ClaimStatusHistoryResponseDTO> history = claimService.getClaimHistory(id);
        return ResponseEntity.ok(history);
    }

    @PutMapping("/{id}/decision")
    @Operation(summary = "Submit or update claim decision explanation", description = "Underwriter submits decision with customer explanation and internal remarks")
    public ResponseEntity<ClaimDecisionResponseDTO> recordClaimDecision(
            @PathVariable Long id,
            @Valid @RequestBody ClaimDecisionRequestDTO decisionRequest,
            @Parameter(hidden = true)
            @RequestHeader(value = "X-User-Name", required = false) String userName,
            @Parameter(hidden = true)
            @RequestHeader(value = "X-User-Roles", required = false) String userRoles) {
        if (userRoles != null && !userRoles.contains("ROLE_ADMIN")) {
            throw new org.springframework.web.server.ResponseStatusException(
                    HttpStatus.FORBIDDEN, "Access Denied: Only administrators can record claim decisions");
        }
        ClaimDecisionResponseDTO response = claimService.recordDecision(id, decisionRequest, userName);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{id}/decision")
    @Operation(summary = "Get latest claim decision explanation", description = "Retrieves decision explanation with customer-facing text, masking internal remarks for customers")
    public ResponseEntity<ClaimDecisionResponseDTO> getClaimDecision(
            @PathVariable Long id,
            @RequestHeader(value = "X-User-Name", required = false) String userName,
            @RequestHeader(value = "X-User-Roles", required = false) String userRoles) {
        ClaimDecisionResponseDTO response = claimService.getLatestDecision(id, userName, userRoles);
        if (response == null) {
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{id}/decision-history")
    @Operation(summary = "Get claim decision audit history", description = "Retrieves complete chronological decision history for a claim")
    public ResponseEntity<List<ClaimDecisionResponseDTO>> getClaimDecisionHistory(
            @PathVariable Long id,
            @RequestHeader(value = "X-User-Name", required = false) String userName,
            @RequestHeader(value = "X-User-Roles", required = false) String userRoles) {
        List<ClaimDecisionResponseDTO> history = claimService.getDecisionHistory(id, userName, userRoles);
        return ResponseEntity.ok(history);
    }
}
