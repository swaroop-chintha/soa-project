package com.aegis.claim.client;

import com.aegis.claim.dto.PolicySummaryDTO;
import com.aegis.claim.dto.PolicyValidationResponseDTO;
import java.util.List;

public interface PolicyServiceClient {

    PolicyValidationResponseDTO validatePolicy(Long policyId);

    List<PolicySummaryDTO> getAllPolicies();
}
