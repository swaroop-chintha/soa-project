package com.aegis.policy.dto;

import java.time.LocalDateTime;

public class PolicyImageDTO {

    private Long id;
    private Long policyId;
    private String openverseId;
    private String imageUrl;
    private String thumbnailUrl;
    private String title;
    private String creator;
    private String creatorUrl;
    private String sourceUrl;
    private String license;
    private String licenseVersion;
    private String licenseUrl;
    private String provider;
    private String attribution;
    private String selectedBy;
    private LocalDateTime updatedAt;

    public PolicyImageDTO() {
    }

    public PolicyImageDTO(Long id, Long policyId, String openverseId, String imageUrl, String thumbnailUrl,
                          String title, String creator, String creatorUrl, String sourceUrl,
                          String license, String licenseVersion, String licenseUrl,
                          String provider, String attribution, String selectedBy, LocalDateTime updatedAt) {
        this.id = id;
        this.policyId = policyId;
        this.openverseId = openverseId;
        this.imageUrl = imageUrl;
        this.thumbnailUrl = thumbnailUrl;
        this.title = title;
        this.creator = creator;
        this.creatorUrl = creatorUrl;
        this.sourceUrl = sourceUrl;
        this.license = license;
        this.licenseVersion = licenseVersion;
        this.licenseUrl = licenseUrl;
        this.provider = provider;
        this.attribution = attribution;
        this.selectedBy = selectedBy;
        this.updatedAt = updatedAt;
    }

    public static Builder builder() {
        return new Builder();
    }

    public static class Builder {
        private Long id;
        private Long policyId;
        private String openverseId;
        private String imageUrl;
        private String thumbnailUrl;
        private String title;
        private String creator;
        private String creatorUrl;
        private String sourceUrl;
        private String license;
        private String licenseVersion;
        private String licenseUrl;
        private String provider;
        private String attribution;
        private String selectedBy;
        private LocalDateTime updatedAt;

        public Builder id(Long id) {
            this.id = id;
            return this;
        }

        public Builder policyId(Long policyId) {
            this.policyId = policyId;
            return this;
        }

        public Builder openverseId(String openverseId) {
            this.openverseId = openverseId;
            return this;
        }

        public Builder imageUrl(String imageUrl) {
            this.imageUrl = imageUrl;
            return this;
        }

        public Builder thumbnailUrl(String thumbnailUrl) {
            this.thumbnailUrl = thumbnailUrl;
            return this;
        }

        public Builder title(String title) {
            this.title = title;
            return this;
        }

        public Builder creator(String creator) {
            this.creator = creator;
            return this;
        }

        public Builder creatorUrl(String creatorUrl) {
            this.creatorUrl = creatorUrl;
            return this;
        }

        public Builder sourceUrl(String sourceUrl) {
            this.sourceUrl = sourceUrl;
            return this;
        }

        public Builder license(String license) {
            this.license = license;
            return this;
        }

        public Builder licenseVersion(String licenseVersion) {
            this.licenseVersion = licenseVersion;
            return this;
        }

        public Builder licenseUrl(String licenseUrl) {
            this.licenseUrl = licenseUrl;
            return this;
        }

        public Builder provider(String provider) {
            this.provider = provider;
            return this;
        }

        public Builder attribution(String attribution) {
            this.attribution = attribution;
            return this;
        }

        public Builder selectedBy(String selectedBy) {
            this.selectedBy = selectedBy;
            return this;
        }

        public Builder updatedAt(LocalDateTime updatedAt) {
            this.updatedAt = updatedAt;
            return this;
        }

        public PolicyImageDTO build() {
            return new PolicyImageDTO(id, policyId, openverseId, imageUrl, thumbnailUrl, title, creator, creatorUrl,
                    sourceUrl, license, licenseVersion, licenseUrl, provider, attribution, selectedBy, updatedAt);
        }
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getPolicyId() {
        return policyId;
    }

    public void setPolicyId(Long policyId) {
        this.policyId = policyId;
    }

    public String getOpenverseId() {
        return openverseId;
    }

    public void setOpenverseId(String openverseId) {
        this.openverseId = openverseId;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public void setImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
    }

    public String getThumbnailUrl() {
        return thumbnailUrl;
    }

    public void setThumbnailUrl(String thumbnailUrl) {
        this.thumbnailUrl = thumbnailUrl;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getCreator() {
        return creator;
    }

    public void setCreator(String creator) {
        this.creator = creator;
    }

    public String getCreatorUrl() {
        return creatorUrl;
    }

    public void setCreatorUrl(String creatorUrl) {
        this.creatorUrl = creatorUrl;
    }

    public String getSourceUrl() {
        return sourceUrl;
    }

    public void setSourceUrl(String sourceUrl) {
        this.sourceUrl = sourceUrl;
    }

    public String getLicense() {
        return license;
    }

    public void setLicense(String license) {
        this.license = license;
    }

    public String getLicenseVersion() {
        return licenseVersion;
    }

    public void setLicenseVersion(String licenseVersion) {
        this.licenseVersion = licenseVersion;
    }

    public String getLicenseUrl() {
        return licenseUrl;
    }

    public void setLicenseUrl(String licenseUrl) {
        this.licenseUrl = licenseUrl;
    }

    public String getProvider() {
        return provider;
    }

    public void setProvider(String provider) {
        this.provider = provider;
    }

    public String getAttribution() {
        return attribution;
    }

    public void setAttribution(String attribution) {
        this.attribution = attribution;
    }

    public String getSelectedBy() {
        return selectedBy;
    }

    public void setSelectedBy(String selectedBy) {
        this.selectedBy = selectedBy;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }
}
