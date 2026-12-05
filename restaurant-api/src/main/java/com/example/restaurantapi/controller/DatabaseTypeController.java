package com.example.restaurantapi.controller;

import com.example.restaurantapi.dto.type.DatabaseTypeResponse;
import com.example.restaurantapi.service.DatabaseTypeService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RequestMapping("/api/types")
@RestController
public class DatabaseTypeController {
    private final DatabaseTypeService databaseTypeService;

    public DatabaseTypeController(DatabaseTypeService databaseTypeService) {
        this.databaseTypeService = databaseTypeService;
    }

    @GetMapping("/{typeName}")
    public ResponseEntity<DatabaseTypeResponse> tryGetDatabaseType(@PathVariable String typeName) {
        return ResponseEntity.ok(databaseTypeService.tryGetDatabaseType(typeName));
    }
}
