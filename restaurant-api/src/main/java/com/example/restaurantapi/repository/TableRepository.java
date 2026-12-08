package com.example.restaurantapi.repository;

import com.example.restaurantapi.dto.table.*;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.*;

@Repository
public class TableRepository {
    private record WhereClause(
            String sql,
            MapSqlParameterSource parameters
    ) {}

    private final NamedParameterJdbcTemplate namedParameterJdbcTemplate;

    public TableRepository(NamedParameterJdbcTemplate namedParameterJdbcTemplate) {
        this.namedParameterJdbcTemplate = namedParameterJdbcTemplate;
    }

    public List<Map<String, Object>> getTablesMetadata() {
        String sql = """
                SELECT
                    c.relname AS table_name,
                    pg_catalog.obj_description(
                        c.oid,
                        'pg_class'
                    ) AS display_name
                FROM pg_catalog.pg_class c
                JOIN pg_catalog.pg_namespace n
                    ON n.oid = c.relnamespace
                WHERE n.nspname = 'public'
                    AND c.relkind IN ('r', 'p')
                ORDER BY c.relname
                """;

        return namedParameterJdbcTemplate.query(
                sql,
                (rs, rowNum) -> Map.of(
                        "table_name", rs.getString("table_name"),
                        "display_name", rs.getString("display_name") == null
                                ? ""
                                : rs.getString("display_name")
                )
        );
    }

    public Map<String, Object> getTableMetadata(String tableName) {
        String sql = """
                SELECT
                    c.oid::BIGINT AS table_oid,
                    c.relname AS table_name,
                
                    pg_catalog.obj_description(
                        c.oid,
                        'pg_class'
                    ) AS display_name,
                
                    (
                        SELECT STRING_AGG(
                            a.attname,
                            ', ' ORDER BY key_column.position
                        )
                
                        FROM pg_catalog.pg_constraint pk
                
                        CROSS JOIN LATERAL
                            UNNEST(pk.conkey) WITH ORDINALITY
                            AS key_column(attnum, position)
                
                        JOIN pg_catalog.pg_attribute a
                            ON a.attrelid = pk.conrelid
                            AND a.attnum = key_column.attnum
                
                        WHERE pk.contype = 'p'
                            AND pk.conrelid = c.oid
                    ) AS primary_key
                
                FROM pg_catalog.pg_class c
                
                JOIN pg_catalog.pg_namespace n
                    ON n.oid = c.relnamespace
                
                WHERE n.nspname = 'public'
                    AND c.relkind IN ('r', 'p')
                    AND c.relname = :tableName
                """;

        List<Map<String, Object>> result = namedParameterJdbcTemplate.queryForList(
                sql,
                Map.of("tableName", tableName));

        return result.isEmpty() ? null : result.getFirst();
    }

