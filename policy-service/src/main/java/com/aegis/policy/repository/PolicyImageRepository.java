package com.aegis.policy.repository;

import com.aegis.policy.entity.PolicyImage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface PolicyImageRepository extends JpaRepository<PolicyImage, Long> {

    Optional<PolicyImage> findByPolicyId(Long policyId);

    void deleteByPolicyId(Long policyId);
}
