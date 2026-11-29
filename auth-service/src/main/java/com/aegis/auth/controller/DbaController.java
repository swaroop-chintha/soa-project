package com.aegis.auth.controller;

import com.aegis.auth.dto.*;
import com.aegis.auth.service.AuditService;
import com.aegis.auth.service.DbaAdminService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/dba")
public class DbaController {

    private final DbaAdminService dbaService;
    private final AuditService auditService;

    public DbaController(DbaAdminService dbaService, AuditService auditService) {
        this.dbaService = dbaService;
        this.auditService = auditService;
    }

    private void enforceDbaRole(String roles) {
        if (roles == null || !roles.contains("ROLE_DBA_ADMIN")) {
            throw new org.springframework.web.server.ResponseStatusException(
                    HttpStatus.FORBIDDEN, "Access Denied: ROLE_DBA_ADMIN permission is required to access the DBA Management Console.");
        }
    }

    @GetMapping("/analytics/overview")
    public ResponseEntity<DbaOverviewDTO> getOverview(
            @RequestHeader(value = "X-User-Roles", required = false) String roles) {
        enforceDbaRole(roles);
        return ResponseEntity.ok(dbaService.getDbaOverview());
    }

    @GetMapping("/admins")
    public ResponseEntity<List<AdminUserResponseDTO>> getAllAdmins(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String search,
            @RequestHeader(value = "X-User-Roles", required = false) String roles) {
        enforceDbaRole(roles);
        return ResponseEntity.ok(dbaService.getAllAdmins(status, search));
    }

    @GetMapping("/admins/{id}")
    public ResponseEntity<AdminUserResponseDTO> getAdminById(
            @PathVariable Long id,
            @RequestHeader(value = "X-User-Roles", required = false) String roles) {
        enforceDbaRole(roles);
        return ResponseEntity.ok(dbaService.getAdminById(id));
    }

    @PostMapping("/admins")
    public ResponseEntity<AdminUserResponseDTO> createAdmin(
            @Valid @RequestBody CreateAdminRequestDTO request,
            @RequestHeader(value = "X-User-Roles", required = false) String roles,
            @RequestHeader(value = "X-User-Name", required = false) String username) {
        enforceDbaRole(roles);
        AdminUserResponseDTO created = dbaService.createAdmin(request, username != null ? username : "dba_pavan");
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PatchMapping("/admins/{id}/status")
    public ResponseEntity<AdminUserResponseDTO> updateAdminStatus(
            @PathVariable Long id,
            @Valid @RequestBody UpdateAdminStatusRequestDTO request,
            @RequestHeader(value = "X-User-Roles", required = false) String roles,
            @RequestHeader(value = "X-User-Name", required = false) String username) {
        enforceDbaRole(roles);
        return ResponseEntity.ok(dbaService.updateAdminStatus(id, request.getStatus(), username));
    }

    @DeleteMapping("/admins/{id}")
    public ResponseEntity<Map<String, String>> deleteAdmin(
            @PathVariable Long id,
            @RequestHeader(value = "X-User-Roles", required = false) String roles,
            @RequestHeader(value = "X-User-Name", required = false) String username) {
        enforceDbaRole(roles);
        dbaService.deleteAdmin(id, username);
        return ResponseEntity.ok(Map.of("message", "Administrator account safely deactivated with audit log retention."));
    }

    @GetMapping("/admins/{id}/activity")
    public ResponseEntity<List<AuditLogResponseDTO>> getAdminActivity(
            @PathVariable Long id,
            @RequestHeader(value = "X-User-Roles", required = false) String roles) {
        enforceDbaRole(roles);
        AdminUserResponseDTO admin = dbaService.getAdminById(id);
        return ResponseEntity.ok(auditService.getAuditLogsForActor(admin.getUsername()));
    }

    @GetMapping("/analytics/admin-performance")
    public ResponseEntity<List<AdminPerformanceDTO>> getAdminPerformance(
            @RequestHeader(value = "X-User-Roles", required = false) String roles) {
        enforceDbaRole(roles);
        return ResponseEntity.ok(dbaService.getAdminPerformance());
    }

    @GetMapping("/audit-logs")
    public ResponseEntity<List<AuditLogResponseDTO>> getAuditLogs(
            @RequestParam(required = false) String actor,
            @RequestParam(required = false) String actionType,
            @RequestParam(defaultValue = "100") int limit,
            @RequestHeader(value = "X-User-Roles", required = false) String roles) {
        enforceDbaRole(roles);
        if (actor != null && !actor.isBlank()) {
            return ResponseEntity.ok(auditService.getAuditLogsForActor(actor));
        }
        if (actionType != null && !actionType.isBlank()) {
            return ResponseEntity.ok(auditService.getAuditLogsByAction(actionType));
        }
        return ResponseEntity.ok(auditService.getRecentAuditLogs(limit));
    }

    @GetMapping("/security/events")
    public ResponseEntity<List<AuditLogResponseDTO>> getSecurityEvents(
            @RequestHeader(value = "X-User-Roles", required = false) String roles) {
        enforceDbaRole(roles);
        return ResponseEntity.ok(auditService.getRecentAuditLogs(50).stream()
                .filter(l -> l.getActionType() != null &&
                        (l.getActionType().contains("MFA") ||
                         l.getActionType().contains("SECURITY") ||
                         l.getActionType().contains("FAILED") ||
                         l.getActionType().contains("STATUS") ||
                         l.getActionType().contains("DELETED")))
                .toList());
    }
}
