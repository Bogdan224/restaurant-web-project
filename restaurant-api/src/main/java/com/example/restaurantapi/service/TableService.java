package com.example.restaurantapi.service;

import com.example.restaurantapi.dto.table.ReferenceTable;
import com.example.restaurantapi.dto.table.TableAttribute;
import com.example.restaurantapi.dto.table.TableInfoResponse;
import com.example.restaurantapi.dto.table.TableListItem;
import com.example.restaurantapi.dto.table.TableRowsResponse;
import com.example.restaurantapi.repository.TableRepository;
import com.example.restaurantapi.security.TableAccessPolicy;
import com.example.restaurantapi.security.UserAccess;
import com.example.restaurantapi.security.UserAccessService;

import jakarta.persistence.EntityNotFoundException;

import org.apache.coyote.BadRequestException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import tools.jackson.core.JacksonException;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Map;

@Service
public class TableService {

    private final TableRepository tableRepository;
    private final ObjectMapper objectMapper;
    private final UserAccessService userAccessService;
    private final TableAccessPolicy tableAccessPolicy;

    public TableService(
            TableRepository tableRepository,
            ObjectMapper objectMapper,
            UserAccessService userAccessService,
            TableAccessPolicy tableAccessPolicy
    ) {
        this.tableRepository = tableRepository;
        this.objectMapper = objectMapper;
        this.userAccessService = userAccessService;
        this.tableAccessPolicy = tableAccessPolicy;
    }

