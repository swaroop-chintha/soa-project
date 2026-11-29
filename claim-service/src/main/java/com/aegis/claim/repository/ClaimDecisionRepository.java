package com.aegis.claim.repository;

import com.aegis.claim.entity.ClaimDecision;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ClaimDecisionRepository extends JpaRepository<ClaimDecision, Long> {

    Optional<ClaimDecision> findTopByClaimIdOrderByDecisionTimestampDescIdDesc(Long claimId);

    List<ClaimDecision> findByClaimIdOrderByDecisionTimestampDescIdDesc(Long claimId);

    boolean existsByClaimId(Long claimId);
}
