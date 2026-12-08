package com.example.restaurantapi.controller;

import com.example.restaurantapi.dto.table.TableInfoResponse;
import com.example.restaurantapi.dto.table.TableListItem;
import com.example.restaurantapi.dto.table.TableRowsResponse;
import com.example.restaurantapi.dto.table.UpdateTableRowRequest;
import com.example.restaurantapi.service.TableService;
import org.apache.coyote.BadRequestException;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/tables")
public class TableController {
    private final TableService tableService;

    public TableController(TableService tableService) {
        this.tableService = tableService;
    }

    @GetMapping
    public ResponseEntity<List<TableListItem>> getTables() {
        return ResponseEntity.ok(tableService.getTables());
    }

    @GetMapping("/{tableName}/info")
    public ResponseEntity<TableInfoResponse> getTableInfo(@PathVariable String tableName) throws BadRequestException {
        return ResponseEntity.ok(tableService.getTableInfo(tableName));
    }

    @GetMapping("/{tableName}/rows")
    public ResponseEntity<TableRowsResponse> getTableRows(@PathVariable String tableName,
                                                          @RequestParam(defaultValue = "20") int limit,
                                                          @RequestParam(defaultValue = "0") int offset,
                                                          @RequestParam(required = false) String columnName,
                                                          @RequestParam(required = false) String direction)
            throws BadRequestException {
        return ResponseEntity.ok(tableService.getTableRows(tableName, limit, offset, columnName, direction));
    }

    @PostMapping("/{tableName}/rows")
    public ResponseEntity<Map<String, Object>> insertTableRow(@PathVariable String tableName,
                                                              @RequestBody Map<String, Object> row) {
        return ResponseEntity.ok(tableService.insertTableRow(tableName, row));
    }

    @PutMapping("/{tableName}/rows/")
    public ResponseEntity<Map<String, Object>> updateTableRow(@PathVariable String tableName,
                                                              @RequestBody UpdateTableRowRequest updateTableRowRequest) {
        return ResponseEntity.ok(tableService.updateTableRow(
                tableName,
                updateTableRowRequest.primaryKey(),
                updateTableRowRequest.values())
        );
    }

    @DeleteMapping("/{tableName}/rows/")
    public ResponseEntity<Void> deleteTableRow(@PathVariable String tableName,
                                               @RequestBody Map<String, Object> primaryKey) {
        tableService.deleteTableRow(tableName, primaryKey);

        return ResponseEntity.noContent().build();
    }
}
