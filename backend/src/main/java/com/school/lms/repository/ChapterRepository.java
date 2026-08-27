package com.school.lms.repository;

import com.school.lms.entity.Chapter;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ChapterRepository extends JpaRepository<Chapter, Long> {

    List<Chapter> findByTermIdOrderByChapterNumberAsc(Long termId);

    // ── School-scoped queries (multi-school isolation) ─────────────────────────
    // Returns chapters for a term that belong to a specific school
    List<Chapter> findByTermIdAndSchoolIdOrderByChapterNumberAsc(Long termId, Long schoolId);

    // Returns all chapters owned by a specific school (for teacher/admin use)
    List<Chapter> findBySchoolId(Long schoolId);
}
