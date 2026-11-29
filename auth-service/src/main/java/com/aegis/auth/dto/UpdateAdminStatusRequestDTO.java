package com.aegis.auth.dto;

import jakarta.validation.constraints.NotBlank;

public class UpdateAdminStatusRequestDTO {

    @NotBlank(message = "Status is required")
    private String status;

    public UpdateAdminStatusRequestDTO() {
    }

    public UpdateAdminStatusRequestDTO(String status) {
        this.status = status;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }
}
