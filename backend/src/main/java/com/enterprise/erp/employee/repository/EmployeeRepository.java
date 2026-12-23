package com.enterprise.erp.employee.repository;

import com.enterprise.erp.employee.model.Employee;
import com.enterprise.erp.employee.model.EmployeeStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface EmployeeRepository extends JpaRepository<Employee, Long> {

    boolean existsByEmployeeCodeIgnoreCase(String employeeCode);
    boolean existsByEmailIgnoreCase(String email);

    @Query(
            value = """
                    SELECT e FROM Employee e
                    JOIN FETCH e.department d
                    WHERE (:q IS NULL OR LOWER(e.firstName) LIKE LOWER(CONCAT('%', :q, '%'))
                        OR LOWER(e.lastName) LIKE LOWER(CONCAT('%', :q, '%'))
                        OR LOWER(e.email) LIKE LOWER(CONCAT('%', :q, '%'))
                        OR LOWER(e.employeeCode) LIKE LOWER(CONCAT('%', :q, '%'))
                        OR LOWER(e.jobTitle) LIKE LOWER(CONCAT('%', :q, '%')))
                      AND (:departmentId IS NULL OR d.id = :departmentId)
                      AND (:status IS NULL OR e.status = :status)
                    """,
            countQuery = """
                    SELECT COUNT(e) FROM Employee e
                    WHERE (:q IS NULL OR LOWER(e.firstName) LIKE LOWER(CONCAT('%', :q, '%'))
                        OR LOWER(e.lastName) LIKE LOWER(CONCAT('%', :q, '%'))
                        OR LOWER(e.email) LIKE LOWER(CONCAT('%', :q, '%'))
                        OR LOWER(e.employeeCode) LIKE LOWER(CONCAT('%', :q, '%'))
                        OR LOWER(e.jobTitle) LIKE LOWER(CONCAT('%', :q, '%')))
                      AND (:departmentId IS NULL OR e.department.id = :departmentId)
                      AND (:status IS NULL OR e.status = :status)
                    """
    )
    Page<Employee> search(
            @Param("q") String q,
            @Param("departmentId") Long departmentId,
            @Param("status") EmployeeStatus status,
            Pageable pageable
    );

    long countByStatus(EmployeeStatus status);
}
