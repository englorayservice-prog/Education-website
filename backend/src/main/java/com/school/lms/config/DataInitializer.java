package com.school.lms.config;

import com.school.lms.entity.*;
import com.school.lms.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

/**
 * DataInitializer — runs on every application startup.
 *
 * Responsibilities:
 *  1. Ensure School entities exist (Green Park School, ABC School).
 *  2. Ensure Grade entities exist for Grades 3–10.
 *  3. Seed Terms, Chapters, DayClasses and Quizzes if missing.
 *  4. Seed demo users (students + mentors) for both schools.
 *  5. Back-fill school_id on existing Chapters that have none (assigns to Green Park).
 *  6. Back-fill school_id on existing Users without a school (logs WARN).
 *  7. Align student grade associations.
 *
 * All operations are idempotent — safe to run multiple times.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class DataInitializer implements CommandLineRunner {

    private final GradeRepository gradeRepository;
    private final TermRepository termRepository;
    private final ChapterRepository chapterRepository;
    private final DayClassRepository dayClassRepository;
    private final QuizRepository quizRepository;
    private final UserRepository userRepository;
    private final SchoolRepository schoolRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(String... args) throws Exception {
        log.info("=== DataInitializer: Starting database setup and integrity check ===");

        // ── STEP 1: Seed Schools ───────────────────────────────────────────────
        School greenPark = ensureSchool("Green Park School", "GPSCHOOL", "123 Green Park Avenue");
        School abcSchool = ensureSchool("ABC School", "ABCSCHOOL", "456 ABC Road");
        log.info("Schools ready: [{}] [{}]", greenPark.getName(), abcSchool.getName());

        // ── STEP 2: Seed Grades 3–10 ──────────────────────────────────────────
        for (int i = 3; i <= 10; i++) {
            Optional<Grade> gradeOpt = gradeRepository.findByGradeNumber(i);
            Grade grade;
            if (gradeOpt.isEmpty()) {
                grade = Grade.builder()
                        .gradeNumber(i)
                        .name("Class " + i + " Curriculum")
                        .build();
                grade = gradeRepository.save(grade);
            } else {
                grade = gradeOpt.get();
                grade.setName("Class " + i + " Curriculum");
                grade.setGradeNumber(i);
                grade = gradeRepository.save(grade);
            }

            // ── STEP 3: Seed Terms, Chapters, DayClasses ──────────────────────
            if (termRepository.findByGradeId(grade.getId()).isEmpty()) {
                log.info("Seeding curriculum for Class {}...", i);

                Term term1 = termRepository.save(Term.builder().termNumber(1).title("Term 1").grade(grade).build());
                termRepository.save(Term.builder().termNumber(2).title("Term 2").grade(grade).build());

                // Green Park Chapter 1
                Chapter gpCh1 = Chapter.builder()
                        .chapterNumber(1)
                        .title("Chapter 1: Class " + i + " Computer Fundamentals & Digital Skills")
                        .description("Comprehensive overview of Class " + i + " core computer concepts and activities.")
                        .isLocked(false)
                        .term(term1)
                        .school(greenPark)
                        .build();
                gpCh1 = chapterRepository.save(gpCh1);

                Chapter gpCh2 = Chapter.builder()
                        .chapterNumber(2)
                        .title("Chapter 2: Class " + i + " Software & Interactive Projects")
                        .description("Practical exercises and hands-on projects for Class " + i + ".")
                        .isLocked(true)
                        .term(term1)
                        .school(greenPark)
                        .build();
                chapterRepository.save(gpCh2);

                // ABC School Chapter 1
                Chapter abcCh1 = Chapter.builder()
                        .chapterNumber(1)
                        .title("Chapter 1: Class " + i + " Computer Fundamentals & Digital Skills")
                        .description("Comprehensive overview of Class " + i + " core computer concepts and activities.")
                        .isLocked(false)
                        .term(term1)
                        .school(abcSchool)
                        .build();
                abcCh1 = chapterRepository.save(abcCh1);

                Chapter abcCh2 = Chapter.builder()
                        .chapterNumber(2)
                        .title("Chapter 2: Class " + i + " Software & Interactive Projects")
                        .description("Practical exercises and hands-on projects for Class " + i + ".")
                        .isLocked(true)
                        .term(term1)
                        .school(abcSchool)
                        .build();
                chapterRepository.save(abcCh2);

                // Seed DayClasses + Quizzes for both schools' Chapter 1
                seedDayClasses(gpCh1, i, "GPSCHOOL");
                seedDayClasses(abcCh1, i, "ABCSCHOOL");
            }
        }

        // ── STEP 4: Back-fill school on existing chapters that have none ────────
        List<Chapter> chaptersWithoutSchool = chapterRepository.findAll().stream()
                .filter(c -> c.getSchool() == null)
                .toList();
        if (!chaptersWithoutSchool.isEmpty()) {
            log.warn("Found {} chapters without school assignment — assigning to Green Park School (safe default).",
                    chaptersWithoutSchool.size());
            for (Chapter c : chaptersWithoutSchool) {
                c.setSchool(greenPark);
                chapterRepository.save(c);
            }
        }

        // ── STEP 5: Seed demo users for both schools ───────────────────────────
        Grade grade5 = gradeRepository.findByGradeNumber(5).orElse(null);
        Grade grade3 = gradeRepository.findByGradeNumber(3).orElse(null);

        // Green Park students
        ensureStudent("emma@greenpark.school", "Emma Watson", greenPark, grade5, "Emma@1234");
        ensureStudent("sri@greenpark.school", "Sri Kumar", greenPark, grade5, "Sri@1234");

        // ABC School students
        ensureStudent("rahul@abcschool.com", "Rahul Sharma", abcSchool, grade5, "Rahul@1234");
        ensureStudent("anitha@abcschool.com", "Anitha Reddy", abcSchool, grade5, "Anitha@1234");

        // Green Park mentor
        ensureTeacher("mentor@greenpark.school", "Green Park Mentor", greenPark, "Mentor@1234");

        // ABC School mentor
        ensureTeacher("mentor@abcschool.com", "ABC School Mentor", abcSchool, "Mentor@1234");

        // Global admin (no school restriction)
        ensureAdmin("admin@school.com", "System Administrator", "Admin@1234");

        // ── STEP 6: Back-fill school on existing users that have none ──────────
        List<User> usersWithoutSchool = userRepository.findAll().stream()
                .filter(u -> u.getSchool() == null && u.getRole() != Role.ROLE_ADMIN)
                .toList();
        if (!usersWithoutSchool.isEmpty()) {
            log.warn("Found {} non-admin users without school assignment — assigning to Green Park School.", usersWithoutSchool.size());
            for (User u : usersWithoutSchool) {
                u.setSchool(greenPark);
                userRepository.save(u);
            }
        }

        // ── STEP 7: Align student grade associations (legacy email-based logic) ─
        List<User> allStudents = userRepository.findByRole(Role.ROLE_STUDENT);
        for (User u : allStudents) {
            String email = u.getEmail() != null ? u.getEmail().toLowerCase() : "";
            if ((email.equals("student3@school.com") || email.equals("newstudent@school.com"))
                    && grade3 != null && u.getGrade() == null) {
                u.setGrade(grade3);
                userRepository.save(u);
            } else if ((email.equals("student5@school.com") || email.equals("newstudent5@school.com"))
                    && grade5 != null && u.getGrade() == null) {
                u.setGrade(grade5);
                userRepository.save(u);
            }
        }

        log.info("=== DataInitializer: Setup complete. Schools: {}, {}. Demo users seeded. ===",
                greenPark.getName(), abcSchool.getName());
    }

    // ── Private helpers ──────────────────────────────────────────────────────────

    private School ensureSchool(String name, String code, String address) {
        return schoolRepository.findByCode(code).orElseGet(() -> {
            School s = School.builder().name(name).code(code).address(address).status("ACTIVE").build();
            return schoolRepository.save(s);
        });
    }

    private void seedDayClasses(Chapter chapter, int gradeNum, String schoolCode) {
        for (int d = 1; d <= 4; d++) {
            DayClass dc = DayClass.builder()
                    .dayNumber(d)
                    .topicTitle("Class " + d + ": Class " + gradeNum + " Lesson Topic " + d)
                    .topicDescription("Detailed concepts and practical instructions for Class " + gradeNum + " Lesson " + d + ".")
                    .youtubeVideoUrl("https://www.youtube.com/embed/Iv8X7aLikLE")
                    .externalGameUrl("https://www.geeksforgeeks.org/")
                    .taskInstructions("Practical activity for Class " + gradeNum + " Lesson " + d)
                    .topicsCoveredPdfUrl("/asset/" + gradeNum + "th class/chapter 1/class " + d + "/TOPIC COVERED.pdf")
                    .practicalActivitiesPdfUrl("/asset/" + gradeNum + "th class/chapter 1/class " + d + "/practical activities.pdf")
                    .isUnlocked(true)
                    .chapter(chapter)
                    .build();
            dc = dayClassRepository.save(dc);

            Quiz quiz = Quiz.builder()
                    .title("Class " + gradeNum + " Lesson " + d + " Quiz (" + schoolCode + ")")
                    .passingScore(80)
                    .dayClass(dc)
                    .build();

            QuizQuestion q1 = QuizQuestion.builder()
                    .questionText("Class " + gradeNum + " Quiz Question for Lesson " + d + "?")
                    .quiz(quiz)
                    .build();

            QuizOption o1 = QuizOption.builder().optionText("Correct Option").isCorrect(true).question(q1).build();
            QuizOption o2 = QuizOption.builder().optionText("Incorrect Option").isCorrect(false).question(q1).build();
            q1.setOptions(List.of(o1, o2));
            quiz.setQuestions(List.of(q1));
            quizRepository.save(quiz);
        }
    }

    private void ensureStudent(String email, String fullName, School school, Grade grade, String password) {
        if (!userRepository.existsByEmail(email)) {
            User student = User.builder()
                    .email(email)
                    .fullName(fullName)
                    .password(passwordEncoder.encode(password))
                    .role(Role.ROLE_STUDENT)
                    .school(school)
                    .grade(grade)
                    .status("Approved")
                    .build();
            userRepository.save(student);
            log.info("  Created student: {} → School: {}", email, school.getName());
        }
    }

    private void ensureTeacher(String email, String fullName, School school, String password) {
        if (!userRepository.existsByEmail(email)) {
            User teacher = User.builder()
                    .email(email)
                    .fullName(fullName)
                    .password(passwordEncoder.encode(password))
                    .role(Role.ROLE_TEACHER)
                    .school(school)
                    .status("Approved")
                    .build();
            userRepository.save(teacher);
            log.info("  Created teacher: {} → School: {}", email, school.getName());
        }
    }

    private void ensureAdmin(String email, String fullName, String password) {
        if (!userRepository.existsByEmail(email)) {
            User admin = User.builder()
                    .email(email)
                    .fullName(fullName)
                    .password(passwordEncoder.encode(password))
                    .role(Role.ROLE_ADMIN)
                    // ROLE_ADMIN has no school — global super-admin
                    .status("Approved")
                    .build();
            userRepository.save(admin);
            log.info("  Created global admin: {}", email);
        }
    }
}
