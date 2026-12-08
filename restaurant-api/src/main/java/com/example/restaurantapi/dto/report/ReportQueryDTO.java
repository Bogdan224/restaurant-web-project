package com.example.restaurantapi.dto.report;

public record ReportQueryDTO(
        String name,
        String displayName,
        String description,
        String sql
) {}