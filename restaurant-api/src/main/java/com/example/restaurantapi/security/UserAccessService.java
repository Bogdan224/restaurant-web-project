
package com.example.restaurantapi.security;

import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserAccessService {

    private final JdbcTemplate jdbcTemplate;

    public UserAccessService(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Transactional(readOnly = true)
    public UserAccess getCurrentUserAccess() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || "anonymousUser".equals(authentication.getPrincipal())) {
            throw new AccessDeniedException("User is not authenticated");
        }

        String username = authentication.getName();

        String sql = """
                SELECT
                    u.id AS user_id,
                    u.username,
                    r.name AS role,
                    ua.id_restaurant AS restaurant_id,
                    ua.id_structural_unit AS structural_unit_id
                FROM api.users u
                JOIN api.user_roles ur
                    ON ur.id_user = u.id
                JOIN api.roles r
                    ON r.id = ur.id_roles
                LEFT JOIN api.user_access ua
                    ON ua.id_user = u.id
                WHERE u.username = ?
                    AND u.enabled = TRUE
                """;

        UserAccess userAccess;

        try {
            userAccess = jdbcTemplate.queryForObject(
                    sql,
                    (rs, rowNum) -> new UserAccess(
                            rs.getInt("user_id"),
                            rs.getString("username"),
                            rs.getString("role"),
                            rs.getObject("restaurant_id", Integer.class),
                            rs.getObject("structural_unit_id", Integer.class)
                    ),
                    username
            );
        } catch (EmptyResultDataAccessException exception) {
            throw new AccessDeniedException("User access information not found");
        }

        if (userAccess == null) {
            throw new AccessDeniedException("User access information not found");
        }

        if (!userAccess.isNetworkOwner() && userAccess.restaurantId() == null) {
            throw new AccessDeniedException("User does not have an assigned restaurant");
        }

        return userAccess;
    }
}
