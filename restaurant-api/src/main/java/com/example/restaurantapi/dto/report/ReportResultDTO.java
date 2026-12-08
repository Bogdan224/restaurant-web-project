package com.example.restaurantapi.dto.report;

import java.util.List;
import java.util.Map;

public record ReportResultDTO(
        List<String> columns,
        List<Map<String, Object>> rows,
        int totalCount
) {}