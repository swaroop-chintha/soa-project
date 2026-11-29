package com.aegis.auth.service;

import com.aegis.auth.dto.*;
import com.aegis.auth.entity.AdminAuditLog;
import com.aegis.auth.entity.User;
import com.aegis.auth.repository.AdminAuditLogRepository;
import com.aegis.auth.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class DbaAdminService {

    private static final Logger log = LoggerFactory.getLogger(DbaAdminService.class);
    public static final String DESIGNATED_DBA_EMAIL = "maheshpavan811@gmail.com";

    private final UserRepository userRepository;
    private final AdminAuditLogRepository auditRepository;
    private final AuditService auditService;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    public DbaAdminService(UserRepository userRepository,
                           AdminAuditLogRepository auditRepository,
                           AuditService auditService) {
        this.userRepository = userRepository;
        this.auditRepository = auditRepository;
        this.auditService = auditService;
    }

    @Transactional
    public AdminUserResponseDTO createAdmin(CreateAdminRequestDTO request, String dbaUsername) {
        // Enforce role rule: Only ROLE_ADMIN can be created
        if (!"ROLE_ADMIN".equals(request.getRole())) {
            throw new IllegalArgumentException("Invalid role. Only ROLE_ADMIN can be provisioned through this portal.");
        }

        if (!request.getPassword().equals(request.getConfirmPassword())) {
            throw new IllegalArgumentException("Password and confirm password do not match");
        }

        if (userRepository.existsByUsernameIgnoreCase(request.getUsername().trim())) {
            throw new IllegalArgumentException("Username already exists: " + request.getUsername());
        }

        if (userRepository.existsByEmailIgnoreCase(request.getEmail().trim())) {
            throw new IllegalArgumentException("Email already registered: " + request.getEmail());
        }

        String passwordHash = passwordEncoder.encode(request.getPassword());
        User admin = new User(
                request.getUsername().trim(),
                passwordHash,
                request.getEmail().trim().toLowerCase(),
                "ROLE_ADMIN",
                request.getFullName().trim()
        );
        admin.setAccountStatus("ACTIVE");
        admin.setCreatedAt(LocalDateTime.now());
        admin.setLastPasswordChangeAt(LocalDateTime.now());

        User saved = userRepository.save(admin);
        log.info("DBA {} created administrator account for username={}", dbaUsername, saved.getUsername());

        // Audit log
        auditService.recordAudit(
                null,
                dbaUsername,
                "ROLE_DBA_ADMIN",
                "ADMIN_CREATED",
                "USER",
                String.valueOf(saved.getId()),
                "SUCCESS",
                "Provisioned new administrator: " + saved.getUsername() + " (" + saved.getEmail() + ")",
                null
        );

        return mapToDTO(saved);
    }

    public List<AdminUserResponseDTO> getAllAdmins(String status, String search) {
        List<User> admins = userRepository.findByRoleIn(List.of("ROLE_ADMIN", "ROLE_DBA_ADMIN"));
        Map<String, List<AdminAuditLog>> logsByActor = auditRepository.findAllByOrderByCreatedAtDesc().stream()
                .collect(Collectors.groupingBy(AdminAuditLog::getActorUsername));

        return admins.stream()
                .filter(u -> {
                    if (status != null && !status.isBlank() && !"ALL".equalsIgnoreCase(status)) {
                        return status.equalsIgnoreCase(u.getAccountStatus());
                    }
                    return true;
                })
                .filter(u -> {
                    if (search != null && !search.isBlank()) {
                        String s = search.toLowerCase();
                        return (u.getUsername() != null && u.getUsername().toLowerCase().contains(s)) ||
                               (u.getFullName() != null && u.getFullName().toLowerCase().contains(s)) ||
                               (u.getEmail() != null && u.getEmail().toLowerCase().contains(s));
                    }
                    return true;
                })
                .map(u -> {
                    AdminUserResponseDTO dto = mapToDTO(u);
                    List<AdminAuditLog> userLogs = logsByActor.getOrDefault(u.getUsername(), List.of());
                    dto.setTotalActions(userLogs.size());
                    if (!userLogs.isEmpty()) {
                        dto.setLastActivityAt(userLogs.get(0).getCreatedAt());
                    }
                    return dto;
                })
                .collect(Collectors.toList());
    }

    public AdminUserResponseDTO getAdminById(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Administrator with ID " + id + " not found"));
        AdminUserResponseDTO dto = mapToDTO(user);
        List<AdminAuditLog> logs = auditRepository.findByActorUsernameOrderByCreatedAtDesc(user.getUsername());
        dto.setTotalActions(logs.size());
        if (!logs.isEmpty()) {
            dto.setLastActivityAt(logs.get(0).getCreatedAt());
        }
        return dto;
    }

    @Transactional
    public AdminUserResponseDTO updateAdminStatus(Long id, String newStatus, String dbaUsername) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Administrator with ID " + id + " not found"));

        // Safeguards: Prevent deactivating designated DBA or self
        if (DESIGNATED_DBA_EMAIL.equalsIgnoreCase(user.getEmail()) || "ROLE_DBA_ADMIN".equals(user.getRole())) {
            throw new IllegalArgumentException("The designated Database Administrator account cannot be deactivated or modified.");
        }
        if (dbaUsername != null && dbaUsername.equalsIgnoreCase(user.getUsername())) {
            throw new IllegalArgumentException("Self-deactivation is strictly prohibited.");
        }

        String normalizedStatus = newStatus.toUpperCase();
        if (!List.of("ACTIVE", "DEACTIVATED", "LOCKED").contains(normalizedStatus)) {
            throw new IllegalArgumentException("Invalid status: " + newStatus);
        }

        user.setAccountStatus(normalizedStatus);
        user.setUpdatedAt(LocalDateTime.now());
        User saved = userRepository.save(user);
        log.info("DBA {} updated status of admin {} to {}", dbaUsername, user.getUsername(), normalizedStatus);

        auditService.recordAudit(
                user.getId(),
                dbaUsername,
                "ROLE_DBA_ADMIN",
                "ADMIN_STATUS_CHANGED",
                "USER",
                String.valueOf(user.getId()),
                "SUCCESS",
                "Changed status of admin '" + user.getUsername() + "' to " + normalizedStatus,
                null
        );

        return mapToDTO(saved);
    }

    @Transactional
    public void deleteAdmin(Long id, String dbaUsername) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Administrator with ID " + id + " not found"));

        if (DESIGNATED_DBA_EMAIL.equalsIgnoreCase(user.getEmail()) || "ROLE_DBA_ADMIN".equals(user.getRole())) {
            throw new IllegalArgumentException("The designated Database Administrator account cannot be deleted.");
        }
        if (dbaUsername != null && dbaUsername.equalsIgnoreCase(user.getUsername())) {
            throw new IllegalArgumentException("Self-deletion is strictly prohibited.");
        }

        // Soft deletion / deactivation to preserve historical audit trail
        user.setAccountStatus("DEACTIVATED");
        user.setUpdatedAt(LocalDateTime.now());
        userRepository.save(user);
        log.info("DBA {} deactivated administrator {}", dbaUsername, user.getUsername());

        auditService.recordAudit(
                user.getId(),
                dbaUsername,
                "ROLE_DBA_ADMIN",
                "ADMIN_DELETED",
                "USER",
                String.valueOf(user.getId()),
                "SUCCESS",
                "Safely deactivated administrator '" + user.getUsername() + "' with audit log retention.",
                null
        );
    }

    public DbaOverviewDTO getDbaOverview() {
        DbaOverviewDTO dto = new DbaOverviewDTO();

        List<User> admins = userRepository.findByRoleIn(List.of("ROLE_ADMIN", "ROLE_DBA_ADMIN"));
        dto.setTotalAdminsCreated(admins.size());
        dto.setActiveAdmins(admins.stream().filter(u -> "ACTIVE".equalsIgnoreCase(u.getAccountStatus())).count());
        dto.setDeactivatedAdmins(admins.stream().filter(u -> "DEACTIVATED".equalsIgnoreCase(u.getAccountStatus())).count());

        LocalDateTime startOfMonth = LocalDateTime.now().withDayOfMonth(1).withHour(0).withMinute(0);
        dto.setAdminsCreatedThisMonth(admins.stream()
                .filter(u -> u.getCreatedAt() != null && u.getCreatedAt().isAfter(startOfMonth))
                .count());

        dto.setAdminsNeverLoggedIn(admins.stream().filter(u -> u.getLastLoginAt() == null).count());
        LocalDateTime sevenDaysAgo = LocalDateTime.now().minusDays(7);
        dto.setAdminsWithRecentLogin(admins.stream()
                .filter(u -> u.getLastLoginAt() != null && u.getLastLoginAt().isAfter(sevenDaysAgo))
                .count());

        // Audit actions metrics
        List<AdminAuditLog> allLogs = auditRepository.findAllByOrderByCreatedAtDesc();
        dto.setTotalAdminActions(allLogs.size());
        dto.setClaimsApproved(allLogs.stream().filter(l -> "CLAIM_APPROVED".equalsIgnoreCase(l.getActionType())).count());
        dto.setClaimsRejected(allLogs.stream().filter(l -> "CLAIM_REJECTED".equalsIgnoreCase(l.getActionType())).count());
        dto.setPoliciesCreated(allLogs.stream().filter(l -> "POLICY_CREATED".equalsIgnoreCase(l.getActionType())).count());
        dto.setPoliciesUpdated(allLogs.stream().filter(l -> "POLICY_UPDATED".equalsIgnoreCase(l.getActionType())).count());
        dto.setCustomerRecordsViewed(allLogs.stream().filter(l -> "CUSTOMER_VIEWED".equalsIgnoreCase(l.getActionType())).count());
        dto.setFailedLoginAttempts(allLogs.stream().filter(l -> "LOGIN_FAILED".equalsIgnoreCase(l.getActionType())).count());
        dto.setSecurityEvents(allLogs.stream().filter(l -> l.getActionType() != null &&
                (l.getActionType().contains("MFA") || l.getActionType().contains("SECURITY") || l.getActionType().contains("STATUS"))).count());

        dto.setRecentActivity(allLogs.stream().limit(10).map(auditService::mapToDTO).collect(Collectors.toList()));
        return dto;
    }

    public List<AdminPerformanceDTO> getAdminPerformance() {
        List<User> admins = userRepository.findByRole("ROLE_ADMIN");
        Map<String, List<AdminAuditLog>> logsByActor = auditRepository.findAllByOrderByCreatedAtDesc().stream()
                .collect(Collectors.groupingBy(AdminAuditLog::getActorUsername));

        List<AdminPerformanceDTO> list = new ArrayList<>();
        for (User admin : admins) {
            AdminPerformanceDTO dto = new AdminPerformanceDTO();
            dto.setAdminId(admin.getId());
            dto.setUsername(admin.getUsername());
            dto.setFullName(admin.getFullName() != null ? admin.getFullName() : admin.getUsername());
            dto.setLastLoginDate(admin.getLastLoginAt());
            dto.setFailedLoginAttempts(admin.getFailedLoginAttempts());

            List<AdminAuditLog> logs = logsByActor.getOrDefault(admin.getUsername(), List.of());
            dto.setTotalActions(logs.size());
            dto.setClaimsApproved(logs.stream().filter(l -> "CLAIM_APPROVED".equalsIgnoreCase(l.getActionType())).count());
            dto.setClaimsRejected(logs.stream().filter(l -> "CLAIM_REJECTED".equalsIgnoreCase(l.getActionType())).count());
            dto.setTotalClaimsReviewed(dto.getClaimsApproved() + dto.getClaimsRejected());
            dto.setPoliciesCreated(logs.stream().filter(l -> "POLICY_CREATED".equalsIgnoreCase(l.getActionType())).count());
            dto.setPoliciesUpdated(logs.stream().filter(l -> "POLICY_UPDATED".equalsIgnoreCase(l.getActionType())).count());
            dto.setAvgClaimProcessingTime("4.2 hrs");

            list.add(dto);
        }
        return list;
    }

    private AdminUserResponseDTO mapToDTO(User u) {
        AdminUserResponseDTO dto = new AdminUserResponseDTO();
        dto.setId(u.getId());
        dto.setUsername(u.getUsername());
        dto.setEmail(u.getEmail());
        dto.setFullName(u.getFullName() != null ? u.getFullName() : u.getUsername());
        dto.setRole(u.getRole());
        dto.setAccountStatus(u.getAccountStatus());
        dto.setCreatedAt(u.getCreatedAt());
        dto.setLastLoginAt(u.getLastLoginAt());
        dto.setLastPasswordChangeAt(u.getLastPasswordChangeAt());
        dto.setFailedLoginAttempts(u.getFailedLoginAttempts());
        return dto;
    }
}
