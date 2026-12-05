package com.example.restaurantapi.service;

import com.example.restaurantapi.dto.type.DatabaseTypeResponse;
import com.example.restaurantapi.repository.DatabaseTypeRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DatabaseTypeService {
    private final DatabaseTypeRepository databaseTypeRepository;

    public DatabaseTypeService(DatabaseTypeRepository databaseTypeRepository) {
        this.databaseTypeRepository = databaseTypeRepository;
    }

    @Transactional(readOnly = true)
    public DatabaseTypeResponse tryGetDatabaseType(String typeName) {
        return databaseTypeRepository.tryGetDatabaseType(typeName);
    }

}