    public List<Map<String, Object>> getTableAttributes(String tableName) {
        String sql = """
                SELECT
                    a.attname AS attribute_name,
                
                    pg_catalog.col_description(
                        a.attrelid,
                        a.attnum
                    ) AS display_name,
                
                    pg_catalog.format_type(
                        a.atttypid,
                        a.atttypmod
                    ) AS attribute_type,
                
                    attribute_type.typname AS type_name,
                    attribute_type.typcategory AS type_category,
                
                    pg_catalog.pg_get_expr(
                        d.adbin,
                        d.adrelid
                    ) AS default_value,
                
                    a.attnotnull AS not_null,
                
                    EXISTS (
                        SELECT 1
                        FROM pg_catalog.pg_constraint pk
                        WHERE pk.contype = 'p'
                            AND pk.conrelid = c.oid
                            AND a.attnum = ANY(pk.conkey)
                    ) AS primary_key,
                
                    EXISTS (
                        SELECT 1
                        FROM pg_catalog.pg_constraint uq
                        WHERE uq.contype = 'u'
                            AND uq.conrelid = c.oid
                            AND CARDINALITY(uq.conkey) = 1
                            AND uq.conkey[1] = a.attnum
                    ) AS unique_column,
                
                    (
                        a.attidentity <> ''
                        OR a.attgenerated <> ''
                        OR pg_catalog.pg_get_expr(
                            d.adbin,
                            d.adrelid
                        ) LIKE 'nextval(%'
                    ) AS generated,
                
                    COALESCE(
                        (
                            SELECT JSONB_AGG(
                                e.enumlabel ORDER BY e.enumsortorder
                            )
                            FROM pg_catalog.pg_enum e
                            WHERE e.enumtypid = a.atttypid
                        ),
                        '[]'::JSONB
                    )::TEXT AS enum_values,
                
                    reference.table_name AS reference_table_name,
                    reference.column_name AS reference_column_name,
                    reference.display_column_name
                
                FROM pg_catalog.pg_class c
                
                JOIN pg_catalog.pg_namespace n
                    ON n.oid = c.relnamespace
                
                JOIN pg_catalog.pg_attribute a
                    ON a.attrelid = c.oid
                
                JOIN pg_catalog.pg_type attribute_type
                    ON attribute_type.oid = a.atttypid
                
                LEFT JOIN pg_catalog.pg_attrdef d
                    ON d.adrelid = c.oid
                    AND d.adnum = a.attnum
                
                LEFT JOIN LATERAL (
                    SELECT
                        referenced_table.relname AS table_name,
                        referenced_column.attname AS column_name,
                
                        (
                            SELECT name_column.attname
                            FROM pg_catalog.pg_attribute name_column
                
                            WHERE name_column.attrelid = referenced_table.oid
                                AND LOWER(name_column.attname) = 'name'
                                AND name_column.attnum > 0
                                AND NOT name_column.attisdropped
                
                            LIMIT 1
                        ) AS display_column_name
                
                    FROM pg_catalog.pg_constraint fk
                
                    CROSS JOIN LATERAL
                        UNNEST(fk.conkey) WITH ORDINALITY
                        AS local_key(attnum, position)
                
                    JOIN LATERAL
                        UNNEST(fk.confkey) WITH ORDINALITY
                        AS referenced_key(attnum, position)
                        ON referenced_key.position = local_key.position
                
                    JOIN pg_catalog.pg_class referenced_table
                        ON referenced_table.oid = fk.confrelid
                
                    JOIN pg_catalog.pg_namespace referenced_namespace
                        ON referenced_namespace.oid =
                            referenced_table.relnamespace
                
                    JOIN pg_catalog.pg_attribute referenced_column
                        ON referenced_column.attrelid = fk.confrelid
                        AND referenced_column.attnum = referenced_key.attnum
                
                    WHERE fk.contype = 'f'
                        AND fk.conrelid = c.oid
                        AND local_key.attnum = a.attnum
                        AND referenced_namespace.nspname = 'public'
                
                    ORDER BY fk.oid
                    LIMIT 1
                ) reference ON TRUE
                
                WHERE n.nspname = 'public'
                    AND c.relkind IN ('r', 'p')
                    AND c.relname = :tableName
                    AND a.attnum > 0
                    AND NOT a.attisdropped
                
                ORDER BY a.attnum
                """;

        return namedParameterJdbcTemplate.queryForList(
                sql,
                Map.of("tableName", tableName)
        );
    }

    public TableRowsResponse getTableRows(
            String tableName,
            int limit,
            int offset,
            String columnName,
            String direction,
            List<TableAttribute> attributes
    ) {
        if (!checkTableExists(tableName)) {
            throw new IllegalArgumentException("Table does not exist");
        }

        String tableIdentifier = quoteIdentifier(tableName);

        String countSql = """
                SELECT COUNT(*)
                FROM public.%s
                """.formatted(tableIdentifier);

        Long totalCount = namedParameterJdbcTemplate.queryForObject(countSql, Map.of(), Long.class);

        StringBuilder selectSql = new StringBuilder("SELECT t.*");
        StringBuilder joinsSql = new StringBuilder();

        Set<String> addedDisplayColumns = new HashSet<>();

        int referenceIndex = 0;

        for (TableAttribute attribute : attributes) {
            ReferenceTable reference = attribute.referenceTable();

            if (reference == null
                    || reference.columnName() == null
                    || reference.columnName().isBlank()
                    || reference.displayColumnName() == null
                    || reference.displayColumnName().isBlank()
                    || reference.tableName() == null
                    || reference.tableName().isBlank()) {
                continue;
            }

            String displayColumnName = attribute.attributeName() + "_display";

            // Avoid overwriting an existing table column.
            boolean columnAlreadyExists = attributes.stream()
                    .anyMatch(existing -> existing.attributeName().equals(displayColumnName));

            if (columnAlreadyExists || !addedDisplayColumns.add(displayColumnName)) {
                continue;
            }

            String alias = "reference_" + referenceIndex++;

            selectSql.append(", ")
                    .append(alias)
                    .append(".")
                    .append(quoteIdentifier(reference.displayColumnName()))
                    .append(" AS ")
                    .append(quoteIdentifier(displayColumnName));

            joinsSql.append("""
                    LEFT JOIN public.%s %s
                        ON t.%s = %s.%s
                    """.formatted(
                    quoteIdentifier(reference.tableName()),
                    alias,
                    quoteIdentifier(attribute.attributeName()),
                    alias,
                    quoteIdentifier(reference.columnName())
            ));
        }

        if (columnName == null
                || columnName.isBlank()
                || attributes.stream()
                .noneMatch(attribute -> attribute.attributeName().equals(columnName)
        )) {
            throw new IllegalArgumentException("Column does not exist");
        }

        String sql = """
                %s
                FROM public.%s t
                %s
                ORDER BY t.%s %s
                LIMIT :limit
                OFFSET :offset
                """.formatted(
                selectSql,
                tableIdentifier,
                joinsSql,
                quoteIdentifier(columnName),
                validateSortDirection(direction)
        );

        var params = new MapSqlParameterSource()
                .addValue("limit", limit)
                .addValue("offset", offset);

        List<Map<String, Object>> rows =
                namedParameterJdbcTemplate.queryForList(sql, params);

        return new TableRowsResponse(
                totalCount == null ? 0 : totalCount,
                rows
        );
    }

