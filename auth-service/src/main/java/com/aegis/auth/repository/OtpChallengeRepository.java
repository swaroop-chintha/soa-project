package com.aegis.auth.repository;

import com.aegis.auth.entity.OtpChallenge;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface OtpChallengeRepository extends JpaRepository<OtpChallenge, Long> {
    Optional<OtpChallenge> findByChallengeId(String challengeId);
    List<OtpChallenge> findByEmailAndUsedFalseOrderByCreatedAtDesc(String email);
}
