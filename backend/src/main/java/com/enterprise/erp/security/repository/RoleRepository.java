package com.enterprise.erp.security.repository;

import com.enterprise.erp.security.model.Role;
import com.enterprise.erp.security.model.RoleName;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface RoleRepository extends JpaRepository<Role, Long> {
    Optional<Role> findByName(RoleName name);
}
