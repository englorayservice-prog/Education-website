import React, { useState, useEffect } from 'react';
import { apiService } from '../services/api';

export const CoursesPage = () => {
  const [courses, setCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState(null);

  useEffect(() => {
    fetchCourses();
  }, []);

  const fetchCourses = async () => {
    try {
      const data = await apiService.getCourses();
      setCourses(data || []);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div>
      {/* Hero Banner (Reference 1 Bottom Left Image) */}
      <div className="hero-banner hero-courses">
        <div className="hero-content">
          <h1>Courses & Curriculum</h1>
          <p>Grade 3 to Grade 10 overview, enrolled student counts and curriculum analytics.</p>
        </div>
        <div className="hero-graphic-badge">
          <i className="fa-solid fa-graduation-cap"></i>
        </div>
      </div>

      {/* Course Cards Responsive Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
        {courses.map((course) => (
          <div key={course.id || course.gradeNumber} className="panel-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '20px' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <span className="badge badge-unlocked">Class {course.gradeNumber}</span>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: '500' }}>
                  {course.enrolledStudents || 0} Enrolled
                </span>
              </div>

              <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '6px', color: 'var(--text-primary)' }}>
                {course.gradeName || `Class ${course.gradeNumber} Curriculum`}
              </h3>
              <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '16px', lineHeight: '1.4' }}>
                Comprehensive curriculum spanning {course.totalChapters || 0} structured chapters with interactive quizzes and practical tasks.
              </p>

              <div style={{ marginBottom: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', marginBottom: '4px', color: 'var(--text-muted)' }}>
                  <span>Completion</span>
                  <strong style={{ color: 'var(--text-primary)' }}>{course.completionPercentage || 0}%</strong>
                </div>
                <div style={{ background: 'var(--bg-subtle)', height: '6px', borderRadius: '4px', overflow: 'hidden' }}>
                  <div style={{ width: `${course.completionPercentage || 0}%`, background: 'linear-gradient(90deg, #10b981, #14b8a6)', height: '100%' }}></div>
                </div>
              </div>
            </div>

            <div style={{ paddingTop: '12px', borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                {course.totalChapters || 0} Chapters Active
              </span>
              <button className="btn btn-outline btn-sm" onClick={() => setSelectedCourse(course)}>
                <i className="fa-solid fa-eye"></i> View Curriculum
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Curriculum Modal */}
      {selectedCourse && (
        <div className="modal-backdrop" onClick={() => setSelectedCourse(null)}>
          <div className="modal-container" style={{ maxWidth: '680px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3 style={{ fontSize: '17px', fontWeight: '700' }}>{selectedCourse.gradeName}</h3>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  Enrolled Students: {selectedCourse.enrolledStudents || 0} • Active Chapters: {selectedCourse.totalChapters || 0}
                </span>
              </div>
              <button className="icon-btn" onClick={() => setSelectedCourse(null)}>
                <i className="fa-solid fa-xmark"></i>
              </button>
            </div>

            <div className="modal-body">
              {!selectedCourse.chapters || selectedCourse.chapters.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '36px 20px', color: 'var(--text-muted)' }}>
                  <i className="fa-solid fa-folder-open" style={{ fontSize: '36px', marginBottom: '10px', display: 'block', color: 'var(--success)' }}></i>
                  <div style={{ fontSize: '14px', color: 'var(--text-primary)', fontWeight: '600' }}>No Active Chapters</div>
                  <div style={{ fontSize: '12px', marginTop: '4px' }}>Curriculum for this class has not been created yet.</div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  {selectedCourse.chapters.map((ch) => (
                    <div key={ch.id} style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', padding: '16px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                        <span className="badge badge-unlocked">Chapter {ch.chapterNumber}</span>
                        {ch.isLocked ? (
                          <span className="badge badge-rejected"><i className="fa-solid fa-lock"></i> Locked</span>
                        ) : (
                          <span className="badge badge-approved"><i className="fa-solid fa-lock-open"></i> Unlocked</span>
                        )}
                      </div>

                      <h4 style={{ fontSize: '14px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '4px' }}>{ch.title}</h4>
                      <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '10px' }}>{ch.description}</p>

                      {ch.dayClasses && ch.dayClasses.length > 0 && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', paddingTop: '10px', borderTop: '1px solid var(--border-color)' }}>
                          {ch.dayClasses.map((dc) => (
                            <div key={dc.id} style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <i className="fa-solid fa-book-open" style={{ color: 'var(--success)' }}></i>
                              <span>{dc.topicTitle}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button className="btn btn-primary" onClick={() => setSelectedCourse(null)}>
                Close Curriculum
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
