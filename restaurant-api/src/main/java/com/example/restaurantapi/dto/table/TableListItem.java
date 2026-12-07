package com.example.restaurantapi.dto.table;

import jakarta.validation.constraints.NotNull;
import org.jspecify.annotations.Nullable;

public record TableListItem(
        @NotNull String tableName,
        @Nullable String displayName,
        @NotNull String tableType) {
}