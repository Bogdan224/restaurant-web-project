package com.example.restaurantapi.dto.table;

import jakarta.validation.constraints.NotNull;
import org.jspecify.annotations.Nullable;

public record ReferenceTable(
        @NotNull String tableName,
        @NotNull String columnName,
        @Nullable String displayColumnName) {
}
