package com.aegis.policy.service.impl;

import com.aegis.policy.dto.PolicyImageDTO;
import com.aegis.policy.dto.PolicyRequestDTO;
import com.aegis.policy.dto.PolicyResponseDTO;
import com.aegis.policy.dto.PolicyValidationResponseDTO;
import com.aegis.policy.dto.SelectPolicyImageRequestDTO;
import com.aegis.policy.entity.Policy;
import com.aegis.policy.entity.PolicyImage;
import com.aegis.policy.entity.PolicyStatus;
import com.aegis.policy.exception.InvalidPolicyException;
import com.aegis.policy.exception.ResourceNotFoundException;
import com.aegis.policy.repository.PolicyImageRepository;
import com.aegis.policy.repository.PolicyRepository;
import com.aegis.policy.service.OpenverseService;
import com.aegis.policy.service.PolicyService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@SuppressWarnings("null")
public class PolicyServiceImpl implements PolicyService {

    private static final Logger log = LoggerFactory.getLogger(PolicyServiceImpl.class);

    private final PolicyRepository policyRepository;
    private final PolicyImageRepository policyImageRepository;
    private final OpenverseService openverseService;

    public PolicyServiceImpl(PolicyRepository policyRepository,
                             PolicyImageRepository policyImageRepository,
                             OpenverseService openverseService) {
        this.policyRepository = policyRepository;
        this.policyImageRepository = policyImageRepository;
        this.openverseService = openverseService;
    }

