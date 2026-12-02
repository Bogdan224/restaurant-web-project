package com.example.restaurantapi.dto.table;

import java.util.List;

public record TableInfoResponse(Integer tableId, String tableName, String tableDescription, List<TableAttribute> attributes) {

}
