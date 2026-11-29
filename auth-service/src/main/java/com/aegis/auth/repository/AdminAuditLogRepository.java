package com.aegis.auth.repository;

import com.aegis.auth.entity.AdminAuditLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AdminAuditLogRepository extends JpaRepository<AdminAuditLog, Long> {
    List<AdminAuditLog> findAllByOrderByCreatedAtDesc();
    List<AdminAuditLog> findByActorUsernameOrderByCreatedAtDesc(String actorUsername);
    List<AdminAuditLog> findByActionTypeOrderByCreatedAtDesc(String actionType);
    long countByActionType(String actionType);
}
