package com.example.restaurantapi.security;

public record UserAccess(
        Integer userId,
        String username,
        String role,
        Integer restaurantId,
        Integer structuralUnitId
) {
    public boolean isNetworkOwner() {
        return "NETWORK_OWNER".equals(role);
    }
}