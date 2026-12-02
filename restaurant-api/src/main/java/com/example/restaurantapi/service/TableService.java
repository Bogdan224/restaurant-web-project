package com.example.restaurantapi.service;

import com.example.restaurantapi.dto.table.TableInfoResponse;
import com.example.restaurantapi.dto.table.TableRowsResponse;
import com.example.restaurantapi.repository.DynamicTableRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

@Service
public class TableService {
    private final DynamicTableRepository dynamicTableRepository;

    public TableService(DynamicTableRepository dynamicTableRepository) {
        this.dynamicTableRepository = dynamicTableRepository;
    }

    @Transactional(readOnly = true)
    public List<TableInfoResponse> getTables() {
        return dynamicTableRepository.getTables();
    }

    @Transactional(readOnly = true)
    public TableRowsResponse getTableRows(String tableName, int limit, int offset) {
        return dynamicTableRepository.getTableRows(tableName, limit, offset);
    }

    @Transactional
    public Map<String, Object> insertTableRow(String tableName, Map<String, Object> row) {
        if (row == null || row.isEmpty()) {
            throw new IllegalArgumentException("Data must not be empty");
        }

        return dynamicTableRepository.insertTableRow(tableName, row);
    }

    @Transactional
    public Map<String, Object> updateTableRow(String tableName, int id, Map<String, Object> row) {
        if (row == null || row.isEmpty()) {
            throw new IllegalArgumentException("Data must not be empty");
        }

        return dynamicTableRepository.updateTableRow(tableName, id, row);
    }

    @Transactional
    public void deleteTableRow(String tableName, int id) {
        dynamicTableRepository.deleteTableRow(tableName, id);
    }
}
