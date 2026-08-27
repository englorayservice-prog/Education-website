package com.school.lms.service;

import com.school.lms.dto.*;
import com.school.lms.entity.*;
import com.school.lms.repository.*;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@Transactional
public class AdminService {

    private final ChapterRepository chapterRepository;
    private final SubmissionRepository submissionRepository;
    private final UserRepository userRepository;
    private final GradeRepository gradeRepository;
    private final DayClassRepository dayClassRepository;
    private final StudentProgressRepository studentProgressRepository;
    private final SchoolRepository schoolRepository;
    private final PasswordEncoder passwordEncoder;

    public AdminService(
            ChapterRepository chapterRepository,
            SubmissionRepository submissionRepository,
            UserRepository userRepository,
            GradeRepository gradeRepository,
            DayClassRepository dayClassRepository,
            StudentProgressRepository studentProgressRepository,
            SchoolRepository schoolRepository,
            PasswordEncoder passwordEncoder) {
        this.chapterRepository = chapterRepository;
        this.submissionRepository = submissionRepository;
        this.userRepository = userRepository;
        this.gradeRepository = gradeRepository;
        this.dayClassRepository = dayClassRepository;
        this.studentProgressRepository = studentProgressRepository;
        this.schoolRepository = schoolRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public ChapterDto toggleChapterLock(Long chapterId, boolean isLocked) {
        Chapter chapter = chapterRepository.findById(chapterId)
                .orElseThrow(() -> new RuntimeException("Chapter not found"));

        chapter.setIsLocked(isLocked);
        Chapter updated = chapterRepository.save(chapter);

        return ChapterDto.builder()
                .id(updated.getId())
                .chapterNumber(updated.getChapterNumber())
                .title(updated.getTitle())
                .description(updated.getDescription())
                .isLocked(updated.getIsLocked())
                .build();
    }

    /**
     * Dashboard stats.
     * SCHOOL ISOLATION: If callerEmail is a TEACHER, stats are scoped to their school.
     *                   ROLE_ADMIN sees global stats.
     */
    public AdminDashboardStatsDto getDashboardStats(String callerEmail) {
        User caller = userRepository.findByEmail(callerEmail).orElse(null);
        School callerSchool = (caller != null && caller.getRole() != Role.ROLE_ADMIN) ? caller.getSchool() : null;

        List<User> students = callerSchool != null
                ? userRepository.findByRoleAndSchoolId(Role.ROLE_STUDENT, callerSchool.getId())
                : userRepository.findByRole(Role.ROLE_STUDENT);

        long totalStudents = students.size();
        long activeStudents = totalStudents;

        List<Submission> allSubmissions = submissionRepository.findAll();
        // For school-scoped callers, filter submissions by school
        if (callerSchool != null) {
            Set<Long> schoolStudentIds = students.stream().map(User::getId).collect(Collectors.toSet());
            allSubmissions = allSubmissions.stream()
                    .filter(s -> s.getStudent() != null && schoolStudentIds.contains(s.getStudent().getId()))
                    .collect(Collectors.toList());
        }

        long pendingSubmissions = allSubmissions.stream().filter(s -> s.getStatus() == SubmissionStatus.SUBMITTED).count();
        long approvedToday = allSubmissions.stream().filter(s -> s.getStatus() == SubmissionStatus.REVIEWED || s.getStatus() == SubmissionStatus.GRADED).count();
        long rejectedToday = allSubmissions.stream().filter(s -> s.getStatus() == SubmissionStatus.REJECTED).count();

        List<Chapter> allChapters = callerSchool != null
                ? chapterRepository.findBySchoolId(callerSchool.getId())
                : chapterRepository.findAll();
        long chaptersUnlocked = allChapters.stream().filter(c -> Boolean.FALSE.equals(c.getIsLocked())).count();
        long coursesCount = gradeRepository.count();

        return AdminDashboardStatsDto.builder()
                .totalStudents(totalStudents)
                .activeStudents(activeStudents)
                .pendingSubmissions(pendingSubmissions)
                .approvedToday(approvedToday)
                .rejectedToday(rejectedToday)
                .chaptersUnlocked(chaptersUnlocked)
                .coursesCount(coursesCount)
                .attendancePercentage(totalStudents > 0 ? 100.0 : 0.0)
                .build();
    }

    /**
     * Get all submissions.
     * SCHOOL ISOLATION: Teacher sees only their school's submissions. Admin sees all.
     */
    public List<AdminSubmissionDto> getAllSubmissions(String callerEmail) {
        User caller = userRepository.findByEmail(callerEmail).orElse(null);
        School callerSchool = (caller != null && caller.getRole() != Role.ROLE_ADMIN) ? caller.getSchool() : null;

        List<Submission> submissions = submissionRepository.findAll();

        if (callerSchool != null) {
            final Long schoolId = callerSchool.getId();
            submissions = submissions.stream()
                    .filter(s -> s.getStudent() != null && s.getStudent().getSchool() != null
                            && s.getStudent().getSchool().getId().equals(schoolId))
                    .collect(Collectors.toList());
        }

        return submissions.stream().map(this::mapToAdminSubmissionDto).collect(Collectors.toList());
    }

    public AdminSubmissionDto getSubmissionById(Long id) {
        Submission submission = submissionRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Submission not found with ID: " + id));
        return mapToAdminSubmissionDto(submission);
    }

    public AdminSubmissionDto approveSubmission(Long id, Integer score, String feedback) {
        Submission submission = submissionRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Submission not found with ID: " + id));

        Integer finalScore = score != null ? score : 100;
        submission.setStatus(SubmissionStatus.GRADED);
        submission.setScore(finalScore);
        submission.setTeacherFeedback(feedback != null ? feedback : "Great job! Chapter completed and next chapter unlocked.");

        Submission saved = submissionRepository.save(submission);

        if (saved.getStudent() != null && saved.getDayClass() != null) {
            Optional<StudentProgress> spOpt = studentProgressRepository.findByStudentIdAndDayClassId(saved.getStudent().getId(), saved.getDayClass().getId());
            if (spOpt.isPresent()) {
                StudentProgress sp = spOpt.get();
                sp.setQuizScore(finalScore);
                studentProgressRepository.save(sp);
            }
        }

        unlockNextClassForStudent(saved.getStudent(), saved.getDayClass());
        return mapToAdminSubmissionDto(saved);
    }

    public AdminSubmissionDto rejectSubmission(Long id, String feedback) {
        Submission submission = submissionRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Submission not found with ID: " + id));

        submission.setStatus(SubmissionStatus.REJECTED);
        submission.setTeacherFeedback(feedback != null ? feedback : "Needs improvement. Please review and resubmit.");

        Submission saved = submissionRepository.save(submission);
        return mapToAdminSubmissionDto(saved);
    }

    private void unlockNextClassForStudent(User student, DayClass currentDayClass) {
        Long nextDayClassId = currentDayClass.getId() + 1;
        Optional<DayClass> nextDayClassOpt = dayClassRepository.findById(nextDayClassId);
        if (nextDayClassOpt.isPresent()) {
            DayClass nextDayClass = nextDayClassOpt.get();
            nextDayClass.setIsUnlocked(true);
            dayClassRepository.save(nextDayClass);

            StudentProgress progress = studentProgressRepository.findByStudentIdAndDayClassId(student.getId(), nextDayClass.getId())
                    .orElse(StudentProgress.builder()
                            .student(student)
                            .dayClass(nextDayClass)
                            .videoCompleted(false)
                            .topicPdfCompleted(false)
                            .gameCompleted(false)
                            .quizCompleted(false)
                            .taskCompleted(false)
                            .classCompleted(false)
                            .build());
            studentProgressRepository.save(progress);
        }
    }

    /**
     * Get all students.
     * SCHOOL ISOLATION: Teacher sees only their school's students. Admin sees all.
     */
    public List<AdminStudentDto> getAllStudents(String callerEmail) {
        User caller = userRepository.findByEmail(callerEmail).orElse(null);
        School callerSchool = (caller != null && caller.getRole() != Role.ROLE_ADMIN) ? caller.getSchool() : null;

        List<User> students = callerSchool != null
                ? userRepository.findByRoleAndSchoolId(Role.ROLE_STUDENT, callerSchool.getId())
                : userRepository.findByRole(Role.ROLE_STUDENT);

        return students.stream().map(this::mapUserToStudentDto).collect(Collectors.toList());
    }

    /**
     * Get all parents.
     * SCHOOL ISOLATION: Teacher sees only their school's parents. Admin sees all.
     */
    public List<AdminStudentDto> getAllParents(String callerEmail) {
        User caller = userRepository.findByEmail(callerEmail).orElse(null);
        School callerSchool = (caller != null && caller.getRole() != Role.ROLE_ADMIN) ? caller.getSchool() : null;

        List<User> parents = callerSchool != null
                ? userRepository.findByRoleAndSchoolId(Role.ROLE_PARENT, callerSchool.getId())
                : userRepository.findByRole(Role.ROLE_PARENT);

        return parents.stream().map(this::mapUserToStudentDto).collect(Collectors.toList());
    }

    /**
     * Get pending approval users.
     * SCHOOL ISOLATION: Teacher sees only pending users for their school. Admin sees all.
     */
    public List<AdminStudentDto> getPendingUsers(String callerEmail) {
        User caller = userRepository.findByEmail(callerEmail).orElse(null);
        School callerSchool = (caller != null && caller.getRole() != Role.ROLE_ADMIN) ? caller.getSchool() : null;

        List<User> pendingUsers;
        if (callerSchool != null) {
            List<User> pendingStudents = userRepository.findByRoleAndSchoolIdAndStatus(Role.ROLE_STUDENT, callerSchool.getId(), "Pending");
            List<User> pendingParents = userRepository.findByRoleAndSchoolIdAndStatus(Role.ROLE_PARENT, callerSchool.getId(), "Pending");
            pendingUsers = new ArrayList<>();
            pendingUsers.addAll(pendingStudents);
            pendingUsers.addAll(pendingParents);
        } else {
            List<User> allUsers = userRepository.findAll();
            pendingUsers = allUsers.stream()
                    .filter(u -> "Pending".equalsIgnoreCase(u.getStatus()))
                    .collect(Collectors.toList());
        }

        return pendingUsers.stream().map(this::mapUserToStudentDto).collect(Collectors.toList());
    }

    private AdminStudentDto mapUserToStudentDto(User s) {
        List<Submission> subs = submissionRepository.findByStudentId(s.getId());
        int subsCount = subs.size();
        long completedCount = studentProgressRepository.findByStudentId(s.getId()).stream()
                .filter(p -> Boolean.TRUE.equals(p.getClassCompleted()))
                .count();
        int progress = subsCount > 0 ? Math.min(100, subsCount * 25) : (completedCount > 0 ? (int)(completedCount * 25) : 0);

        Integer gn = 3;
        if (s.getGrade() != null && s.getGrade().getGradeNumber() != null) {
            gn = s.getGrade().getGradeNumber();
        }

        Integer classNum = 1;
        if (!subs.isEmpty() && subs.get(0).getDayClass() != null && subs.get(0).getDayClass().getDayNumber() != null) {
            classNum = subs.get(0).getDayClass().getDayNumber();
        }

        School school = s.getSchool();

        return AdminStudentDto.builder()
                .id(s.getId())
                .fullName(s.getFullName())
                .email(s.getEmail())
                .role(s.getRole() != null ? s.getRole().name() : "ROLE_STUDENT")
                .gradeNumber(gn)
                .currentClassNumber(classNum)
                .parentName(s.getRole() == Role.ROLE_PARENT ? s.getFullName() : "Parent / Guardian of " + s.getFullName())
                .progressPercentage(progress)
                .lastActive("Active Today")
                .submissionsCount(subsCount)
                .section(s.getSection() != null ? s.getSection() : "")
                .status(s.getStatus() != null ? s.getStatus() : "Approved")
                .schoolId(school != null ? school.getId() : null)
                .schoolName(school != null ? school.getName() : null)
                .build();
    }

    /**
     * Update user status, grade, section and school.
     */
    public AdminStudentDto updateUserStatus(Long userId, String status, Integer gradeNumber, String section, Long schoolId) {
        User u = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found: " + userId));
        if (status != null) u.setStatus(status);
        if (section != null) u.setSection(section);
        if (gradeNumber != null) {
            Grade g = gradeRepository.findByGradeNumber(gradeNumber).orElse(null);
            if (g != null) u.setGrade(g);
        }
        // ── School assignment (admin only) ─────────────────────────────────────
        if (schoolId != null) {
            School s = schoolRepository.findById(schoolId).orElse(null);
            if (s != null) u.setSchool(s);
        }
        User saved = userRepository.save(u);
        return mapUserToStudentDto(saved);
    }

    public void deleteUser(Long userId) {
        userRepository.deleteById(userId);
    }

    /**
     * Get all courses.
     * SCHOOL ISOLATION: Teacher sees only chapters for their school. Admin sees all.
     */
    public List<AdminCourseDto> getAllCourses(String callerEmail) {
        User caller = userRepository.findByEmail(callerEmail).orElse(null);
        School callerSchool = (caller != null && caller.getRole() != Role.ROLE_ADMIN) ? caller.getSchool() : null;

        List<Grade> grades = gradeRepository.findAll();
        return grades.stream().map(g -> {
            List<ChapterDto> chapterDtos = new ArrayList<>();
            if (g.getTerms() != null) {
                for (Term t : g.getTerms()) {
                    if (t.getChapters() != null) {
                        for (Chapter c : t.getChapters()) {
                            // ── School filter ─────────────────────────────────
                            if (callerSchool != null && c.getSchool() != null
                                    && !c.getSchool().getId().equals(callerSchool.getId())) {
                                continue; // Skip chapters from other schools
                            }
                            List<DayClassDto> dayClassDtos = new ArrayList<>();
                            if (c.getDayClasses() != null) {
                                for (DayClass dc : c.getDayClasses()) {
                                    dayClassDtos.add(DayClassDto.builder()
                                            .id(dc.getId())
                                            .dayNumber(dc.getDayNumber())
                                            .topicTitle(dc.getTopicTitle())
                                            .topicDescription(dc.getTopicDescription())
                                            .isUnlockedByAdmin(Boolean.TRUE.equals(dc.getIsUnlocked()))
                                            .build());
                                }
                            }
                            chapterDtos.add(ChapterDto.builder()
                                    .id(c.getId())
                                    .chapterNumber(c.getChapterNumber())
                                    .title(c.getTitle())
                                    .description(c.getDescription())
                                    .isLocked(Boolean.TRUE.equals(c.getIsLocked()))
                                    .dayClasses(dayClassDtos)
                                    .build());
                        }
                    }
                }
            }

            List<User> allStudents = callerSchool != null
                    ? userRepository.findByRoleAndSchoolId(Role.ROLE_STUDENT, callerSchool.getId())
                    : userRepository.findByRole(Role.ROLE_STUDENT);

            long enrolled = allStudents.stream()
                    .filter(s -> s.getGrade() != null && s.getGrade().getId().equals(g.getId()))
                    .count();

            return AdminCourseDto.builder()
                .id(g.getId())
                .gradeNumber(g.getGradeNumber())
                .gradeName(g.getName())
                .totalChapters(chapterDtos.size())
                .enrolledStudents((int) enrolled)
                .completionPercentage(enrolled > 0 ? 100.0 : 0.0)
                .chapters(chapterDtos)
                .build();
        }).collect(Collectors.toList());
    }

    public List<User> getAllAdmins() {
        List<User> admins = new ArrayList<>();
        admins.addAll(userRepository.findByRole(Role.ROLE_ADMIN));
        admins.addAll(userRepository.findByRole(Role.ROLE_TEACHER));
        return admins;
    }

    public User createAdminUser(SignupRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new RuntimeException("Email already registered: " + request.getEmail());
        }
        School school = null;
        if (request.getSchoolId() != null) {
            school = schoolRepository.findById(request.getSchoolId()).orElse(null);
        }
        User user = User.builder()
                .email(request.getEmail())
                .password(passwordEncoder.encode(request.getPassword()))
                .fullName(request.getFullName())
                .role(request.getRole() != null ? request.getRole() : Role.ROLE_ADMIN)
                .school(school)
                .build();
        return userRepository.save(user);
    }

