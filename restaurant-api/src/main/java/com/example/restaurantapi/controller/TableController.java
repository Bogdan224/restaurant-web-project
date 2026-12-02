package com.example.restaurantapi.controller;

import com.example.restaurantapi.dto.table.TableInfoResponse;
import com.example.restaurantapi.dto.table.TableRowsResponse;
import com.example.restaurantapi.service.TableService;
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
    public ResponseEntity<List<TableInfoResponse>> getTables() {
        return ResponseEntity.ok(tableService.getTables());
    }

    @GetMapping("/{tableName}/rows")
    public ResponseEntity<TableRowsResponse> getTableRows(@PathVariable String tableName,
                                                          @RequestParam(defaultValue = "20") int limit,
                                                          @RequestParam(defaultValue = "0") int offset) {
        return ResponseEntity.ok(tableService.getTableRows(tableName, limit, offset));
    }

    @PostMapping("/{tableName}/rows")
    public ResponseEntity<Map<String, Object>> insertTableRow(@PathVariable String tableName,
                                                               @RequestBody Map<String, Object> row) {
        return ResponseEntity.ok(tableService.insertTableRow(tableName, row));
    }

    @PutMapping("/{tableName}/rows/{id}")
    public ResponseEntity<Map<String, Object>> updateTableRow(@PathVariable String tableName,
                                                               @PathVariable Integer id,
                                                               @RequestBody Map<String, Object> row) {
        return ResponseEntity.ok(tableService.updateTableRow(tableName, id, row));
    }

    @DeleteMapping("/{tableName}/rows/{id}")
    public ResponseEntity<Void> deleteTableRow(@PathVariable String tableName,
                                               @PathVariable Integer id) {
        tableService.deleteTableRow(tableName, id);

        return ResponseEntity.noContent().build();
    }
}
