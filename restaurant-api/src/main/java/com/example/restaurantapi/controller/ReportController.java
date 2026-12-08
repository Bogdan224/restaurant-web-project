package com.example.restaurantapi.controller;

import com.example.restaurantapi.dto.report.ExecuteReportRequest;
import com.example.restaurantapi.dto.report.ReportQueryDTO;
import com.example.restaurantapi.dto.report.ReportResultDTO;
import com.example.restaurantapi.service.ReportService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/reports")
public class ReportController {

    private final ReportService reportService;

    public ReportController(ReportService reportService) {
        this.reportService = reportService;
    }

    @GetMapping("/queries")
    public ResponseEntity<List<ReportQueryDTO>> getReportQueries() {
        return ResponseEntity.ok(reportService.getReportQueries());
    }

    @PostMapping("/execute")
    public ResponseEntity<ReportResultDTO> executeQuery(@RequestBody ExecuteReportRequest request) {
        return ResponseEntity.ok(reportService.executeQuery(request.sql()));
    }
}
