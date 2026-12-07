package com.example.restaurantapi.dto.table;

import jakarta.validation.constraints.NotNull;

import java.util.List;
import java.util.Map;

public record TableRowsResponse(
        @NotNull Long totalCount,
        @NotNull List<Map<String, Object>> rows) {
}
