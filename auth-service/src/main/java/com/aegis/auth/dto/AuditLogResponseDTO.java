package com.aegis.auth.dto;

import java.time.LocalDateTime;

public class AuditLogResponseDTO {
    private Long id;
    private Long actorAdminId;
    private String actorUsername;
    private String actorRole;
    private String actionType;
    private String targetType;
    private String targetId;
    private String outcome;
    private String metadata;
    private String ipAddress;
    private LocalDateTime createdAt;

    public AuditLogResponseDTO() {
    }

    public AuditLogResponseDTO(Long id, Long actorAdminId, String actorUsername, String actorRole,
                               String actionType, String targetType, String targetId,
                               String outcome, String metadata, String ipAddress, LocalDateTime createdAt) {
        this.id = id;
        this.actorAdminId = actorAdminId;
        this.actorUsername = actorUsername;
        this.actorRole = actorRole;
        this.actionType = actionType;
        this.targetType = targetType;
        this.targetId = targetId;
        this.outcome = outcome;
        this.metadata = metadata;
        this.ipAddress = ipAddress;
        this.createdAt = createdAt;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getActorAdminId() {
        return actorAdminId;
    }

    public void setActorAdminId(Long actorAdminId) {
        this.actorAdminId = actorAdminId;
    }

    public String getActorUsername() {
        return actorUsername;
    }

    public void setActorUsername(String actorUsername) {
        this.actorUsername = actorUsername;
    }

    public String getActorRole() {
        return actorRole;
    }

    public void setActorRole(String actorRole) {
        this.actorRole = actorRole;
    }

    public String getActionType() {
        return actionType;
    }

    public void setActionType(String actionType) {
        this.actionType = actionType;
    }

    public String getTargetType() {
        return targetType;
    }

    public void setTargetType(String targetType) {
        this.targetType = targetType;
    }

    public String getTargetId() {
        return targetId;
    }

    public void setTargetId(String targetId) {
        this.targetId = targetId;
    }

    public String getOutcome() {
        return outcome;
    }

    public void setOutcome(String outcome) {
        this.outcome = outcome;
    }

    public String getMetadata() {
        return metadata;
    }

    public void setMetadata(String metadata) {
        this.metadata = metadata;
    }

    public String getIpAddress() {
        return ipAddress;
    }

    public void setIpAddress(String ipAddress) {
        this.ipAddress = ipAddress;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}
