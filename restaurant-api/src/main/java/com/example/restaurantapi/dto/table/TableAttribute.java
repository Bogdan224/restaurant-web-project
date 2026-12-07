package com.example.restaurantapi.dto.table;

import jakarta.validation.constraints.NotNull;
import org.jspecify.annotations.Nullable;

import java.util.List;

public record TableAttribute(
        @NotNull String attributeName,
        @Nullable String displayName,
        @NotNull String attributeType,
        @NotNull String editorType,
        @Nullable String defaultValue,
        @NotNull List<String> flags,
        @NotNull List<String> enumValues,
        @Nullable ReferenceTable referenceTable
        ) {
}
