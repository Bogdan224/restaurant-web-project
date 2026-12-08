package com.example.restaurantapi.dto.table;

import java.util.Map;

public record UpdateTableRowRequest(Map<String, Object> primaryKey, Map<String, Object> values) {
}