package com.example.restaurantapi.dto.auth;

public record ChangePasswordRequest(
        String currentPassword,
        String newPassword
) {
}