package com.school.lms.service;

import com.school.lms.dto.*;
import com.school.lms.entity.*;
import com.school.lms.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

@Service
@RequiredArgsConstructor
@Transactional
public class TeacherService {

    private final DayClassRepository dayClassRepository;
    private final UserRepository userRepository;
    private final AttendanceRepository attendanceRepository;
    private final DailyReportRepository dailyReportRepository;
    private final SubmissionRepository submissionRepository;

    /**
     * Unlock a DayClass.
     * SCHOOL ISOLATION: Teacher can only unlock DayClasses whose chapter belongs to their school.
     */
    public DayClassDto unlockDayClass(Long classId, String teacherEmail) {
        User teacher = userRepository.findByEmail(teacherEmail)
                .orElseThrow(() -> new RuntimeException("Teacher not found"));

        DayClass dayClass = dayClassRepository.findById(classId)
                .orElseThrow(() -> new RuntimeException("Day class not found"));

        // ── School ownership check ─────────────────────────────────────────────
        enforceTeacherSchoolAccess(teacher, dayClass.getChapter(), "unlock this day class");

        dayClass.setIsUnlocked(true);
        DayClass updated = dayClassRepository.save(dayClass);

        return DayClassDto.builder()
                .id(updated.getId())
                .dayNumber(updated.getDayNumber())
                .topicTitle(updated.getTopicTitle())
                .topicDescription(updated.getTopicDescription())
                .isUnlockedByAdmin(updated.getIsUnlocked())
                .isAccessibleForStudent(updated.getIsUnlocked())
                .build();
    }

    /**
     * Mark attendance for a student.
     * SCHOOL ISOLATION: Teacher can only mark attendance for students in their own school.
     */
    public AttendanceDto markAttendance(AttendanceDto dto, String teacherEmail) {
        User teacher = userRepository.findByEmail(teacherEmail)
                .orElseThrow(() -> new RuntimeException("Teacher not found"));

        User student = userRepository.findById(dto.getStudentId())
                .orElseThrow(() -> new RuntimeException("Student not found"));

        // ── School ownership check ─────────────────────────────────────────────
        enforceTeacherStudentSameSchool(teacher, student, "mark attendance for");

        DayClass dayClass = dayClassRepository.findById(dto.getDayClassId())
                .orElseThrow(() -> new RuntimeException("Day class not found"));

        Attendance attendance = attendanceRepository.findByStudentIdAndDayClassId(student.getId(), dayClass.getId())
                .orElse(Attendance.builder()
                        .student(student)
                        .dayClass(dayClass)
                        .build());

        attendance.setDate(dto.getDate() != null ? dto.getDate() : LocalDate.now());
        attendance.setStatus(dto.getStatus());

        Attendance saved = attendanceRepository.save(attendance);

        return AttendanceDto.builder()
                .id(saved.getId())
                .studentId(student.getId())
                .studentName(student.getFullName())
                .dayClassId(dayClass.getId())
                .date(saved.getDate())
                .status(saved.getStatus())
                .build();
    }

    /**
     * Create a daily report for a student.
     * SCHOOL ISOLATION: Teacher can only report on students in their own school.
     */
    public DailyReportDto createDailyReport(DailyReportDto dto, String teacherEmail) {
        User teacher = userRepository.findByEmail(teacherEmail)
                .orElseThrow(() -> new RuntimeException("Teacher not found"));

        User student = userRepository.findById(dto.getStudentId())
                .orElseThrow(() -> new RuntimeException("Student not found"));

        // ── School ownership check ─────────────────────────────────────────────
        enforceTeacherStudentSameSchool(teacher, student, "create a daily report for");

        DayClass dayClass = dayClassRepository.findById(dto.getDayClassId())
                .orElseThrow(() -> new RuntimeException("Day class not found"));

        DailyReport report = dailyReportRepository.findByStudentIdAndDayClassId(student.getId(), dayClass.getId())
                .orElse(DailyReport.builder()
                        .student(student)
                        .dayClass(dayClass)
                        .build());

        report.setDate(dto.getDate() != null ? dto.getDate() : LocalDate.now());
        report.setReportNotes(dto.getReportNotes());
        report.setEngagementRating(dto.getEngagementRating());

        DailyReport saved = dailyReportRepository.save(report);

        return DailyReportDto.builder()
                .id(saved.getId())
                .studentId(student.getId())
                .studentName(student.getFullName())
                .dayClassId(dayClass.getId())
                .date(saved.getDate())
                .reportNotes(saved.getReportNotes())
                .engagementRating(saved.getEngagementRating())
                .build();
    }

    /**
     * Review (score/feedback) a student submission.
     * SCHOOL ISOLATION: Teacher can only review submissions from students in their school.
     */
    public SubmissionDto reviewSubmission(Long submissionId, Integer score, String feedback,
                                          SubmissionStatus status, String teacherEmail) {
        User teacher = userRepository.findByEmail(teacherEmail)
                .orElseThrow(() -> new RuntimeException("Teacher not found"));

        Submission submission = submissionRepository.findById(submissionId)
                .orElseThrow(() -> new RuntimeException("Submission not found"));

        // ── School ownership check ─────────────────────────────────────────────
        enforceTeacherStudentSameSchool(teacher, submission.getStudent(), "review submission of");

        submission.setScore(score);
        submission.setTeacherFeedback(feedback);
        submission.setStatus(status != null ? status : SubmissionStatus.REVIEWED);

        Submission saved = submissionRepository.save(submission);

        return SubmissionDto.builder()
                .id(saved.getId())
                .studentId(saved.getStudent().getId())
                .studentName(saved.getStudent().getFullName())
                .dayClassId(saved.getDayClass().getId())
                .fileUrl(saved.getFileUrl())
                .fileName(saved.getFileName())
                .status(saved.getStatus())
                .score(saved.getScore())
                .teacherFeedback(saved.getTeacherFeedback())
                .submittedAt(saved.getSubmittedAt())
                .build();
    }

    // ── Private school isolation helpers ─────────────────────────────────────────

    /**
     * Verifies that a teacher's school matches the chapter's school.
     * Global admins (school == null) bypass this check.
     * Throws 403-like RuntimeException if mismatch.
     */
    private void enforceTeacherSchoolAccess(User teacher, Chapter chapter, String action) {
        if (teacher.getRole() == Role.ROLE_ADMIN) return; // Global admin — no restriction
        School teacherSchool = teacher.getSchool();
        School chapterSchool = chapter != null ? chapter.getSchool() : null;
        if (teacherSchool != null && chapterSchool != null
                && !teacherSchool.getId().equals(chapterSchool.getId())) {
            throw new RuntimeException("FORBIDDEN: You do not have permission to " + action + " for another school.");
        }
    }

    /**
     * Verifies that a teacher and student belong to the same school.
     * Global admins (school == null) bypass this check.
     * Throws 403-like RuntimeException if mismatch.
     */
    private void enforceTeacherStudentSameSchool(User teacher, User student, String action) {
        if (teacher.getRole() == Role.ROLE_ADMIN) return; // Global admin — no restriction
        School teacherSchool = teacher.getSchool();
        School studentSchool = student.getSchool();
        if (teacherSchool != null && studentSchool != null
                && !teacherSchool.getId().equals(studentSchool.getId())) {
            throw new RuntimeException("FORBIDDEN: You do not have permission to " + action + " a student from another school.");
        }
    }
}