    public Map<String, Object> insertTableRow(String tableName, Map<String, Object> row) {
        if (!checkTableExists(tableName)) {
            throw new IllegalArgumentException("Table does not exist");
        }

        if (row == null || !checkColumnsValid(tableName, row)) {
            throw new IllegalArgumentException("One or more columns do not exist or cannot be inserted");
        }

        if (row.isEmpty()) {
            String sql = """
                    INSERT INTO public.%s
                    DEFAULT VALUES
                    RETURNING *
                    """.formatted(quoteIdentifier(tableName));

            return manageRow(sql, new MapSqlParameterSource());
        }

        Map<String, String> columnTypes = getColumnTypes(tableName);

        List<String> columns = new ArrayList<>();
        List<String> values = new ArrayList<>();

        MapSqlParameterSource params = new MapSqlParameterSource();

        int index = 0;

        for (var entry : row.entrySet()) {
            String column = entry.getKey();

            String columnType = columnTypes.get(column);

            if (columnType == null) {
                throw new IllegalArgumentException("Column type does not exist");
            }

            String parameter = "value" + index++;

            columns.add(quoteIdentifier(column));

            values.add("CAST(:" + parameter + " AS " + columnTypes.get(column) + ")");

            params.addValue(parameter, entry.getValue());
        }

        String sql = """
                INSERT INTO public.%s (%s)
                VALUES (%s)
                RETURNING *
                """.formatted(
                quoteIdentifier(tableName),
                String.join(", ", columns),
                String.join(", ", values)
        );

        return manageRow(sql, params);
    }

    public Map<String, Object> updateTableRow(
            String tableName,
            Map<String, Object> primaryKeyValues,
            Map<String, Object> row
    ) {
        if (row == null || row.isEmpty() || !checkColumnsValid(tableName, row)) {
            throw new IllegalArgumentException("One or more columns do not exist or cannot be updated");
        }

        WhereClause where = buildPrimaryKeyWhere(tableName, primaryKeyValues);

        if (row.keySet().stream().anyMatch(primaryKeyValues.keySet()::contains)) {
            throw new IllegalArgumentException("Primary key columns cannot be updated");
        }

        Map<String, String> columnTypes = getColumnTypes(tableName);

        List<String> assignments = new ArrayList<>();
        MapSqlParameterSource params = where.parameters();

        int index = 0;

        for (var entry : row.entrySet()) {
            String column = entry.getKey();
            String columnType = columnTypes.get(column);

            if (columnType == null) {
                throw new IllegalArgumentException("Column type does not exist");
            }

            String parameter = "value" + index++;

            assignments.add(quoteIdentifier(column) + " = CAST(:" + parameter + " AS " + columnType + ")");

            params.addValue(parameter, entry.getValue());
        }

        String sql = """
            UPDATE public.%s
            SET %s
            WHERE %s
            RETURNING *
            """.formatted(
                quoteIdentifier(tableName),
                String.join(", ", assignments),
                where.sql()
        );

        List<Map<String, Object>> result = namedParameterJdbcTemplate.queryForList(sql, params);

        if (result.isEmpty()) {
            throw new IllegalArgumentException("Row does not exist");
        }

        return result.getFirst();
    }

    public void deleteTableRow(String tableName, Map<String, Object> primaryKeyValues) {
        WhereClause where = buildPrimaryKeyWhere(tableName, primaryKeyValues);

        String sql = """
            DELETE
            FROM public.%s
            WHERE %s
            """.formatted(
                quoteIdentifier(tableName),
                where.sql()
        );

        int affectedRows = namedParameterJdbcTemplate.update(
                sql,
                where.parameters()
        );

        if (affectedRows == 0) {
            throw new IllegalArgumentException("Row does not exist");
        }
    }

