import React, { useEffect, useState } from 'react';
import { apiService } from '../services/api';
import { useNavigate } from 'react-router-dom';

export const DashboardPage = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
    const interval = setInterval(fetchDashboardData, 5000);
    return () => clearInterval(interval);
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [statsData, submissionsData] = await Promise.all([
        apiService.getDashboardStats().catch(() => ({})),
        apiService.getSubmissions().catch(() => [])
      ]);
      setStats(statsData);
      setSubmissions(submissionsData || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickApprove = async (subId) => {
    try {
      await apiService.approveSubmission(subId, 100, 'Approved via Quick Action');
      fetchDashboardData();
    } catch (err) {
      alert('Error approving submission: ' + err.message);
    }
  };

  const pendingSubmissions = submissions.filter(s => s && s.status === 'SUBMITTED');

  return (
    <div>
      {/* Hero Banner (Reference Image 1 Style) */}
      <div className="hero-banner hero-dashboard">
        <div className="hero-content">
          <h1>Good morning, Admin 👋</h1>
          <p>Manage learning, student progress, and curriculum availability across schools.</p>
        </div>
        <div className="hero-graphic-badge">
          <i className="fa-solid fa-gauge-high"></i>
        </div>
      </div>

      {/* KPI Metrics Grid */}
      <div className="dashboard-grid">
        <div className="metric-card">
          <div className="metric-icon blue"><i className="fa-solid fa-users"></i></div>
          <div className="metric-info">
            <h3>{stats?.totalStudents ?? 4}</h3>
            <p>Total Students</p>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon green"><i className="fa-solid fa-user-check"></i></div>
          <div className="metric-info">
            <h3>{stats?.activeStudents ?? 4}</h3>
            <p>Active Students</p>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon amber"><i className="fa-solid fa-clock"></i></div>
          <div className="metric-info">
            <h3>{stats?.pendingSubmissions ?? pendingSubmissions.length}</h3>
            <p>Pending Review</p>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon green"><i className="fa-solid fa-circle-check"></i></div>
          <div className="metric-info">
            <h3>{stats?.approvedToday ?? 2}</h3>
            <p>Approved Today</p>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon red"><i className="fa-solid fa-circle-xmark"></i></div>
          <div className="metric-info">
            <h3>{stats?.rejectedToday ?? 0}</h3>
            <p>Rejected Today</p>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon purple"><i className="fa-solid fa-lock-open"></i></div>
          <div className="metric-info">
            <h3>{stats?.chaptersUnlocked ?? 8}</h3>
            <p>Unlocked Chapters</p>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon blue"><i className="fa-solid fa-graduation-cap"></i></div>
          <div className="metric-info">
            <h3>{stats?.coursesCount ?? 8}</h3>
            <p>Active Grades</p>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon green"><i className="fa-solid fa-chart-line"></i></div>
          <div className="metric-info">
            <h3>{stats?.attendancePercentage ?? 100}%</h3>
            <p>Attendance</p>
          </div>
        </div>
      </div>

      {/* Main Grid Section */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
        {/* Pending Submissions Queue */}
        <div className="panel-card" style={{ gridColumn: 'span 2' }}>
          <div className="panel-header">
            <h3 className="panel-title">
              <i className="fa-solid fa-file-arrow-up text-blue"></i> Pending Submissions Queue
            </h3>
            <span className="badge badge-pending">{pendingSubmissions.length} Pending</span>
          </div>

          {pendingSubmissions.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '36px 20px', color: 'var(--text-muted)' }}>
              <i className="fa-solid fa-circle-check" style={{ fontSize: '36px', color: 'var(--success)', marginBottom: '10px', display: 'block' }}></i>
              <div style={{ fontWeight: '600', color: 'var(--text-primary)', fontSize: '15px' }}>All caught up!</div>
              <div style={{ fontSize: '13px', marginTop: '4px' }}>All student worksheets have been reviewed and approved.</div>
            </div>
          ) : (
            <div className="mobile-card-list">
              {pendingSubmissions.map((sub) => (
                <div key={sub.id} className="mobile-item-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <div style={{ fontWeight: '700', fontSize: '14px', color: 'var(--text-primary)' }}>{sub.studentName}</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{sub.studentEmail}</div>
                    </div>
                    <span className="badge badge-unlocked">Class {sub.gradeNumber || 5}</span>
                  </div>

                  <div style={{ fontSize: '13px', fontWeight: '500', color: 'var(--text-secondary)' }}>
                    {sub.chapterTitle || 'Chapter Worksheet'}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '8px', borderTop: '1px solid var(--border-color)' }}>
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                      <i className="fa-solid fa-paperclip" style={{ marginRight: '4px' }}></i>
                      {sub.fileName ? sub.fileName.slice(0, 18) + '...' : 'Worksheet.pdf'}
                    </span>

                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button className="btn btn-success btn-sm" onClick={() => handleQuickApprove(sub.id)}>
                        <i className="fa-solid fa-check"></i> Approve
                      </button>
                      <button className="btn btn-outline btn-sm" onClick={() => navigate('/submissions')}>
                        <i className="fa-solid fa-eye"></i> View
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick Actions Panel */}
        <div className="panel-card">
          <h3 className="panel-title" style={{ marginBottom: '16px' }}>
            <i className="fa-solid fa-bolt" style={{ color: 'var(--warning)' }}></i> Quick Admin Actions
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <button className="btn btn-outline" style={{ justifyContent: 'flex-start' }} onClick={() => navigate('/submissions')}>
              <i className="fa-solid fa-file-signature" style={{ color: 'var(--primary)' }}></i> Review Worksheets
            </button>
            <button className="btn btn-outline" style={{ justifyContent: 'flex-start' }} onClick={() => navigate('/chapter-approvals')}>
              <i className="fa-solid fa-lock-open" style={{ color: 'var(--purple-accent)' }}></i> Unlock Chapters
            </button>
            <button className="btn btn-outline" style={{ justifyContent: 'flex-start' }} onClick={() => navigate('/students')}>
              <i className="fa-solid fa-users" style={{ color: 'var(--success)' }}></i> Student Roster
            </button>
            <button className="btn btn-outline" style={{ justifyContent: 'flex-start' }} onClick={() => navigate('/courses')}>
              <i className="fa-solid fa-graduation-cap" style={{ color: 'var(--info)' }}></i> View Curriculum
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
