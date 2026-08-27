package com.school.lms.controller;

import com.school.lms.dto.*;
import com.school.lms.entity.User;
import com.school.lms.service.AdminService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/v1/admin")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'TEACHER')")
public class AdminController {

    private final AdminService adminService;

    /**
     * Dashboard stats.
     * School isolation: teacher sees their school's stats; global admin sees all.
     */
    @GetMapping("/dashboard")
    public ResponseEntity<AdminDashboardStatsDto> getDashboardStats(Principal principal) {
        return ResponseEntity.ok(adminService.getDashboardStats(principal.getName()));
    }

    /**
     * All submissions.
     * School isolation: teacher sees their school's submissions only.
     */
    @GetMapping("/submissions")
    public ResponseEntity<List<AdminSubmissionDto>> getAllSubmissions(Principal principal) {
        return ResponseEntity.ok(adminService.getAllSubmissions(principal.getName()));
    }

    @GetMapping("/submissions/{id}")
    public ResponseEntity<AdminSubmissionDto> getSubmissionById(@PathVariable Long id) {
        return ResponseEntity.ok(adminService.getSubmissionById(id));
    }

    @PostMapping("/submissions/{id}/approve")
    public ResponseEntity<AdminSubmissionDto> approveSubmission(
            @PathVariable Long id,
            @RequestParam(required = false, defaultValue = "100") Integer score,
            @RequestParam(required = false) String feedback) {
        return ResponseEntity.ok(adminService.approveSubmission(id, score, feedback));
    }

    @PostMapping("/submissions/{id}/reject")
    public ResponseEntity<AdminSubmissionDto> rejectSubmission(
            @PathVariable Long id,
            @RequestParam(required = false) String feedback) {
        return ResponseEntity.ok(adminService.rejectSubmission(id, feedback));
    }

    @PutMapping("/chapters/{chapterId}/lock")
    public ResponseEntity<ChapterDto> toggleChapterLock(
            @PathVariable Long chapterId,
            @RequestParam boolean isLocked) {
        return ResponseEntity.ok(adminService.toggleChapterLock(chapterId, isLocked));
    }

    /**
     * All students.
     * School isolation: teacher sees their school's students only.
     */
    @GetMapping("/students")
    public ResponseEntity<List<AdminStudentDto>> getAllStudents(Principal principal) {
        return ResponseEntity.ok(adminService.getAllStudents(principal.getName()));
    }

    /**
     * All parents.
     * School isolation: teacher sees their school's parents only.
     */
    @GetMapping("/parents")
    public ResponseEntity<List<AdminStudentDto>> getAllParents(Principal principal) {
        return ResponseEntity.ok(adminService.getAllParents(principal.getName()));
    }

    /**
     * Pending users for approval queue.
     * School isolation: teacher sees their school's pending users only.
     */
    @GetMapping("/pending-users")
    public ResponseEntity<List<AdminStudentDto>> getPendingUsers(Principal principal) {
        return ResponseEntity.ok(adminService.getPendingUsers(principal.getName()));
    }

    /**
     * Update user status, grade, section, and school assignment.
     * schoolId param allows admin to assign a user to a school.
     */
    @PutMapping("/users/{userId}/status")
    public ResponseEntity<AdminStudentDto> updateUserStatus(
            @PathVariable Long userId,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) Integer gradeNumber,
            @RequestParam(required = false) String section,
            @RequestParam(required = false) Long schoolId) {
        return ResponseEntity.ok(adminService.updateUserStatus(userId, status, gradeNumber, section, schoolId));
    }

    @DeleteMapping("/users/{userId}")
    public ResponseEntity<Void> deleteUser(@PathVariable Long userId) {
        adminService.deleteUser(userId);
        return ResponseEntity.noContent().build();
    }

    /**
     * All courses.
     * School isolation: teacher sees their school's courses only.
     */
    @GetMapping("/courses")
    public ResponseEntity<List<AdminCourseDto>> getAllCourses(Principal principal) {
        return ResponseEntity.ok(adminService.getAllCourses(principal.getName()));
    }

    @GetMapping("/users")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<User>> getAllAdmins() {
        return ResponseEntity.ok(adminService.getAllAdmins());
    }

    @PostMapping("/users")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<User> createAdminUser(@RequestBody SignupRequest request) {
        return ResponseEntity.ok(adminService.createAdminUser(request));
    }
}
