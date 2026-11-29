package com.aegis.policy.dto;

import jakarta.validation.constraints.NotBlank;

public class SelectPolicyImageRequestDTO {

    private String openverseId;

    @NotBlank(message = "Image URL is required")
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

    public SelectPolicyImageRequestDTO() {
    }

    public SelectPolicyImageRequestDTO(String openverseId, String imageUrl, String thumbnailUrl,
                                     String title, String creator, String creatorUrl, String sourceUrl,
                                     String license, String licenseVersion, String licenseUrl,
                                     String provider, String attribution) {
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
}
