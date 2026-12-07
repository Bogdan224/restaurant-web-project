package com.example.restaurantapi.security;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.jspecify.annotations.NullMarked;

@Service
@NullMarked
public class CustomUserDetailsService implements UserDetailsService {

    private final JdbcTemplate jdbcTemplate;

    public CustomUserDetailsService(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        String sql = """
                SELECT
                    u.username,
                    u.password,
                    u.enabled,
                    r.name AS role_name
                FROM api.users u
                JOIN api.user_roles ur
                    ON ur.id_user = u.id
                JOIN api.roles r
                    ON r.id = ur.id_roles
                WHERE u.username = ?
                """;

        return jdbcTemplate.query(sql, resultSet -> {
            if (!resultSet.next()) {
                throw new UsernameNotFoundException("User not found: " + username);
            }

            String dbUsername = resultSet.getString("username");
            String password = resultSet.getString("password");
            boolean enabled = resultSet.getBoolean("enabled");
            String role = resultSet.getString("role_name");

            return User.withUsername(dbUsername)
                    .password(password)
                    .authorities("ROLE_" + role)
                    .disabled(!enabled)
                    .build();
        }, username);
    }
}
