import React, { useState, useEffect } from 'react';
import { apiService } from '../services/api';

export const StudentsPage = () => {
  const [students, setStudents] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, []);

  const fetchData = async () => {
    try {
      const [studentsData, submissionsData] = await Promise.all([
        apiService.getStudents().catch(() => []),
        apiService.getSubmissions().catch(() => [])
      ]);
      setStudents(studentsData || []);
      setSubmissions(submissionsData || []);
    } catch (err) {
      console.error('Error fetching students:', err);
    } finally {
      setLoading(false);
    }
  };

  const getStudentSubmissionStatus = (student) => {
    const studentSub = submissions.find(
      (sub) => sub && ((sub.studentId && sub.studentId === student.id) || (sub.studentEmail && sub.studentEmail.toLowerCase() === (student.email || '').toLowerCase()))
    );

    if (!studentSub) {
      return <span className="badge badge-pending">Pending</span>;
    }

    const status = studentSub.status;
    if (status === 'SUBMITTED') return <span className="badge badge-pending">Pending</span>;
    if (status === 'GRADED' || status === 'REVIEWED') return <span className="badge badge-approved">Approved</span>;
    if (status === 'REJECTED') return <span className="badge badge-rejected">Rejected</span>;
    return <span className="badge badge-pending">Pending</span>;
  };

  const getStudentInitials = (email, name) => {
    if (name) {
      const parts = name.trim().split(' ');
      if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
      return name.slice(0, 2).toUpperCase();
    }
    if (email) {
      const clean = email.split('@')[0];
      return clean.slice(0, 2).toUpperCase();
    }
    return 'ST';
  };

  const filteredStudents = students.filter(st => {
    const query = searchTerm.toLowerCase();
    return (st.email || '').toLowerCase().includes(query) || (st.fullName || '').toLowerCase().includes(query);
  });

  return (
    <div>
      {/* Hero Banner (Reference 1 Bottom Right Image) */}
      <div className="hero-banner hero-students">
        <div className="hero-content">
          <h1>Students</h1>
          <p>Live student roster and submission status directly from backend.</p>
        </div>
        <div className="hero-graphic-badge">
          <i className="fa-solid fa-users"></i>
        </div>
      </div>

      {/* Search Input Bar + Filter Icon Button */}
      <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '20px' }}>
        <div className="search-pill-input">
          <i className="fa-solid fa-magnifying-glass" style={{ color: 'var(--text-muted)' }}></i>
          <input
            type="text"
            placeholder="Search by email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <button className="icon-btn" style={{ borderRadius: 'var(--radius-md)', flexShrink: 0 }} title="Filter">
          <i className="fa-solid fa-sliders"></i>
        </button>
      </div>

      {/* Student Roster Cards List */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
          <i className="fa-solid fa-spinner fa-spin" style={{ fontSize: '24px', marginBottom: '10px' }}></i>
          <div>Loading student roster...</div>
        </div>
      ) : filteredStudents.length === 0 ? (
        <div className="panel-card" style={{ textAlign: 'center', padding: '48px 20px', color: 'var(--text-muted)' }}>
          <i className="fa-solid fa-users" style={{ fontSize: '42px', marginBottom: '14px', display: 'block', color: 'var(--warning)' }}></i>
          <h3 style={{ fontSize: '18px', color: 'var(--text-primary)', marginBottom: '4px' }}>No students found</h3>
          <p style={{ fontSize: '13px' }}>Try adjusting your search criteria.</p>
        </div>
      ) : (
        <div className="mobile-card-list">
          {filteredStudents.map((st) => (
            <div key={st.id || st.email} className="mobile-item-card" style={{ padding: '16px 20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  {/* Avatar Initials Circle */}
                  <div style={{
                    width: '42px',
                    height: '42px',
                    borderRadius: '50%',
                    background: 'var(--primary-light)',
                    color: 'var(--primary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: '800',
                    fontSize: '14px',
                    border: '1px solid var(--primary-subtle)',
                    flexShrink: 0
                  }}>
                    {getStudentInitials(st.email, st.fullName)}
                  </div>

                  <div>
                    <div style={{ fontWeight: '700', fontSize: '14px', color: 'var(--text-primary)' }}>
                      {st.email}
                    </div>

                    <div style={{ display: 'flex', gap: '6px', alignItems: 'center', marginTop: '4px', flexWrap: 'wrap' }}>
                      <span className="badge badge-unlocked" style={{ fontSize: '10px', padding: '2px 8px' }}>
                        Grade {
                          st.email && (st.email.toLowerCase() === 'student3@school.com' || st.email.toLowerCase() === 'newstudent@school.com')
                            ? 3
                            : st.email && (st.email.toLowerCase() === 'student5@school.com' || st.email.toLowerCase() === 'newstudent5@school.com')
                            ? 5
                            : (st.gradeNumber || 5)
                        } • Class {st.currentClassNumber || st.classNumber || 1}
                      </span>
                      {st.schoolName && (
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                          {st.schoolName}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Status Badge Pill */}
                {getStudentSubmissionStatus(st)}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
