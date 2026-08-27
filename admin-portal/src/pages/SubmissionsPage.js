import React, { useState, useEffect } from 'react';
import { apiService } from '../services/api';

export const SubmissionsPage = ({ searchFilter }) => {
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [classFilter, setClassFilter] = useState('ALL');

  // Modal State
  const [reviewerScore, setReviewerScore] = useState(100);
  const [reviewerFeedback, setReviewerFeedback] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    fetchSubmissions();
    const interval = setInterval(fetchSubmissions, 4000);
    return () => clearInterval(interval);
  }, []);

  const fetchSubmissions = async () => {
    try {
      const data = await apiService.getSubmissions();
      const map = new Map();
      (data || []).forEach(sub => {
        if (!sub) return;
        const email = (sub.studentEmail || '').toLowerCase().trim();
        if (!email) return;
        const day = sub.dayNumber || sub.dayClassId || 1;
        const gn = getStudentGradeNumber(sub);
        const key = `${email}_g${gn}_c${day}`;

        const existing = map.get(key);
        if (!existing) {
          map.set(key, { ...sub, gradeNumber: gn, dayNumber: day });
        } else {
          const isNewApproved = sub.status === 'GRADED' || sub.status === 'REVIEWED' || sub.status === 'APPROVED';
          const isExistingApproved = existing.status === 'GRADED' || existing.status === 'REVIEWED' || existing.status === 'APPROVED';

          if (isNewApproved && !isExistingApproved) {
            map.set(key, { ...sub, gradeNumber: gn, dayNumber: day });
          } else if (isNewApproved === isExistingApproved && new Date(sub.submittedAt || 0) >= new Date(existing.submittedAt || 0)) {
            map.set(key, { ...sub, gradeNumber: gn, dayNumber: day });
          }
        }
      });
      setSubmissions(Array.from(map.values()));
    } catch (err) {
      console.error('Error fetching submissions:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (sub) => {
    setSelectedSubmission(sub);
    const scoreVal = sub.quizScore !== undefined && sub.quizScore !== null 
      ? sub.quizScore 
      : (sub.score !== undefined && sub.score !== null ? sub.score : 100);
    setReviewerScore(scoreVal);
    setReviewerFeedback(sub.teacherFeedback || 'Approved! Chapter completed and next chapter unlocked.');
  };

  const handleApprove = async () => {
    if (!selectedSubmission) return;
    setActionLoading(true);
    try {
      await apiService.approveSubmission(selectedSubmission.id, reviewerScore, reviewerFeedback);
      setSelectedSubmission(null);
      fetchSubmissions();
    } catch (err) {
      alert('Error approving submission: ' + err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!selectedSubmission) return;
    setActionLoading(true);
    try {
      await apiService.rejectSubmission(selectedSubmission.id, reviewerFeedback || 'Needs correction. Please re-upload.');
      setSelectedSubmission(null);
      fetchSubmissions();
    } catch (err) {
      alert('Error rejecting submission: ' + err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const getStudentGradeNumber = (sub) => {
    const email = (sub.studentEmail || '').toLowerCase();
    if (email === 'student3@school.com' || email === 'newstudent@school.com') return 3;
    if (email === 'student5@school.com' || email === 'newstudent5@school.com') return 5;
    return sub.gradeNumber || 5;
  };

  const filteredSubmissions = submissions.filter((sub) => {
    const query = (searchFilter || '').toLowerCase();
    const matchesSearch =
      (sub.studentName || '').toLowerCase().includes(query) ||
      (sub.studentEmail || '').toLowerCase().includes(query) ||
      (sub.chapterTitle || '').toLowerCase().includes(query) ||
      (sub.fileName || '').toLowerCase().includes(query);

    const matchesStatus =
      statusFilter === 'ALL' ||
      (statusFilter === 'PENDING' && sub.status === 'SUBMITTED') ||
      (statusFilter === 'APPROVED' && (sub.status === 'GRADED' || sub.status === 'REVIEWED')) ||
      (statusFilter === 'REJECTED' && sub.status === 'REJECTED');

    const matchesClass = classFilter === 'ALL' || sub.gradeNumber.toString() === classFilter;

    return matchesSearch && matchesStatus && matchesClass;
  });

  const getStatusBadge = (status) => {
    if (status === 'SUBMITTED') return <span className="badge badge-pending"><i className="fa-solid fa-clock"></i> Pending</span>;
    if (status === 'GRADED' || status === 'REVIEWED') return <span className="badge badge-approved"><i className="fa-solid fa-check"></i> Approved</span>;
    if (status === 'REJECTED') return <span className="badge badge-rejected"><i className="fa-solid fa-xmark"></i> Rejected</span>;
    return <span className="badge badge-unlocked">{status}</span>;
  };

  return (
    <div>
      {/* Hero Banner (Reference 1 Top Left Image) */}
      <div className="hero-banner hero-submissions">
        <div className="hero-content">
          <h1>Student Submissions</h1>
          <p>Review student worksheets and submission records.</p>
        </div>
        <div className="hero-graphic-badge">
          <i className="fa-solid fa-folder-open"></i>
        </div>
      </div>

      {/* Action Bar / Refresh Sync */}
      <div style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: '16px' }}>
        <button
          className="btn btn-outline"
          onClick={fetchSubmissions}
          style={{ width: '100%', justifyContent: 'space-between', borderRadius: 'var(--radius-md)', padding: '12px 18px' }}
        >
          <span style={{ fontWeight: '600' }}>Refresh Sync</span>
          <i className="fa-solid fa-rotate-right" style={{ color: 'var(--primary)' }}></i>
        </button>
      </div>

      {/* Filter Control Bar */}
      <div className="filter-bar">
        <div style={{ flex: 1, minWidth: '140px' }}>
          <label className="form-label" style={{ marginBottom: '4px', fontSize: '11px' }}>Status</label>
          <select
            className="form-control"
            style={{ borderRadius: 'var(--radius-pill)', padding: '8px 14px' }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">All Statuses</option>
            <option value="PENDING">Pending Only</option>
            <option value="APPROVED">Approved Only</option>
            <option value="REJECTED">Rejected Only</option>
          </select>
        </div>

        <div style={{ flex: 1, minWidth: '140px' }}>
          <label className="form-label" style={{ marginBottom: '4px', fontSize: '11px' }}>Class / Grade</label>
          <select
            className="form-control"
            style={{ borderRadius: 'var(--radius-pill)', padding: '8px 14px' }}
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
          >
            <option value="ALL">All Grades</option>
            <option value="3">Grade 3</option>
            <option value="4">Grade 4</option>
            <option value="5">Grade 5</option>
          </select>
        </div>
      </div>

      {/* Submissions List Container */}
      {filteredSubmissions.length === 0 ? (
        <div className="panel-card" style={{ textAlign: 'center', padding: '48px 20px', color: 'var(--text-muted)' }}>
          <div style={{
            width: '80px',
            height: '80px',
            borderRadius: '24px',
            background: 'var(--primary-light)',
            color: 'var(--primary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '36px',
            margin: '0 auto 16px auto'
          }}>
            <i className="fa-solid fa-folder-open"></i>
          </div>
          <h3 style={{ fontSize: '18px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '6px' }}>
            No student submissions found
          </h3>
          <p style={{ fontSize: '13px', maxWidth: '320px', margin: '0 auto' }}>
            Try adjusting your filters or check back later for new worksheet uploads.
          </p>
        </div>
      ) : (
        <div className="mobile-card-list">
          {filteredSubmissions.map((sub) => (
            <div key={sub.id} className="mobile-item-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '50%',
                    background: 'var(--primary-light)',
                    color: 'var(--primary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: '700',
                    fontSize: '13px'
                  }}>
                    {sub.studentName ? sub.studentName.charAt(0).toUpperCase() : 'S'}
                  </div>
                  <div>
                    <div style={{ fontWeight: '700', fontSize: '14px', color: 'var(--text-primary)' }}>{sub.studentName}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{sub.studentEmail}</div>
                  </div>
                </div>

                {getStatusBadge(sub.status)}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-subtle)', padding: '10px 12px', borderRadius: 'var(--radius-md)' }}>
                <span className="badge badge-unlocked">
                  Grade {getStudentGradeNumber(sub)} • Class {sub.dayNumber || 1}
                </span>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                  {new Date(sub.submittedAt).toLocaleDateString()}
                </span>
              </div>

              {sub.teacherFeedback && (
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)', fontStyle: 'italic', background: 'var(--bg-card)', padding: '8px', borderLeft: '3px solid var(--primary)', borderRadius: '4px' }}>
                  "{sub.teacherFeedback}"
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '8px', borderTop: '1px solid var(--border-color)' }}>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <i className="fa-solid fa-paperclip" style={{ color: 'var(--primary)' }}></i>
                  {sub.fileName ? (sub.fileName.length > 20 ? sub.fileName.slice(0, 20) + '...' : sub.fileName) : 'Worksheet.pdf'}
                </span>

                <button className="btn btn-primary btn-sm" onClick={() => handleOpenModal(sub)}>
                  <i className="fa-solid fa-up-right-from-square"></i> Review & Approve
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Submission Review Modal */}
      {selectedSubmission && (
        <div className="modal-backdrop" onClick={() => setSelectedSubmission(null)}>
          <div className="modal-container" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3 style={{ fontSize: '17px', fontWeight: '700' }}>Review Submission</h3>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  Student: {selectedSubmission.studentName} (Grade {selectedSubmission.gradeNumber})
                </span>
              </div>
              <button className="icon-btn" onClick={() => setSelectedSubmission(null)}>
                <i className="fa-solid fa-xmark"></i>
              </button>
            </div>

            <div className="modal-body">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px', background: 'var(--bg-subtle)', padding: '14px', borderRadius: 'var(--radius-md)' }}>
                <div>
                  <div style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: '700' }}>Chapter</div>
                  <div style={{ fontWeight: '600', fontSize: '12px', marginTop: '2px' }}>{selectedSubmission.chapterTitle}</div>
                </div>
                <div>
                  <div style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: '700' }}>Topic</div>
                  <div style={{ fontWeight: '600', fontSize: '12px', marginTop: '2px' }}>{selectedSubmission.topicTitle}</div>
                </div>
              </div>

              {/* File Preview */}
              <div style={{ marginBottom: '16px' }}>
                <label className="form-label">Submitted Document</label>
                <div style={{ background: '#0F172A', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', padding: '20px', textAlign: 'center', color: '#fff' }}>
                  <i className="fa-solid fa-file-pdf" style={{ fontSize: '40px', color: '#ef4444', marginBottom: '8px' }}></i>
                  <div style={{ fontWeight: '600', fontSize: '13px' }}>{selectedSubmission.fileName}</div>
                  <a
                    href={selectedSubmission.fileUrl || '/asset/5th class/chapter 1/CLASSES COVERED.pdf'}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-outline btn-sm"
                    style={{ marginTop: '12px', color: '#fff', borderColor: 'rgba(255,255,255,0.3)' }}
                  >
                    <i className="fa-solid fa-arrow-up-right-from-square"></i> Open Document
                  </a>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Grade Score (%)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  className="form-control"
                  value={reviewerScore}
                  onChange={(e) => setReviewerScore(parseInt(e.target.value) || 0)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Reviewer Comments</label>
                <textarea
                  className="form-control"
                  rows="3"
                  placeholder="Enter feedback for student..."
                  value={reviewerFeedback}
                  onChange={(e) => setReviewerFeedback(e.target.value)}
                />
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setSelectedSubmission(null)}>
                Cancel
              </button>
              <button className="btn btn-danger" onClick={handleReject} disabled={actionLoading}>
                <i className="fa-solid fa-xmark"></i> Reject
              </button>
              <button className="btn btn-success" onClick={handleApprove} disabled={actionLoading}>
                <i className="fa-solid fa-check"></i> Approve & Unlock Next
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
