package com.enterprise.erp.security.controller;

import com.enterprise.erp.common.dto.PageResponse;
import com.enterprise.erp.common.exception.BusinessException;
import com.enterprise.erp.common.exception.ResourceNotFoundException;
import com.enterprise.erp.security.dto.CreateUserRequest;
import com.enterprise.erp.security.dto.UpdateUserRolesRequest;
import com.enterprise.erp.security.dto.UserSummaryDto;
import com.enterprise.erp.security.model.Role;
import com.enterprise.erp.security.model.RoleName;
import com.enterprise.erp.security.model.User;
import com.enterprise.erp.security.repository.RoleRepository;
import com.enterprise.erp.security.repository.UserRepository;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@RestController
@RequestMapping("/api/admin/users")
@PreAuthorize("hasRole('ADMIN')")
public class UserAdminController {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;

    public UserAdminController(
            UserRepository userRepository,
            RoleRepository roleRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @GetMapping
    public PageResponse<UserSummaryDto> listUsers(
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        String normalized = (q == null || q.isBlank()) ? null : q.trim();
        Page<UserSummaryDto> result = userRepository
                .search(normalized, PageRequest.of(page, Math.min(size, 100), Sort.by("username").ascending()))
                .map(AuthController::toSummary);
        return PageResponse.from(result);
    }

    @GetMapping("/roles")
    public List<String> listRoles() {
        return Arrays.stream(RoleName.values()).map(Enum::name).toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public UserSummaryDto createUser(@Valid @RequestBody CreateUserRequest request) {
        if (userRepository.existsByUsername(request.username().trim())) {
            throw new BusinessException("Username is already taken.");
        }
        if (userRepository.existsByEmail(request.email().trim())) {
            throw new BusinessException("Email is already registered.");
        }
        User user = new User();
        user.setUsername(request.username().trim());
        user.setEmail(request.email().trim());
        user.setFullName(request.fullName().trim());
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setActive(true);
        user.setRoles(resolveRoles(request.roles()));
        return AuthController.toSummary(userRepository.save(user));
    }

    @PatchMapping("/{id}/roles")
    @Transactional
    public UserSummaryDto updateUserRoles(@PathVariable Long id, @Valid @RequestBody UpdateUserRolesRequest request) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + id));
        user.setRoles(resolveRoles(request.roles()));
        if (request.active() != null) {
            user.setActive(request.active());
        }
        return AuthController.toSummary(userRepository.save(user));
    }

    private Set<Role> resolveRoles(Set<String> names) {
        Set<Role> resolved = new HashSet<>();
        for (String raw : names) {
            String normalized = raw.startsWith("ROLE_") ? raw : "ROLE_" + raw;
            RoleName roleName;
            try {
                roleName = RoleName.valueOf(normalized.toUpperCase());
            } catch (IllegalArgumentException ex) {
                throw new BusinessException("Invalid role: " + raw);
            }
            Role role = roleRepository.findByName(roleName)
                    .orElseThrow(() -> new ResourceNotFoundException("Role not configured: " + roleName));
            resolved.add(role);
        }
        return resolved;
    }
}
