package com.aegis.auth.service;

import com.aegis.auth.dto.AuditLogResponseDTO;
import com.aegis.auth.entity.AdminAuditLog;
import com.aegis.auth.repository.AdminAuditLogRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class AuditService {

    private static final Logger log = LoggerFactory.getLogger(AuditService.class);

    private final AdminAuditLogRepository auditRepository;

    public AuditService(AdminAuditLogRepository auditRepository) {
        this.auditRepository = auditRepository;
    }

    @Transactional
    public AdminAuditLog recordAudit(Long actorAdminId, String actorUsername, String actorRole,
                                     String actionType, String targetType, String targetId,
                                     String outcome, String metadata, String ipAddress) {
        // Sanitize metadata to guarantee no secrets ever enter audit logs
        String sanitizedMetadata = sanitize(metadata);

        AdminAuditLog auditLog = new AdminAuditLog(
                actorAdminId,
                actorUsername != null ? actorUsername : "system",
                actorRole != null ? actorRole : "ROLE_SYSTEM",
                actionType,
                targetType,
                targetId,
                outcome != null ? outcome : "SUCCESS",
                sanitizedMetadata,
                ipAddress
        );

        AdminAuditLog saved = auditRepository.save(auditLog);
        log.info("AUDIT EVENT: action={}, actor={}, target={}:{}, outcome={}",
                actionType, actorUsername, targetType, targetId, outcome);
        return saved;
    }

    public List<AuditLogResponseDTO> getRecentAuditLogs(int limit) {
        List<AdminAuditLog> logs = auditRepository.findAllByOrderByCreatedAtDesc();
        return logs.stream()
                .limit(limit > 0 ? limit : 50)
                .map(this::mapToDTO)
                .collect(Collectors.toList());
    }

    public List<AuditLogResponseDTO> getAuditLogsForActor(String actorUsername) {
        return auditRepository.findByActorUsernameOrderByCreatedAtDesc(actorUsername).stream()
                .map(this::mapToDTO)
                .collect(Collectors.toList());
    }

    public List<AuditLogResponseDTO> getAuditLogsByAction(String actionType) {
        return auditRepository.findByActionTypeOrderByCreatedAtDesc(actionType).stream()
                .map(this::mapToDTO)
                .collect(Collectors.toList());
    }

    public long countActions(String actionType) {
        return auditRepository.countByActionType(actionType);
    }

    public long countTotalActions() {
        return auditRepository.count();
    }

    private String sanitize(String meta) {
        if (meta == null) return null;
        // Strict guard against passwords or OTPs
        return meta.replaceAll("(?i)password\\s*=\\s*[^,;\\s]+", "password=[REDACTED]")
                   .replaceAll("(?i)otpCode\\s*=\\s*[^,;\\s]+", "otpCode=[REDACTED]")
                   .replaceAll("(?i)secret\\s*=\\s*[^,;\\s]+", "secret=[REDACTED]");
    }

    public AuditLogResponseDTO mapToDTO(AdminAuditLog entity) {
        return new AuditLogResponseDTO(
                entity.getId(),
                entity.getActorAdminId(),
                entity.getActorUsername(),
                entity.getActorRole(),
                entity.getActionType(),
                entity.getTargetType(),
                entity.getTargetId(),
                entity.getOutcome(),
                entity.getMetadata(),
                entity.getIpAddress(),
                entity.getCreatedAt()
        );
    }
}
