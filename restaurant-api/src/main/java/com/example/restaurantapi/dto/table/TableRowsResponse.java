package com.example.restaurantapi.dto.table;

import java.util.List;
import java.util.Map;

public record TableRowsResponse(Long totalCount, List<Map<String, Object>> rows) {
}