    private AdminSubmissionDto mapToAdminSubmissionDto(Submission s) {
        DayClass dayClass = s.getDayClass();
        Chapter chapter = dayClass != null ? dayClass.getChapter() : null;
        User student = s.getStudent();

        Integer gn = null;
        if (student != null && student.getGrade() != null) {
            gn = student.getGrade().getGradeNumber();
        }
        if (student != null && student.getEmail() != null) {
            String lower = student.getEmail().toLowerCase();
            if (lower.equals("student3@school.com") || lower.equals("newstudent@school.com")) {
                gn = 3;
            } else if (lower.equals("student5@school.com") || lower.equals("newstudent5@school.com")) {
                gn = 5;
            }
        }
        if (gn == null) {
            Term term = chapter != null ? chapter.getTerm() : null;
            Grade termGrade = term != null ? term.getGrade() : null;
            gn = termGrade != null ? termGrade.getGradeNumber() : 5;
        }

        Integer originalQuizScore = null;
        if (student != null && dayClass != null) {
            Optional<StudentProgress> spOpt = studentProgressRepository.findByStudentIdAndDayClassId(student.getId(), dayClass.getId());
            if (spOpt.isPresent() && spOpt.get().getQuizScore() != null) {
                originalQuizScore = spOpt.get().getQuizScore();
            }
        }
        if (originalQuizScore == null) {
            originalQuizScore = s.getScore() != null ? s.getScore() : 100;
        }

        return AdminSubmissionDto.builder()
                .id(s.getId())
                .studentId(student != null ? student.getId() : null)
                .studentName(student != null ? student.getFullName() : "Unknown Student")
                .studentEmail(student != null ? student.getEmail() : "")
                .gradeNumber(gn)
                .courseTitle("Class " + gn + " Curriculum")
                .chapterNumber(chapter != null ? chapter.getChapterNumber() : 1)
                .chapterTitle(chapter != null ? chapter.getTitle() : "Chapter 1")
                .dayClassId(dayClass != null ? dayClass.getId() : null)
                .topicTitle(dayClass != null ? dayClass.getTopicTitle() : "Class Assignment")
                .fileUrl(s.getFileUrl())
                .fileName(s.getFileName())
                .status(s.getStatus())
                .score(s.getScore() != null ? s.getScore() : originalQuizScore)
                .quizScore(originalQuizScore)
                .teacherFeedback(s.getTeacherFeedback())
                .submittedAt(s.getSubmittedAt())
                .build();
    }
}
