package com.example.restaurantapi.dto.table;

import jakarta.validation.constraints.NotNull;
import org.jspecify.annotations.Nullable;

import java.util.List;

public record TableInfoResponse(
        @NotNull String tableName,
        @Nullable String displayName,
        @NotNull String tableType,
        @NotNull List<String> primaryKey,
        @NotNull List<TableAttribute> attributes) {
}
