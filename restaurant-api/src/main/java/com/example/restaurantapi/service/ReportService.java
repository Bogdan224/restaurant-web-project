
package com.example.restaurantapi.service;

import com.example.restaurantapi.dto.report.ReportQueryDTO;
import com.example.restaurantapi.dto.report.ReportResultDTO;
import com.example.restaurantapi.repository.ReportRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Locale;

@Service
@Transactional(readOnly = true)
public class ReportService {

    private static final int MAX_SQL_LENGTH = 20_000;

    private final ReportRepository reportRepository;

    public ReportService(ReportRepository reportRepository) {
        this.reportRepository = reportRepository;
    }

    public List<ReportQueryDTO> getReportQueries() {
        return reportRepository.getReportQueries();
    }

    public ReportResultDTO executeQuery(String sql) {
        validateSql(sql);

        return reportRepository.executeQuery(sql);
    }

    private void validateSql(String sql) {
        if (sql == null || sql.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "SQL query must not be empty"
            );
        }

        if (sql.length() > MAX_SQL_LENGTH) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "SQL query is too long"
            );
        }

        String firstKeyword = getFirstKeyword(sql);

        if (!"SELECT".equals(firstKeyword) && !"WITH".equals(firstKeyword)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only SELECT and read-only WITH queries are allowed"
            );
        }

        if (containsMultipleStatements(sql)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Multiple SQL statements are not allowed"
            );
        }
    }

    private String getFirstKeyword(String sql) {
        int index = skipWhitespaceAndComments(sql, 0);
        int start = index;

        while (index < sql.length() && Character.isLetter(sql.charAt(index))) {
            index++;
        }

        if (start == index) {
            return "";
        }

        return sql.substring(start, index).toUpperCase(Locale.ROOT);
    }

    private int skipWhitespaceAndComments(String sql, int index) {
        while (index < sql.length()) {
            if (Character.isWhitespace(sql.charAt(index))) {
                index++;
                continue;
            }

            if (sql.startsWith("--", index)) {
                index += 2;

                while (index < sql.length() && sql.charAt(index) != '\n') {
                    index++;
                }

                continue;
            }

            if (sql.startsWith("/*", index)) {
                index += 2;
                int commentDepth = 1;

                while (index < sql.length() && commentDepth > 0) {
                    if (sql.startsWith("/*", index)) {
                        commentDepth++;
                        index += 2;
                    } else if (sql.startsWith("*/", index)) {
                        commentDepth--;
                        index += 2;
                    } else {
                        index++;
                    }
                }

                continue;
            }

            break;
        }

        return index;
    }

    private boolean containsMultipleStatements(String sql) {
        boolean insideSingleQuotes = false;
        boolean insideDoubleQuotes = false;
        boolean insideLineComment = false;
        int blockCommentDepth = 0;

        for (int i = 0; i < sql.length(); i++) {
            char current = sql.charAt(i);
            char next = i + 1 < sql.length() ? sql.charAt(i + 1) : '\0';

            if (insideLineComment) {
                if (current == '\n') {
                    insideLineComment = false;
                }
                continue;
            }

            if (blockCommentDepth > 0) {
                if (current == '/' && next == '*') {
                    blockCommentDepth++;
                    i++;
                } else if (current == '*' && next == '/') {
                    blockCommentDepth--;
                    i++;
                }
                continue;
            }

            if (insideSingleQuotes) {
                if (current == '\'' && next == '\'') {
                    i++;
                } else if (current == '\'') {
                    insideSingleQuotes = false;
                }
                continue;
            }

            if (insideDoubleQuotes) {
                if (current == '"' && next == '"') {
                    i++;
                } else if (current == '"') {
                    insideDoubleQuotes = false;
                }
                continue;
            }

            if (current == '-' && next == '-') {
                insideLineComment = true;
                i++;
            } else if (current == '/' && next == '*') {
                blockCommentDepth++;
                i++;
            } else if (current == '\'') {
                insideSingleQuotes = true;
            } else if (current == '"') {
                insideDoubleQuotes = true;
            } else if (current == ';') {
                String remaining = sql.substring(i + 1);

                if (!remaining.isBlank() && !containsOnlyComments(remaining)) {
                    return true;
                }
            }
        }

        return false;
    }

    private boolean containsOnlyComments(String sql) {
        return skipWhitespaceAndComments(sql, 0) >= sql.length();
    }
}
