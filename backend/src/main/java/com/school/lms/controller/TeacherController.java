package com.school.lms.controller;

import com.school.lms.dto.*;
import com.school.lms.entity.SubmissionStatus;
import com.school.lms.service.TeacherService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;

@RestController
@RequestMapping("/api/v1/teacher")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('TEACHER', 'ADMIN')")
public class TeacherController {

    private final TeacherService teacherService;

    /**
     * Unlock a day class.
     * School isolation is enforced server-side via teacher's JWT identity.
     */
    @PutMapping("/classes/{classId}/unlock")
    public ResponseEntity<DayClassDto> unlockDayClass(@PathVariable Long classId, Principal principal) {
        return ResponseEntity.ok(teacherService.unlockDayClass(classId, principal.getName()));
    }

    /**
     * Mark student attendance.
     * School isolation enforced: teacher can only mark attendance for students in their own school.
     */
    @PostMapping("/attendance")
    public ResponseEntity<AttendanceDto> markAttendance(@RequestBody AttendanceDto dto, Principal principal) {
        return ResponseEntity.ok(teacherService.markAttendance(dto, principal.getName()));
    }

    /**
     * Create daily report for a student.
     * School isolation enforced: teacher can only report on students in their own school.
     */
    @PostMapping("/daily-report")
    public ResponseEntity<DailyReportDto> createDailyReport(@RequestBody DailyReportDto dto, Principal principal) {
        return ResponseEntity.ok(teacherService.createDailyReport(dto, principal.getName()));
    }

    /**
     * Review and score a student submission.
     * School isolation enforced: teacher can only review submissions from their school's students.
     */
    @PutMapping("/submissions/{submissionId}/review")
    public ResponseEntity<SubmissionDto> reviewSubmission(
            @PathVariable Long submissionId,
            @RequestParam Integer score,
            @RequestParam(required = false) String feedback,
            @RequestParam(required = false) SubmissionStatus status,
            Principal principal) {
        return ResponseEntity.ok(teacherService.reviewSubmission(submissionId, score, feedback, status, principal.getName()));
    }
}
