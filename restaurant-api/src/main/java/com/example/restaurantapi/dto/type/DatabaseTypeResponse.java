package com.example.restaurantapi.dto.type;

import java.util.List;

public record DatabaseTypeResponse(String typeName, boolean isEnum, List<String> values) {
}
