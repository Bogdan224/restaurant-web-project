package com.example.restaurantapi.repository;

import com.example.restaurantapi.dto.report.ReportQueryDTO;
import com.example.restaurantapi.dto.report.ReportResultDTO;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.ResultSetMetaData;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Repository
public class ReportRepository {
    private static final int MAX_ROWS = 1000;
    private static final int QUERY_TIMEOUT_SECONDS = 10;

    private final JdbcTemplate jdbcTemplate;

    public ReportRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public List<ReportQueryDTO> getReportQueries() {
        return List.of(
                new ReportQueryDTO(
                        "revenue",
                        "Выручка ресторанов",
                        "Отчёт о выручке по ресторанам",
                        """
                                SELECT
                                    r.id AS restaurant_id,
                                    r.name AS restaurant_name,
                                    SUM(rv.amount) AS total_revenue,
                                    COUNT(rv.id) AS receipt_count
                                FROM revenue rv
                                JOIN restaurant r
                                    ON r.id = rv.id_restaurant
                                GROUP BY r.id, r.name
                                ORDER BY r.name
                                """
                ),

                new ReportQueryDTO(
                        "orders",
                        "Заказы ресторанов",
                        "Информация о заказах и стоимости заказанных товаров",
                        """
                                WITH storage_prices AS (
                                    SELECT
                                        id_product,
                                        id_storage,
                                        SUM(count * price) / NULLIF(SUM(count), 0) AS average_price
                                    FROM storaged_product
                                    GROUP BY id_product, id_storage
                                )
                                SELECT
                                    ro.id AS order_id,
                                    ro.order_date,
                                    r.id AS restaurant_id,
                                    r.name AS restaurant_name,
                                    s.id AS storage_id,
                                    s.name AS storage_name,
                                    p.id AS product_id,
                                    p.name AS product_name,
                                    op.count AS quantity,
                                    ROUND(sp.average_price, 2) AS unit_price,
                                    ROUND(op.count * sp.average_price, 2) AS total_price
                                FROM restaurant_order ro
                                JOIN restaurant r
                                    ON r.id = ro.id_restaurant
                                JOIN storage s
                                    ON s.id = ro.id_storage
                                JOIN ordered_product op
                                    ON op.id_order = ro.id
                                JOIN product p
                                    ON p.id = op.id_product
                                LEFT JOIN storage_prices sp
                                    ON sp.id_product = op.id_product
                                    AND sp.id_storage = ro.id_storage
                                ORDER BY
                                    ro.order_date DESC,
                                    ro.id DESC,
                                    p.name
                                """
                ),

                new ReportQueryDTO(
                        "employees",
                        "Сотрудники",
                        "Информация о сотрудниках и их текущих должностях",
                        """
                                SELECT
                                    e.id AS employee_id,
                                    r.id AS restaurant_id,
                                    r.name AS restaurant_name,
                                    e.name,
                                    e.surname,
                                    e.patronymic,
                                    e.employee_sex,
                                    e.birthdate,
                                    e.experience,
                                    su.name AS structural_unit,
                                    profession_ref.name AS profession,
                                    post_ref.name AS post,
                                    specialization_ref.name AS specialization,
                                    qualification_ref.name AS qualification,
                                    workplace_ref.name AS workplace,
                                    erb.admission_date
                                FROM employee e
                                JOIN restaurant r
                                    ON r.id = e.id_restaurant
                                LEFT JOIN LATERAL (
                                    SELECT *
                                    FROM employment_record_book record
                                    WHERE record.id_employee = e.id
                                      AND record.dismissal_date IS NULL
                                    ORDER BY
                                        record.transfer_date DESC NULLS LAST,
                                        record.admission_date DESC NULLS LAST,
                                        record.id DESC
                                    LIMIT 1
                                ) erb ON TRUE
                                LEFT JOIN structural_unit su
                                    ON su.id = erb.id_structural_unit
                                LEFT JOIN profession profession_ref
                                    ON profession_ref.id = erb.id_profession
                                LEFT JOIN post post_ref
                                    ON post_ref.id = erb.id_post
                                LEFT JOIN specialization specialization_ref
                                    ON specialization_ref.id = erb.id_specialization
                                LEFT JOIN qualification qualification_ref
                                    ON qualification_ref.id = erb.id_qualification
                                LEFT JOIN workplace workplace_ref
                                    ON workplace_ref.id = erb.id_workplace
                                ORDER BY
                                    r.name,
                                    e.surname,
                                    e.name,
                                    e.patronymic
                                """
                )
        );
    }

    public ReportResultDTO executeQuery(String sql) {
        return jdbcTemplate.query(
                connection -> {
                    var statement = connection.prepareStatement(sql);
                    statement.setMaxRows(MAX_ROWS);
                    statement.setQueryTimeout(QUERY_TIMEOUT_SECONDS);
                    return statement;
                },
                rs -> {
                    ResultSetMetaData metadata = rs.getMetaData();
                    int columnCount = metadata.getColumnCount();

                    List<String> columns = new ArrayList<>();
                    List<Map<String, Object>> rows = new ArrayList<>();

                    // Read column names and handle duplicate labels.
                    for (int i = 1; i <= columnCount; i++) {
                        String columnName = metadata.getColumnLabel(i);
                        String uniqueName = columnName;
                        int suffix = 2;

                        while (columns.contains(uniqueName)) {
                            uniqueName = columnName + "_" + suffix++;
                        }

                        columns.add(uniqueName);
                    }

                    // Read query results.
                    while (rs.next()) {
                        Map<String, Object> row = new LinkedHashMap<>();

                        for (int i = 1; i <= columnCount; i++) {
                            row.put(columns.get(i - 1), rs.getObject(i));
                        }

                        rows.add(row);
                    }

                    return new ReportResultDTO(
                            columns,
                            rows,
                            rows.size()
                    );
                }
        );
    }

}
