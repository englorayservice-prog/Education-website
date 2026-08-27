package com.school.lms.service;

import com.school.lms.dto.SchoolDto;
import com.school.lms.entity.Role;
import com.school.lms.entity.School;
import com.school.lms.repository.SchoolRepository;
import com.school.lms.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class SchoolService {

    private final SchoolRepository schoolRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public List<SchoolDto> getAllSchools() {
        return schoolRepository.findAll().stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public SchoolDto getSchoolById(Long id) {
        School school = schoolRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("School not found: " + id));
        return toDto(school);
    }

    @Transactional(readOnly = true)
    public SchoolDto getMySchool(String userEmail) {
        com.school.lms.entity.User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found: " + userEmail));
        if (user.getSchool() == null) {
            return null;
        }
        return toDto(user.getSchool());
    }

    public SchoolDto createSchool(SchoolDto dto) {
        if (schoolRepository.existsByCode(dto.getCode())) {
            throw new RuntimeException("School code already exists: " + dto.getCode());
        }
        School school = School.builder()
                .name(dto.getName())
                .code(dto.getCode())
                .address(dto.getAddress())
                .status(dto.getStatus() != null ? dto.getStatus() : "ACTIVE")
                .build();
        return toDto(schoolRepository.save(school));
    }

    public SchoolDto updateSchool(Long id, SchoolDto dto) {
        School school = schoolRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("School not found: " + id));
        if (dto.getName() != null) school.setName(dto.getName());
        if (dto.getAddress() != null) school.setAddress(dto.getAddress());
        if (dto.getStatus() != null) school.setStatus(dto.getStatus());
        return toDto(schoolRepository.save(school));
    }

    private SchoolDto toDto(School school) {
        long students = userRepository.findByRoleAndSchoolId(Role.ROLE_STUDENT, school.getId()).size();
        long teachers = userRepository.findByRoleAndSchoolId(Role.ROLE_TEACHER, school.getId()).size();
        return SchoolDto.builder()
                .id(school.getId())
                .name(school.getName())
                .code(school.getCode())
                .address(school.getAddress())
                .status(school.getStatus())
                .createdAt(school.getCreatedAt())
                .totalStudents(students)
                .totalTeachers(teachers)
                .build();
    }
}
