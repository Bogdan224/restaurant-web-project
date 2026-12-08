package com.example.restaurantapi.repository;

import com.example.restaurantapi.dto.type.DatabaseTypeResponse;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.Map;
import java.util.Objects;
import java.util.concurrent.ConcurrentHashMap;

@Repository
public class DatabaseTypeRepository {
    private final NamedParameterJdbcTemplate namedParameterJdbcTemplate;

    private final Map<String, DatabaseTypeResponse> typeCache = new ConcurrentHashMap<>();

    public DatabaseTypeRepository(NamedParameterJdbcTemplate namedParameterJdbcTemplate) {
        this.namedParameterJdbcTemplate = namedParameterJdbcTemplate;
    }

    public DatabaseTypeResponse tryGetDatabaseType(String typeName) {
        return typeCache.computeIfAbsent(typeName, this::loadDatabaseType);
    }

    public DatabaseTypeResponse loadDatabaseType(String typeName) {
        String sql = """
                SELECT
                    t.typname,
                    t.typtype,
                    e.enumlabel
                FROM pg_type t
                JOIN pg_namespace n ON n.oid = t.typnamespace
                LEFT JOIN pg_enum e ON e.enumtypid = t.oid
                WHERE n.nspname = 'public'
                  AND t.typname = :typeName
                ORDER BY e.enumsortorder
                """;

        var rows = namedParameterJdbcTemplate.query(
                sql,
                Map.of("typeName", typeName),
                (resultSet, rowNum) ->
                        new TypeRow(
                                resultSet.getString("typname"),
                                resultSet.getString("typtype"),
                                resultSet.getString("enumlabel")
                        )

        );

        if (rows.isEmpty()) {
            throw new IllegalArgumentException("Type " + typeName + " does not exist");
        }

        boolean isEnum = "e".equals(rows.getFirst().typeKind());

        var values = rows.stream()
                .map(TypeRow::enumValue)
                .filter(Objects::nonNull)
                .toList();

        return new DatabaseTypeResponse(typeName, isEnum, values);
    }

    public void clearCache() {
        typeCache.clear();
    }

    private record TypeRow(
            String typeName,
            String typeKind,
            String enumValue
    ) {
    }
}
