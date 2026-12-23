package com.enterprise.erp.employee.dto;

import com.enterprise.erp.employee.model.EmployeeStatus;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;

public class EmployeeDtos {

    public record DepartmentDto(Long id, String code, String name, String description) {}

    public record DepartmentRequest(
            @NotBlank @Size(max = 20) String code,
            @NotBlank @Size(max = 100) String name,
            @Size(max = 255) String description
    ) {}

    public record EmployeeDto(
            Long id,
            String employeeCode,
            String firstName,
            String lastName,
            String fullName,
            String email,
            String phone,
            String jobTitle,
            Long departmentId,
            String departmentCode,
            String departmentName,
            LocalDate hireDate,
            BigDecimal salary,
            EmployeeStatus status
    ) {}

    public record EmployeeRequest(
            @NotBlank @Size(max = 30) String employeeCode,
            @NotBlank @Size(max = 80) String firstName,
            @NotBlank @Size(max = 80) String lastName,
            @NotBlank @Email @Size(max = 120) String email,
            @Size(max = 30) String phone,
            @NotBlank @Size(max = 100) String jobTitle,
            @NotNull Long departmentId,
            @NotNull LocalDate hireDate,
            @NotNull @DecimalMin("0.00") BigDecimal salary,
            EmployeeStatus status
    ) {}
}
