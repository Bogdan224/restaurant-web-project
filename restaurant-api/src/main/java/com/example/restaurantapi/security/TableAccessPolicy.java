
package com.example.restaurantapi.security;

import org.springframework.stereotype.Component;

import java.util.Locale;
import java.util.Map;
import java.util.Set;

@Component
public class TableAccessPolicy {

    private static final String NETWORK_OWNER = "NETWORK_OWNER";

    private static final Set<String> COMMON_REFERENCE_TABLES = Set.of(
            "bank",
            "city",
            "street",
            "measurement_unit",
            "post",
            "profession",
            "qualification",
            "specialization"
    );

    private static final Map<String, Set<String>> TABLE_ACCESS = Map.ofEntries(

            Map.entry("restaurant", roles(
                    NETWORK_OWNER,
                    "RESTAURANT_DIRECTOR"
            )),

            Map.entry("structural_unit", roles(
                    NETWORK_OWNER,
                    "RESTAURANT_DIRECTOR",
                    "DEPARTMENT_MANAGER"
            )),

            Map.entry("workplace", roles(
                    NETWORK_OWNER,
                    "RESTAURANT_DIRECTOR",
                    "DEPARTMENT_MANAGER"
            )),

            Map.entry("employee", roles(
                    NETWORK_OWNER,
                    "RESTAURANT_DIRECTOR",
                    "ACCOUNTANT"
            )),

            Map.entry("employment_record_book", roles(
                    NETWORK_OWNER,
                    "RESTAURANT_DIRECTOR",
                    "ACCOUNTANT"
            )),

            Map.entry("dish", roles(
                    NETWORK_OWNER,
                    "RESTAURANT_DIRECTOR",
                    "CHEF"
            )),

            Map.entry("recipe", roles(
                    NETWORK_OWNER,
                    "RESTAURANT_DIRECTOR",
                    "CHEF"
            )),

            Map.entry("assortment", roles(
                    NETWORK_OWNER,
                    "RESTAURANT_DIRECTOR",
                    "CHEF"
            )),

            Map.entry("product", roles(
                    NETWORK_OWNER,
                    "RESTAURANT_DIRECTOR",
                    "WAREHOUSE_MANAGER",
                    "PROCUREMENT_MANAGER"
            )),

            Map.entry("provider", roles(
                    NETWORK_OWNER,
                    "RESTAURANT_DIRECTOR",
                    "PROCUREMENT_MANAGER"
            )),

            Map.entry("delivery", roles(
                    NETWORK_OWNER,
                    "RESTAURANT_DIRECTOR",
                    "PROCUREMENT_MANAGER"
            )),

            Map.entry("delivered_product", roles(
                    NETWORK_OWNER,
                    "RESTAURANT_DIRECTOR",
                    "PROCUREMENT_MANAGER"
            )),

            Map.entry("storage", roles(
                    NETWORK_OWNER,
                    "RESTAURANT_DIRECTOR",
                    "WAREHOUSE_MANAGER",
                    "KITCHEN_MANAGER"
            )),

            Map.entry("storaged_product", roles(
                    NETWORK_OWNER,
                    "RESTAURANT_DIRECTOR",
                    "WAREHOUSE_MANAGER",
                    "KITCHEN_MANAGER"
            )),

            Map.entry("restaurant_order", roles(
                    NETWORK_OWNER,
                    "RESTAURANT_DIRECTOR"
            )),

            Map.entry("ordered_product", roles(
                    NETWORK_OWNER,
                    "RESTAURANT_DIRECTOR"
            )),

            Map.entry("revenue", roles(
                    NETWORK_OWNER,
                    "RESTAURANT_DIRECTOR"
            ))
    );

    private static final Set<String> KNOWN_ROLES = Set.of(
            NETWORK_OWNER,
            "RESTAURANT_DIRECTOR",
            "DEPARTMENT_MANAGER",
            "KITCHEN_MANAGER",
            "BAR_MANAGER",
            "WAREHOUSE_MANAGER",
            "CHEF",
            "CALCULATOR",
            "PROCUREMENT_MANAGER",
            "ACCOUNTANT"
    );

    private static final Set<String> ALL_TABLES = createAllTables();

    public boolean canRead(String role, String tableName) {
        String normalizedRole = normalizeRole(role);
        String normalizedTable = normalizeTableName(tableName);

        if (!isKnownRole(normalizedRole) || !ALL_TABLES.contains(normalizedTable)) {
            return false;
        }

        return COMMON_REFERENCE_TABLES.contains(normalizedTable)
                || hasTableAccess(normalizedRole, normalizedTable);
    }

    public boolean canInsert(String role, String tableName) {
        return canModify(role, tableName);
    }

    public boolean canUpdate(String role, String tableName) {
        return canModify(role, tableName);
    }

    public boolean canDelete(String role, String tableName) {
        return canModify(role, tableName);
    }

    private boolean canModify(String role, String tableName) {
        String normalizedRole = normalizeRole(role);
        String normalizedTable = normalizeTableName(tableName);

        if (!isKnownRole(normalizedRole) || !ALL_TABLES.contains(normalizedTable)) {
            return false;
        }

        if (COMMON_REFERENCE_TABLES.contains(normalizedTable)) {
            return NETWORK_OWNER.equals(normalizedRole);
        }

        return hasTableAccess(normalizedRole, normalizedTable);
    }

    private boolean hasTableAccess(String role, String tableName) {
        Set<String> allowedRoles = TABLE_ACCESS.get(tableName);

        return allowedRoles != null && allowedRoles.contains(role);
    }

    private boolean isKnownRole(String role) {
        return role != null && KNOWN_ROLES.contains(role);
    }

    private String normalizeRole(String role) {
        if (role == null) {
            return null;
        }

        String normalized = role.trim().toUpperCase(Locale.ROOT);

        if (normalized.startsWith("ROLE_")) {
            normalized = normalized.substring(5);
        }

        return normalized;
    }

    private String normalizeTableName(String tableName) {
        if (tableName == null) {
            return "";
        }

        return tableName.trim().toLowerCase(Locale.ROOT);
    }

    private static Set<String> roles(String... roles) {
        return Set.of(roles);
    }

    private static Set<String> createAllTables() {
        var tables = new java.util.HashSet<>(COMMON_REFERENCE_TABLES);
        tables.addAll(TABLE_ACCESS.keySet());

        return Set.copyOf(tables);
    }
}
