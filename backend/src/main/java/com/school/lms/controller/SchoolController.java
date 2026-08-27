package com.school.lms.controller;

import com.school.lms.dto.SchoolDto;
import com.school.lms.service.SchoolService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * REST controller for school management.
 * Only ROLE_ADMIN (global super-admin) can manage schools.
 * ROLE_TEACHER can read the school list (to display school name in UI).
 */
@RestController
@RequestMapping("/api/v1/schools")
@RequiredArgsConstructor
public class SchoolController {

    private final SchoolService schoolService;

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER')")
    public ResponseEntity<List<SchoolDto>> getAllSchools() {
        return ResponseEntity.ok(schoolService.getAllSchools());
    }

    @GetMapping("/mine")
    public ResponseEntity<SchoolDto> getMySchool(java.security.Principal principal) {
        return ResponseEntity.ok(schoolService.getMySchool(principal.getName()));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'TEACHER')")
    public ResponseEntity<SchoolDto> getSchoolById(@PathVariable Long id) {
        return ResponseEntity.ok(schoolService.getSchoolById(id));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<SchoolDto> createSchool(@RequestBody SchoolDto dto) {
        return ResponseEntity.ok(schoolService.createSchool(dto));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<SchoolDto> updateSchool(@PathVariable Long id, @RequestBody SchoolDto dto) {
        return ResponseEntity.ok(schoolService.updateSchool(id, dto));
    }
}
