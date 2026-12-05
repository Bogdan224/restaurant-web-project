package com.example.restaurantapi.service;

import com.example.restaurantapi.dto.table.TableInfoResponse;
import com.example.restaurantapi.dto.table.TableRowsResponse;
import com.example.restaurantapi.repository.TableRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

@Service
public class TableService {
    private final TableRepository tableRepository;

    public TableService(TableRepository tableRepository) {
        this.tableRepository = tableRepository;
    }

    @Transactional(readOnly = true)
    public List<TableInfoResponse> getTables() {
        return tableRepository.getTables();
    }

    @Transactional(readOnly = true)
    public TableRowsResponse getTableRows(String tableName, int limit, int offset) {
        return tableRepository.getTableRows(tableName, limit, offset);
    }

    @Transactional
    public Map<String, Object> insertTableRow(String tableName, Map<String, Object> row) {
        if (row == null || row.isEmpty()) {
            throw new IllegalArgumentException("Data must not be empty");
        }

        return tableRepository.insertTableRow(tableName, row);
    }

    @Transactional
    public Map<String, Object> updateTableRow(String tableName, int id, Map<String, Object> row) {
        if (row == null || row.isEmpty()) {
            throw new IllegalArgumentException("Data must not be empty");
        }

        return tableRepository.updateTableRow(tableName, id, row);
    }

    @Transactional
    public void deleteTableRow(String tableName, int id) {
        tableRepository.deleteTableRow(tableName, id);
    }
}
