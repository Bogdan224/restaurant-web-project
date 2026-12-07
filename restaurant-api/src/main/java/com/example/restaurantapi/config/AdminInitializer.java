
package com.example.restaurantapi.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Objects;

@Component
public class AdminInitializer implements CommandLineRunner {

    private static final String ADMIN_ROLE = "NETWORK_OWNER";

    private final JdbcTemplate jdbcTemplate;
    private final PasswordEncoder passwordEncoder;
    private final String username;
    private final String password;

    public AdminInitializer(
            JdbcTemplate jdbcTemplate,
            PasswordEncoder passwordEncoder,
            @Value("${app.admin.username:admin}") String username,
            @Value("${app.admin.password}") String password
    ) {
        this.jdbcTemplate = jdbcTemplate;
        this.passwordEncoder = passwordEncoder;
        this.username = username;
        this.password = password;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (username.isBlank() || password.isBlank()) {
            throw new IllegalStateException("Admin username and password must not be blank");
        }

        int roleId = getOrCreateAdminRole();
        int userId = getOrCreateAdminUser();
        assignAdminRole(userId, roleId);
    }

    private int getOrCreateAdminRole() {
        jdbcTemplate.update("""
                INSERT INTO api.roles (name)
                VALUES (?)
                ON CONFLICT (name) DO NOTHING
                """, ADMIN_ROLE);

        return Objects.requireNonNull(
                jdbcTemplate.queryForObject(
                        "SELECT id FROM api.roles WHERE name = ?",
                        Integer.class,
                        ADMIN_ROLE
                )
        );
    }

    private int getOrCreateAdminUser() {
        List<Integer> userIds = jdbcTemplate.query(
                "SELECT id FROM api.users WHERE username = ?",
                (resultSet, rowNum) -> resultSet.getInt("id"),
                username
        );

        if (!userIds.isEmpty()) {
            return userIds.getFirst();
        }

        String encodedPassword = passwordEncoder.encode(password);

        return Objects.requireNonNull(
                jdbcTemplate.queryForObject("""
                        INSERT INTO api.users (username, password, enabled)
                        VALUES (?, ?, TRUE)
                        RETURNING id
                        """,
                        Integer.class,
                        username,
                        encodedPassword
                )
        );
    }

    private void assignAdminRole(int userId, int roleId) {
        List<Integer> assignedRoles = jdbcTemplate.query(
                """
                SELECT id_roles
                FROM api.user_roles
                WHERE id_user = ?
                """,
                (resultSet, rowNum) -> resultSet.getInt("id_roles"),
                userId
        );

        if (assignedRoles.isEmpty()) {
            jdbcTemplate.update("""
                    INSERT INTO api.user_roles (id_user, id_roles)
                    VALUES (?, ?)
                    """, userId, roleId);

            return;
        }

        if (!assignedRoles.contains(roleId)) {
            throw new IllegalStateException(
                    "Admin user already has a different role"
            );
        }
    }
}