    private Map<String, Object> manageRow(String sql, MapSqlParameterSource params) {
        return namedParameterJdbcTemplate.queryForObject(sql, params, (resultSet, rowNum) -> {
            var metaData = resultSet.getMetaData();
            Map<String, Object> result = new LinkedHashMap<>();

            for (int i = 1; i <= metaData.getColumnCount(); i++) {
                result.put(metaData.getColumnName(i), resultSet.getObject(i));
            }

            return result;
        });
    }

    private Map<String, String> getColumnTypes(String tableName) {
        String sql = """
                SELECT
                    column_name,
                    udt_schema,
                    udt_name
                FROM information_schema.columns
                WHERE table_schema = 'public'
                    AND table_name = :tableName
                """;

        return namedParameterJdbcTemplate.query(
                sql,
                Map.of("tableName", tableName),
                resultSet -> {
                    Map<String, String> result = new HashMap<>();

                    while (resultSet.next()) {
                        String columnName = resultSet.getString("column_name");
                        String typeSchema = resultSet.getString("udt_schema");
                        String typeName = resultSet.getString("udt_name");

                        String qualifiedType = quoteIdentifier(typeSchema) + "." + quoteIdentifier(typeName);

                        result.put(columnName, qualifiedType);
                    }

                    return result;
                }
        );
    }

    private String quoteIdentifier(String identifier) {
        return "\"" + identifier.replace("\"", "\"\"") + "\"";
    }

    private boolean checkTableExists(String tableName) {
        String tableCheckSql = """
                SELECT EXISTS (
                    SELECT 1
                    FROM information_schema.tables
                    WHERE table_schema = 'public'
                      AND table_name = :tableName
                      AND table_type = 'BASE TABLE'
                )
                """;

        Boolean tableExists = namedParameterJdbcTemplate.queryForObject(
                tableCheckSql,
                Map.of("tableName", tableName),
                Boolean.class);

        if (tableExists == null) {
            return false;
        }

        return tableExists;
    }

    private boolean checkColumnsValid(String tableName, Map<String, Object> row) {
        String columnsSql = """
                SELECT column_name
                FROM information_schema.columns
                WHERE table_schema = 'public'
                  AND table_name = :tableName
                  AND is_generated = 'NEVER'
                """;

        Set<String> validColumns = new HashSet<>(namedParameterJdbcTemplate.queryForList(
                columnsSql,
                Map.of("tableName", tableName),
                String.class));

        return validColumns.containsAll(row.keySet());
    }

    private String validateSortDirection(String direction) {
        if (direction == null) {
            return "ASC";
        }

        return switch (direction.toUpperCase(Locale.ROOT)) {
            case "ASC" -> "ASC";
            case "DESC" -> "DESC";
            default -> throw new IllegalArgumentException(
                    "Invalid sort direction"
            );
        };
    }

    private List<String> getPrimaryKeyColumns(String tableName) {
        return getTableAttributes(tableName).stream()
                .filter(attribute -> Boolean.TRUE.equals(attribute.get("primary_key")))
                .map(attribute -> (String) attribute.get("attribute_name"))
                .toList();
    }

    private WhereClause buildPrimaryKeyWhere(String tableName, Map<String, Object> primaryKeyValues) {
        if (!checkTableExists(tableName)) {
            throw new IllegalArgumentException("Table does not exist");
        }

        List<String> primaryKeyColumns = getPrimaryKeyColumns(tableName);

        if (primaryKeyColumns.isEmpty()) {
            throw new IllegalArgumentException("Table does not have a primary key");
        }

        if (primaryKeyValues == null
                || !primaryKeyValues.keySet().equals(Set.copyOf(primaryKeyColumns))) {
            throw new IllegalArgumentException("Invalid primary key values");
        }

        List<String> conditions = new ArrayList<>();
        MapSqlParameterSource parameters = new MapSqlParameterSource();

        for (int i = 0; i < primaryKeyColumns.size(); i++) {
            String column = primaryKeyColumns.get(i);
            String parameter = "pk" + i;

            Object value = primaryKeyValues.get(column);

            if (value == null) {
                throw new IllegalArgumentException("Primary key value cannot be null");
            }

            conditions.add(quoteIdentifier(column) + " = :" + parameter);
            parameters.addValue(parameter, value);
        }

        return new WhereClause(String.join(" AND ", conditions), parameters);
    }
}
