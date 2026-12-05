package com.example.restaurantapi.repository;

import com.example.restaurantapi.dto.table.LinkedTable;
import com.example.restaurantapi.dto.table.TableAttribute;
import com.example.restaurantapi.dto.table.TableInfoResponse;
import com.example.restaurantapi.dto.table.TableRowsResponse;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.jdbc.UncategorizedSQLException;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;
import tools.jackson.core.JacksonException;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.util.*;
import java.util.stream.Collectors;

@Repository
public class TableRepository {
    private static final ObjectMapper mapper = new ObjectMapper();

    private final NamedParameterJdbcTemplate namedParameterJdbcTemplate;

    public TableRepository(NamedParameterJdbcTemplate namedParameterJdbcTemplate) {
        this.namedParameterJdbcTemplate = namedParameterJdbcTemplate;
    }

    public List<TableInfoResponse> getTables() {
        String sql = "SELECT * FROM api.get_tables()";

        return namedParameterJdbcTemplate.query(sql, (resultSet, rowNum) -> {
            String linkedTablesJson = resultSet.getString("linked_tables");
            String attributesJson = resultSet.getString("attributes");

            try {
                List<LinkedTable> linkedTables = mapper.readValue(linkedTablesJson, new TypeReference<>() {
                });
                List<TableAttribute> attributes = mapper.readValue(attributesJson, new TypeReference<>() {
                });

                return new TableInfoResponse(
                        resultSet.getInt("table_id"),
                        resultSet.getString("table_name"),
                        resultSet.getString("table_description"),
                        linkedTables,
                        attributes
                );
            } catch (JacksonException e) {
                throw new IllegalStateException("Failed to parse table attributes response", e);
            }
        });
    }

    public TableRowsResponse getTableRows(String tableName, int limit, int offset) {
        String sql = "SELECT * FROM api.get_table_rows(:tableName, :limit, :offset) AS result";

        var params = new MapSqlParameterSource()
                .addValue("tableName", tableName)
                .addValue("limit", limit)
                .addValue("offset", offset);

        try {


            return namedParameterJdbcTemplate.queryForObject(sql, params, (resultSet, rowNum) -> {
                try {
                    JsonNode result = mapper.readTree(resultSet.getString("result"));

                    List<Map<String, Object>> rows = mapper.convertValue(
                            result.get("rows"),
                            new TypeReference<>() {
                            }
                    );

                    return new TableRowsResponse(
                            result.get("totalCount").asLong(),
                            rows
                    );
                } catch (JacksonException e) {
                    throw new IllegalStateException("Failed to parse table rows response", e);
                }
            });
        } catch (UncategorizedSQLException exception) {
            var sqlException = exception.getSQLException();

            if (sqlException == null) {
                throw exception;
            }

            String sqlState = sqlException.getSQLState();
            String message = sqlException.getMessage();

            if ("P0001".equals(sqlState)
                    && message != null
                    && message.contains("Table does not exist")) {
                throw new EntityNotFoundException("Table does not exist");
            }

            throw exception;
        }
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