    @Transactional(readOnly = true)
    public List<TableListItem> getTables() {
        UserAccess userAccess = userAccessService.getCurrentUserAccess();

        return tableRepository.getTablesMetadata()
                .stream()
                .filter(metadata -> tableAccessPolicy.canRead(
                        userAccess.role(),
                        (String) metadata.get("table_name")
                ))
                .map(metadata -> {
                    var tableName = (String) metadata.get("table_name");
                    var displayName = (String) metadata.get("display_name");

                    try {
                        return new TableListItem(
                                tableName,
                                displayName,
                                determineTableType(tableName)
                        );
                    } catch (BadRequestException e) {
                        throw new RuntimeException(e);
                    }
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public TableInfoResponse getTableInfo(String tableName) throws BadRequestException {
        checkReadAccess(tableName);

        Map<String, Object> table = tableRepository.getTableMetadata(tableName);

        if (table == null) {
            throw new BadRequestException("Table " + tableName + " does not exist");
        }

        String primaryKey = (String) table.get("primary_key");

        List<String> primaryKeys;

        if (primaryKey == null || primaryKey.isBlank()) {
            primaryKeys = List.of();
        } else {
            primaryKeys = Arrays.stream(primaryKey.split(","))
                    .map(String::trim)
                    .toList();
        }

        return new TableInfoResponse(
                (String) table.get("table_name"),
                (String) table.get("display_name"),
                (String) table.get("table_type"),
                primaryKeys,
                getAttributes(tableName)
        );
    }

    @Transactional(readOnly = true)
    public TableRowsResponse getTableRows(
            String tableName,
            int limit,
            int offset,
            String columnName,
            String direction
    ) throws BadRequestException {
        checkReadAccess(tableName);

        var attributes = getAttributes(tableName);

        if (columnName != null && !columnName.isBlank()) {
            String finalColumnName = columnName;

            boolean columnExists = attributes.stream()
                    .map(TableAttribute::attributeName)
                    .anyMatch(attributeName -> attributeName.equals(finalColumnName));

            if (!columnExists) {
                throw new BadRequestException(
                        "Sort column: " + columnName + " does not exist"
                );
            }
        } else {
            List<String> primaryKeys = getTableInfo(tableName).primaryKey();

            if (primaryKeys.isEmpty()) {
                throw new BadRequestException("Cannot sort by default: table does not have a primary key");
            }

            columnName = primaryKeys.getFirst();
        }

        if (direction == null) {
            direction = "ASC";
        } else if (!(direction.equalsIgnoreCase("ASC")
                || direction.equalsIgnoreCase("DESC"))) {
            throw new BadRequestException("Invalid sort direction: " + direction);
        }

        return tableRepository.getTableRows(
                tableName,
                limit,
                offset,
                columnName,
                direction,
                attributes
        );
    }

    @Transactional
    public Map<String, Object> insertTableRow(String tableName, Map<String, Object> row) {
        checkInsertAccess(tableName);

        if (row == null || row.isEmpty()) {
            throw new IllegalArgumentException("Data must not be empty");
        }

        return tableRepository.insertTableRow(tableName, row);
    }

    @Transactional
    public Map<String, Object> updateTableRow(String tableName, Map<String, Object> id, Map<String, Object> row) {
        checkUpdateAccess(tableName);

        if (row == null || row.isEmpty()) {
            throw new IllegalArgumentException("Data must not be empty");
        }

        return tableRepository.updateTableRow(tableName, id, row);
    }

    @Transactional
    public void deleteTableRow(String tableName, Map<String, Object> id) {
        checkDeleteAccess(tableName);

        tableRepository.deleteTableRow(tableName, id);
    }

    private void checkReadAccess(String tableName) {
        UserAccess userAccess = userAccessService.getCurrentUserAccess();

        if (!tableAccessPolicy.canRead(userAccess.role(), tableName)) {
            throw new AccessDeniedException("You do not have permission to read this table");
        }
    }

    private void checkInsertAccess(String tableName) {
        UserAccess userAccess = userAccessService.getCurrentUserAccess();

        if (!tableAccessPolicy.canInsert(userAccess.role(), tableName)) {
            throw new AccessDeniedException("You do not have permission to create records in this table");
        }
    }

    private void checkUpdateAccess(String tableName) {
        UserAccess userAccess = userAccessService.getCurrentUserAccess();

        if (!tableAccessPolicy.canUpdate(userAccess.role(), tableName)) {
            throw new AccessDeniedException("You do not have permission to update records in this table");
        }
    }

    private void checkDeleteAccess(String tableName) {
        UserAccess userAccess = userAccessService.getCurrentUserAccess();

        if (!tableAccessPolicy.canDelete(userAccess.role(), tableName)) {
            throw new AccessDeniedException("You do not have permission to delete records in this table");
        }
    }

    private List<TableAttribute> getAttributes(String tableName) {
        Map<String, Object> table = tableRepository.getTableMetadata(tableName);

        if (table == null) {
            throw new EntityNotFoundException("Table does not exist");
        }

        return tableRepository.getTableAttributes(tableName)
                .stream()
                .map(this::mapAttribute)
                .toList();
    }

    private String determineTableType(String tableName) throws BadRequestException {
        var tableInfo = getTableInfo(tableName);

        if (tableInfo.primaryKey().size() > 1) {
            return "DIRECTORY";
        }

        var attributes = getAttributes(tableName);

        if (attributes.size() != 2) {
            return "TABLE";
        }

        TableAttribute idAttribute = attributes.getFirst();
        TableAttribute nameAttribute = attributes.getLast();

        boolean isDirectory = List.of("id", "name").equals(
                attributes.stream()
                        .map(TableAttribute::attributeName)
                        .toList())
                && "integer".equals(idAttribute.attributeType())
                && idAttribute.defaultValue() != null
                && idAttribute.defaultValue().startsWith("nextval(")
                && (nameAttribute.attributeType().startsWith("character varying")
                || nameAttribute.attributeType().equals("text"));

        return isDirectory ? "DIRECTORY" : "TABLE";
    }

    private TableAttribute mapAttribute(Map<String, Object> row) {
        String typeName = (String) row.get("type_name");
        String typeCategory = (String) row.get("type_category");

        List<String> enumValues = parseEnumValues(
                (String) row.get("enum_values")
        );

        ReferenceTable referenceTable = null;

        String referenceTableName = (String) row.get("reference_table_name");
        var columnName = (String) row.get("reference_column_name");
        var displayColumnName = (String) row.get("display_column_name");

        if (referenceTableName != null) {
            referenceTable = new ReferenceTable(
                    referenceTableName,
                    columnName,
                    displayColumnName
            );
        }

        return new TableAttribute(
                (String) row.get("attribute_name"),
                (String) row.get("display_name"),
                (String) row.get("attribute_type"),
                determineEditorType(
                        typeName,
                        typeCategory,
                        enumValues,
                        referenceTable
                ),
                (String) row.get("default_value"),
                determineFlags(row),
                enumValues,
                referenceTable
        );
    }

    private String determineEditorType(
            String typeName,
            String typeCategory,
            List<String> enumValues,
            ReferenceTable referenceTable
    ) {
        if (referenceTable != null) {
            return "REFERENCE";
        }

        if (!enumValues.isEmpty()) {
            return "SELECT";
        }

        if ("N".equals(typeCategory)) {
            return "NUMBER";
        }

        return switch (typeName) {
            case "bool" -> "BOOLEAN";
            case "date" -> "DATE";

            case "timestamp",
                 "timestamptz",
                 "time",
                 "timetz" -> "DATETIME";

            default -> "TEXT";
        };
    }

    private List<String> determineFlags(Map<String, Object> row) {
        List<String> flags = new ArrayList<>();

        if (Boolean.TRUE.equals(row.get("not_null"))) {
            flags.add("NOT_NULL");
        }

        if (Boolean.TRUE.equals(row.get("primary_key"))) {
            flags.add("PRIMARY_KEY");
        }

        if (Boolean.TRUE.equals(row.get("unique_column"))) {
            flags.add("UNIQUE");
        }

        if (Boolean.TRUE.equals(row.get("generated"))) {
            flags.add("GENERATED");
        }

        return flags;
    }

    private List<String> parseEnumValues(String json) {
        if (json == null || json.isBlank()) {
            return List.of();
        }

        try {
            return objectMapper.readValue(json, new TypeReference<>() {
            });
        } catch (JacksonException exception) {
            throw new IllegalStateException(
                    "Failed to parse enum values",
                    exception
            );
        }
    }
}
