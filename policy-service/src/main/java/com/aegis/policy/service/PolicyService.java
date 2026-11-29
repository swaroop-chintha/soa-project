package com.aegis.policy.service;

import com.aegis.policy.dto.PolicyImageDTO;
import com.aegis.policy.dto.PolicyRequestDTO;
import com.aegis.policy.dto.PolicyResponseDTO;
import com.aegis.policy.dto.PolicyValidationResponseDTO;
import com.aegis.policy.dto.SelectPolicyImageRequestDTO;

import java.util.List;
import java.util.Map;

public interface PolicyService {

    PolicyResponseDTO createPolicy(PolicyRequestDTO requestDTO);

    List<PolicyResponseDTO> getAllPolicies();

    List<PolicyResponseDTO> getPoliciesByCustomerName(String customerName);

    PolicyResponseDTO getPolicyById(Long id);

    PolicyResponseDTO updatePolicy(Long id, PolicyRequestDTO requestDTO);

    void deletePolicy(Long id);

    PolicyValidationResponseDTO validatePolicy(Long id);

    PolicyImageDTO getPolicyImage(Long policyId);

    PolicyImageDTO selectPolicyImage(Long policyId, SelectPolicyImageRequestDTO requestDTO, String username);

    List<PolicyImageDTO> searchOpenverseImages(String category, int page);

    List<PolicyImageDTO> searchOpenverseImages(String category, String policyTitle, int page);

    Map<String, PolicyImageDTO> getCatalogueImages();
}
