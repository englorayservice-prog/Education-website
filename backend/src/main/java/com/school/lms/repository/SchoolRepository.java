package com.school.lms.repository;

import com.school.lms.entity.School;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SchoolRepository extends JpaRepository<School, Long> {

    Optional<School> findByCode(String code);

    List<School> findByStatus(String status);

    boolean existsByCode(String code);
}