    @Override
    @Transactional
    public PolicyResponseDTO createPolicy(PolicyRequestDTO requestDTO) {
        if (policyRepository.existsByPolicyNumber(requestDTO.getPolicyNumber())) {
            throw new InvalidPolicyException("Policy with number " + requestDTO.getPolicyNumber() + " already exists");
        }

        if (requestDTO.getEndDate().isBefore(requestDTO.getStartDate())) {
            throw new InvalidPolicyException("Policy end date cannot be before start date");
        }

        Policy policy = Policy.builder()
                .policyNumber(requestDTO.getPolicyNumber().trim())
                .customerName(requestDTO.getCustomerName().trim())
                .policyType(requestDTO.getPolicyType().trim())
                .coverageAmount(requestDTO.getCoverageAmount())
                .startDate(requestDTO.getStartDate())
                .endDate(requestDTO.getEndDate())
                .status(requestDTO.getStatus())
                .build();

        Policy saved = policyRepository.save(policy);

        // Pre-assign default cover image based on category
        try {
            PolicyImageDTO defaultImg = openverseService.getDefaultCoverImageForCategory(saved.getPolicyType());
            if (defaultImg != null) {
                PolicyImage imageEntity = PolicyImage.builder()
                        .policyId(saved.getId())
                        .openverseId(defaultImg.getOpenverseId())
                        .imageUrl(defaultImg.getImageUrl())
                        .thumbnailUrl(defaultImg.getThumbnailUrl())
                        .title(defaultImg.getTitle())
                        .creator(defaultImg.getCreator())
                        .creatorUrl(defaultImg.getCreatorUrl())
                        .sourceUrl(defaultImg.getSourceUrl())
                        .license(defaultImg.getLicense())
                        .licenseVersion(defaultImg.getLicenseVersion())
                        .licenseUrl(defaultImg.getLicenseUrl())
                        .provider(defaultImg.getProvider())
                        .attribution(defaultImg.getAttribution())
                        .selectedBy("system_auto")
                        .updatedAt(LocalDateTime.now())
                        .build();
                policyImageRepository.save(imageEntity);
            }
        } catch (Exception e) {
            log.warn("Could not pre-assign image for newly created policy {}: {}", saved.getId(), e.getMessage());
        }

        return mapToDTO(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public List<PolicyResponseDTO> getAllPolicies() {
        return policyRepository.findAll().stream()
                .map(this::mapToDTO)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<PolicyResponseDTO> getPoliciesByCustomerName(String customerName) {
        if (customerName == null || customerName.trim().isEmpty()) {
            return List.of();
        }
        return policyRepository.findByCustomerNameIgnoreCase(customerName.trim()).stream()
                .map(this::mapToDTO)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public PolicyResponseDTO getPolicyById(Long id) {
        Policy policy = policyRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Policy not found with id: " + id));
        return mapToDTO(policy);
    }

    @Override
    @Transactional
    public PolicyResponseDTO updatePolicy(Long id, PolicyRequestDTO requestDTO) {
        Policy policy = policyRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Policy not found with id: " + id));

        if (!policy.getPolicyNumber().equalsIgnoreCase(requestDTO.getPolicyNumber())
                && policyRepository.existsByPolicyNumber(requestDTO.getPolicyNumber())) {
            throw new InvalidPolicyException("Policy with number " + requestDTO.getPolicyNumber() + " already exists");
        }

        if (requestDTO.getEndDate().isBefore(requestDTO.getStartDate())) {
            throw new InvalidPolicyException("Policy end date cannot be before start date");
        }

        policy.setPolicyNumber(requestDTO.getPolicyNumber().trim());
        policy.setCustomerName(requestDTO.getCustomerName().trim());
        policy.setPolicyType(requestDTO.getPolicyType().trim());
        policy.setCoverageAmount(requestDTO.getCoverageAmount());
        policy.setStartDate(requestDTO.getStartDate());
        policy.setEndDate(requestDTO.getEndDate());
        policy.setStatus(requestDTO.getStatus());

        Policy updated = policyRepository.save(policy);
        return mapToDTO(updated);
    }

    @Override
    @Transactional
    public void deletePolicy(Long id) {
        Policy policy = policyRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Policy not found with id: " + id));
        policyImageRepository.deleteByPolicyId(id);
        policyRepository.delete(policy);
    }

    @Override
    @Transactional(readOnly = true)
    public PolicyValidationResponseDTO validatePolicy(Long id) {
        Policy policy = policyRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Policy not found with id: " + id));

        LocalDate today = LocalDate.now();

        if (policy.getStatus() != PolicyStatus.ACTIVE) {
            return PolicyValidationResponseDTO.builder()
                    .valid(false)
                    .policyId(policy.getId())
                    .policyNumber(policy.getPolicyNumber())
                    .customerName(policy.getCustomerName())
                    .coverageAmount(policy.getCoverageAmount())
                    .status(policy.getStatus())
                    .message("Policy is not ACTIVE (current status: " + policy.getStatus() + ")")
                    .build();
        }

        if (today.isBefore(policy.getStartDate())) {
            return PolicyValidationResponseDTO.builder()
                    .valid(false)
                    .policyId(policy.getId())
                    .policyNumber(policy.getPolicyNumber())
                    .customerName(policy.getCustomerName())
                    .coverageAmount(policy.getCoverageAmount())
                    .status(policy.getStatus())
                    .message("Policy coverage has not started yet (Start Date: " + policy.getStartDate() + ")")
                    .build();
        }

        if (today.isAfter(policy.getEndDate())) {
            return PolicyValidationResponseDTO.builder()
                    .valid(false)
                    .policyId(policy.getId())
                    .policyNumber(policy.getPolicyNumber())
                    .customerName(policy.getCustomerName())
                    .coverageAmount(policy.getCoverageAmount())
                    .status(policy.getStatus())
                    .message("Policy coverage has expired (End Date: " + policy.getEndDate() + ")")
                    .build();
        }

        if (policy.getCoverageAmount() == null || policy.getCoverageAmount().compareTo(java.math.BigDecimal.ZERO) <= 0) {
            return PolicyValidationResponseDTO.builder()
                    .valid(false)
                    .policyId(policy.getId())
                    .policyNumber(policy.getPolicyNumber())
                    .customerName(policy.getCustomerName())
                    .coverageAmount(policy.getCoverageAmount())
                    .status(policy.getStatus())
                    .message("Policy coverage amount must be positive")
                    .build();
        }

        return PolicyValidationResponseDTO.builder()
                .valid(true)
                .policyId(policy.getId())
                .policyNumber(policy.getPolicyNumber())
                .customerName(policy.getCustomerName())
                .coverageAmount(policy.getCoverageAmount())
                .status(policy.getStatus())
                .message("Policy is valid")
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public PolicyImageDTO getPolicyImage(Long policyId) {
        Policy policy = policyRepository.findById(policyId)
                .orElseThrow(() -> new ResourceNotFoundException("Policy not found with id: " + policyId));

        return policyImageRepository.findByPolicyId(policyId)
                .map(this::mapImageToDTO)
                .orElseGet(() -> openverseService.getDefaultCoverImageForCategory(policy.getPolicyType()));
    }

    @Override
    @Transactional
    public PolicyImageDTO selectPolicyImage(Long policyId, SelectPolicyImageRequestDTO requestDTO, String username) {
        Policy policy = policyRepository.findById(policyId)
                .orElseThrow(() -> new ResourceNotFoundException("Policy not found with id: " + policyId));

        Optional<PolicyImage> existingOpt = policyImageRepository.findByPolicyId(policyId);
        PolicyImage image = existingOpt.orElseGet(() -> {
            PolicyImage pi = new PolicyImage();
            pi.setPolicyId(policyId);
            return pi;
        });

        image.setOpenverseId(requestDTO.getOpenverseId());
        image.setImageUrl(requestDTO.getImageUrl());
        image.setThumbnailUrl(requestDTO.getThumbnailUrl() != null ? requestDTO.getThumbnailUrl() : requestDTO.getImageUrl());
        image.setTitle(requestDTO.getTitle() != null ? requestDTO.getTitle() : "Policy Visual");
        image.setCreator(requestDTO.getCreator() != null ? requestDTO.getCreator() : "Openverse Contributor");
        image.setCreatorUrl(requestDTO.getCreatorUrl());
        image.setSourceUrl(requestDTO.getSourceUrl());
        image.setLicense(requestDTO.getLicense() != null ? requestDTO.getLicense() : "CC");
        image.setLicenseVersion(requestDTO.getLicenseVersion() != null ? requestDTO.getLicenseVersion() : "4.0");
        image.setLicenseUrl(requestDTO.getLicenseUrl());
        image.setProvider(requestDTO.getProvider() != null ? requestDTO.getProvider() : "openverse");
        image.setAttribution(requestDTO.getAttribution());
        image.setSelectedBy(username != null ? username : "admin");
        image.setUpdatedAt(LocalDateTime.now());

        PolicyImage saved = policyImageRepository.save(image);
        log.info("Admin '{}' updated cover image for policy #{} ({})", username, policyId, policy.getPolicyNumber());
        return mapImageToDTO(saved);
    }

    @Override
    public List<PolicyImageDTO> searchOpenverseImages(String category, int page) {
        return openverseService.searchImages(category, page);
    }

    @Override
    public List<PolicyImageDTO> searchOpenverseImages(String category, String policyTitle, int page) {
        return openverseService.searchImages(category, policyTitle, page);
    }

    @Override
    @Transactional(readOnly = true)
    public Map<String, PolicyImageDTO> getCatalogueImages() {
        Map<String, PolicyImageDTO> map = new LinkedHashMap<>();
        String[] categories = {"HEALTH", "LIFE", "MOTOR", "HOME", "TRAVEL", "COMPREHENSIVE"};

        List<Policy> allPolicies = policyRepository.findAll();

        for (String cat : categories) {
            PolicyImageDTO found = null;
            // Search policies for matching category and check if an image is persisted
            for (Policy p : allPolicies) {
                String pType = openverseService.normalizeCategory(p.getPolicyType());
                if (pType.equals(cat) || (cat.equals("MOTOR") && pType.equals("AUTO")) || (cat.equals("HOME") && pType.equals("PROPERTY"))) {
                    Optional<PolicyImage> pi = policyImageRepository.findByPolicyId(p.getId());
                    if (pi.isPresent()) {
                        found = mapImageToDTO(pi.get());
                        break;
                    }
                }
            }
            if (found == null) {
                found = openverseService.getDefaultCoverImageForCategory(cat);
            }
            map.put(cat, found);
            // Also alias friendly keys for UI convenience
            if (cat.equals("MOTOR")) map.put("AUTO", found);
            if (cat.equals("HOME")) map.put("PROPERTY", found);
        }

        return map;
    }

    private PolicyResponseDTO mapToDTO(Policy policy) {
        PolicyImageDTO cover = policyImageRepository.findByPolicyId(policy.getId())
                .map(this::mapImageToDTO)
                .orElseGet(() -> openverseService.getDefaultCoverImageForCategory(policy.getPolicyType()));

        String friendlyTitle = openverseService.deriveFriendlyTitle(policy.getPolicyType(), policy.getPolicyNumber());

        return PolicyResponseDTO.builder()
                .id(policy.getId())
                .policyNumber(policy.getPolicyNumber())
                .customerName(policy.getCustomerName())
                .policyType(policy.getPolicyType())
                .coverageAmount(policy.getCoverageAmount())
                .startDate(policy.getStartDate())
                .endDate(policy.getEndDate())
                .status(policy.getStatus())
                .coverImage(cover)
                .friendlyTitle(friendlyTitle)
                .build();
    }

    private PolicyImageDTO mapImageToDTO(PolicyImage image) {
        return PolicyImageDTO.builder()
                .id(image.getId())
                .policyId(image.getPolicyId())
                .openverseId(image.getOpenverseId())
                .imageUrl(image.getImageUrl())
                .thumbnailUrl(image.getThumbnailUrl())
                .title(image.getTitle())
                .creator(image.getCreator())
                .creatorUrl(image.getCreatorUrl())
                .sourceUrl(image.getSourceUrl())
                .license(image.getLicense())
                .licenseVersion(image.getLicenseVersion())
                .licenseUrl(image.getLicenseUrl())
                .provider(image.getProvider())
                .attribution(image.getAttribution())
                .selectedBy(image.getSelectedBy())
                .updatedAt(image.getUpdatedAt())
                .build();
    }
}
