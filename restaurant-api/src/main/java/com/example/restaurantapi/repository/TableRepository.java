package com.example.restaurantapi.repository;

import com.example.restaurantapi.dto.table.*;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.*;
import java.util.stream.Collectors;

@Repository
public class TableRepository {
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
                direction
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

        if (!checkColumnsValid(tableName, row)) {
            throw new IllegalArgumentException("One or more columns do not exist or cannot be inserted");
        }

        var columnTypes = getColumnTypes(tableName);

        String columnNames = row.keySet().stream()
                .map(column -> "\"" + column.replace("\"", "\"\"") + "\"")
                .collect(Collectors.joining(", "));

        String parameterNames = row.keySet().stream()
                .map(column -> "CAST(:" + column + " AS " + columnTypes.get(column) + ")")
                .collect(Collectors.joining(", "));

        String sql = """
                INSERT INTO public."%s" (%s)
                VALUES (%s)
                RETURNING *
                """.formatted(
                tableName.replace("\"", "\"\""),
                columnNames,
                parameterNames);

        var params = new MapSqlParameterSource();
        row.forEach(params::addValue);

        return manageRow(sql, params);
    }

    public Map<String, Object> updateTableRow(String tableName, int id, Map<String, Object> row) {
        if (!checkTableExists(tableName)) {
            throw new IllegalArgumentException("Table does not exist");
        }

        if (!checkColumnsValid(tableName, row)) {
            throw new IllegalArgumentException("One or more columns do not exist or cannot be inserted");
        }

        if (!checkRowExists(tableName, id)) {
            throw new IllegalArgumentException("Row does not exist");
        }

        var columnTypes = getColumnTypes(tableName);

        String setClause = row.keySet().stream()
                .map(column -> "\"" + column.replace("\"", "\"\"")
                        + "\" = CAST(:" + column + " AS "
                        + columnTypes.get(column) + ")")
                .collect(Collectors.joining(", "));

        String sql = """
                UPDATE public."%s"
                SET %s
                WHERE id = :id
                RETURNING *
                """.formatted(
                tableName.replace("\"", "\"\""),
                setClause);

        var params = new MapSqlParameterSource()
                .addValue("id", id);

        row.forEach(params::addValue);

        return manageRow(sql, params);
    }

    public void deleteTableRow(String tableName, int id) {
        if (!checkTableExists(tableName)) {
            throw new IllegalArgumentException("Table does not exist");
        }

        if (!checkRowExists(tableName, id)) {
            throw new IllegalArgumentException("Row does not exist");
        }

        String sql = """
                DELETE
                FROM public."%s"
                WHERE id = :id
                """.formatted(tableName.replace("\"", "\"\""));

        var params = new MapSqlParameterSource()
                .addValue("id", id);

        namedParameterJdbcTemplate.update(sql, params);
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
        String columnTypesSql = """
                SELECT column_name, udt_name
                FROM information_schema.columns
                WHERE table_schema = 'public'
                  AND table_name = :tableName;
                """;

        var params = new MapSqlParameterSource()
                .addValue("tableName", tableName);

        return namedParameterJdbcTemplate.query(columnTypesSql, params, resultSet -> {
            Map<String, String> result = new HashMap<>();

            while (resultSet.next()) {
                result.put(
                        resultSet.getString("column_name"),
                        resultSet.getString("udt_name"));
            }

            return result;
        });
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

    private boolean checkRowExists(String tableName, int id) {
        String rowCheckSql = """
                SELECT EXISTS(
                    SELECT 1 FROM public."%s"
                    WHERE id = :id
                )
                """.formatted(tableName.replace("\"", "\"\""));

        Boolean rowExists = namedParameterJdbcTemplate.queryForObject(
                rowCheckSql,
                Map.of("id", id),
                Boolean.class);

        if (rowExists == null) {
            return false;
        }

        return rowExists;
    }
}
