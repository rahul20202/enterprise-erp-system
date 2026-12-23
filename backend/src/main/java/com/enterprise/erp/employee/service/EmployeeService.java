package com.enterprise.erp.employee.service;

import com.enterprise.erp.common.dto.PageResponse;
import com.enterprise.erp.common.exception.BusinessException;
import com.enterprise.erp.common.exception.ResourceNotFoundException;
import com.enterprise.erp.employee.dto.EmployeeDtos.*;
import com.enterprise.erp.employee.model.Department;
import com.enterprise.erp.employee.model.Employee;
import com.enterprise.erp.employee.model.EmployeeStatus;
import com.enterprise.erp.employee.repository.DepartmentRepository;
import com.enterprise.erp.employee.repository.EmployeeRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class EmployeeService {

    private final DepartmentRepository departmentRepository;
    private final EmployeeRepository employeeRepository;

    public EmployeeService(DepartmentRepository departmentRepository, EmployeeRepository employeeRepository) {
        this.departmentRepository = departmentRepository;
        this.employeeRepository = employeeRepository;
    }

    @Transactional(readOnly = true)
    public List<DepartmentDto> listDepartments() {
        return departmentRepository.findAll(Sort.by("name").ascending()).stream()
                .map(d -> new DepartmentDto(d.getId(), d.getCode(), d.getName(), d.getDescription()))
                .toList();
    }

    @Transactional
    public DepartmentDto createDepartment(DepartmentRequest request) {
        String code = request.code().trim().toUpperCase();
        if (departmentRepository.existsByCodeIgnoreCase(code)) {
            throw new BusinessException("Department code already exists: " + code);
        }
        if (departmentRepository.existsByNameIgnoreCase(request.name().trim())) {
            throw new BusinessException("Department name already exists: " + request.name());
        }
        Department d = new Department();
        d.setCode(code);
        d.setName(request.name().trim());
        d.setDescription(request.description());
        Department saved = departmentRepository.save(d);
        return new DepartmentDto(saved.getId(), saved.getCode(), saved.getName(), saved.getDescription());
    }

    @Transactional(readOnly = true)
    public PageResponse<EmployeeDto> searchEmployees(String q, Long departmentId, EmployeeStatus status, int page, int size) {
        String normalizedQ = (q == null || q.isBlank()) ? null : q.trim();
        var pageable = PageRequest.of(
                Math.max(page, 0),
                Math.min(Math.max(size, 1), 100),
                Sort.by("firstName").ascending().and(Sort.by("lastName").ascending())
        );
        return PageResponse.from(
                employeeRepository.search(normalizedQ, departmentId, status, pageable).map(this::toEmployeeDto)
        );
    }

    @Transactional(readOnly = true)
    public EmployeeDto getEmployee(Long id) {
        Employee e = employeeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Employee not found: " + id));
        return toEmployeeDto(e);
    }

    @Transactional
    public EmployeeDto createEmployee(EmployeeRequest request) {
        String code = request.employeeCode().trim().toUpperCase();
        if (employeeRepository.existsByEmployeeCodeIgnoreCase(code)) {
            throw new BusinessException("Employee code already exists: " + code);
        }
        if (employeeRepository.existsByEmailIgnoreCase(request.email().trim())) {
            throw new BusinessException("Employee email already exists: " + request.email());
        }
        Department dept = departmentRepository.findById(request.departmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Department not found: " + request.departmentId()));

        Employee e = new Employee();
        e.setEmployeeCode(code);
        e.setFirstName(request.firstName().trim());
        e.setLastName(request.lastName().trim());
        e.setEmail(request.email().trim());
        e.setPhone(request.phone());
        e.setJobTitle(request.jobTitle().trim());
        e.setDepartment(dept);
        e.setHireDate(request.hireDate());
        e.setSalary(request.salary());
        e.setStatus(request.status() != null ? request.status() : EmployeeStatus.ACTIVE);
        return toEmployeeDto(employeeRepository.save(e));
    }

    @Transactional
    public EmployeeDto updateEmployee(Long id, EmployeeRequest request) {
        Employee e = employeeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Employee not found: " + id));
        String code = request.employeeCode().trim().toUpperCase();
        if (!e.getEmployeeCode().equalsIgnoreCase(code) && employeeRepository.existsByEmployeeCodeIgnoreCase(code)) {
            throw new BusinessException("Employee code already exists: " + code);
        }
        Department dept = departmentRepository.findById(request.departmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Department not found: " + request.departmentId()));

        e.setEmployeeCode(code);
        e.setFirstName(request.firstName().trim());
        e.setLastName(request.lastName().trim());
        e.setEmail(request.email().trim());
        e.setPhone(request.phone());
        e.setJobTitle(request.jobTitle().trim());
        e.setDepartment(dept);
        e.setHireDate(request.hireDate());
        e.setSalary(request.salary());
        if (request.status() != null) {
            e.setStatus(request.status());
        }
        return toEmployeeDto(employeeRepository.save(e));
    }

    @Transactional
    public EmployeeDto updateStatus(Long id, EmployeeStatus status) {
        Employee e = employeeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Employee not found: " + id));
        e.setStatus(status);
        return toEmployeeDto(employeeRepository.save(e));
    }

    private EmployeeDto toEmployeeDto(Employee e) {
        return new EmployeeDto(
                e.getId(),
                e.getEmployeeCode(),
                e.getFirstName(),
                e.getLastName(),
                e.getFirstName() + " " + e.getLastName(),
                e.getEmail(),
                e.getPhone(),
                e.getJobTitle(),
                e.getDepartment().getId(),
                e.getDepartment().getCode(),
                e.getDepartment().getName(),
                e.getHireDate(),
                e.getSalary(),
                e.getStatus()
        );
    }
}
