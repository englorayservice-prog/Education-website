import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { apiService, API_BASE_URL } from '../../services/api';

export const Navbar = ({ onOpenMobileDrawer }) => {
  const { user, logoutUser } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    fetchRealNotifications();
    const interval = setInterval(fetchRealNotifications, 5000);
    return () => clearInterval(interval);
  }, []);

  const fetchRealNotifications = async () => {
    try {
      const [submissions, stats] = await Promise.all([
        apiService.getSubmissions().catch(() => []),
        apiService.getDashboardStats().catch(() => ({}))
      ]);

      const realList = [];

      if (Array.isArray(submissions) && submissions.length > 0) {
        submissions.forEach((sub) => {
          if (!sub) return;
          if (sub.status === 'SUBMITTED') {
            realList.push({
              id: `sub-${sub.id}`,
              text: `New submission from ${sub.studentName} (Class ${sub.gradeNumber || 5})`,
              time: sub.submittedAt ? new Date(sub.submittedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Recently',
              type: 'info'
            });
          } else if (sub.status === 'GRADED' || sub.status === 'REVIEWED') {
            realList.push({
              id: `sub-${sub.id}`,
              text: `Submission #${sub.id} approved for ${sub.studentName}`,
              time: sub.submittedAt ? new Date(sub.submittedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Recently',
              type: 'success'
            });
          }
        });
      }

      if (stats.totalStudents !== undefined) {
        realList.push({
          id: 'sys-students',
          text: `Current DB: ${stats.totalStudents} Student(s), ${stats.chaptersUnlocked || 1} Unlocked Chapter(s)`,
          time: 'Active',
          type: 'success'
        });
      }

      setNotifications(realList);
      setUnreadCount(realList.length);
    } catch (err) {
      console.error('Error fetching notifications:', err);
    }
  };

  const handleMarkAllRead = () => {
    setUnreadCount(0);
  };

  return (
    <header className="top-navbar">
      <div className="navbar-left">
        {/* Mobile Hamburger Button */}
        <button
          className="mobile-hamburger-btn"
          onClick={onOpenMobileDrawer}
          title="Open Menu"
        >
          <i className="fa-solid fa-bars"></i>
        </button>

        {/* Mobile Brand Logo */}
        <div className="navbar-brand-mobile">
          <img src="/logo.png" alt="Engloray Logo" style={{ height: '32px' }} />
          <span style={{ fontSize: '15px', fontWeight: '800', color: 'var(--primary)' }}>Admin LMS</span>
        </div>
      </div>

      <div className="navbar-right">
        {/* Theme Switcher Button */}
        <button className="icon-btn" onClick={toggleTheme} title="Toggle Light/Dark Theme">
          <i className={`fa-solid ${theme === 'dark' ? 'fa-sun' : 'fa-moon'}`}></i>
        </button>

        {/* Notifications Dropdown */}
        <div style={{ position: 'relative' }}>
          <button
            className="icon-btn"
            onClick={() => {
              setShowNotifications(!showNotifications);
              if (!showNotifications) fetchRealNotifications();
            }}
            title="Notifications"
          >
            <i className="fa-solid fa-bell"></i>
            {unreadCount > 0 && <span className="notification-badge"></span>}
          </button>

          {showNotifications && (
            <div
              className="panel-card"
              style={{
                position: 'absolute',
                top: '48px',
                right: '0',
                width: '320px',
                padding: '16px',
                zIndex: 200,
                boxShadow: 'var(--shadow-lg)'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px', fontSize: '13px', fontWeight: '700' }}>
                <span>Real-Time Notifications</span>
                {unreadCount > 0 && (
                  <span
                    onClick={handleMarkAllRead}
                    style={{ fontSize: '11px', color: 'var(--primary)', cursor: 'pointer', fontWeight: '600' }}
                  >
                    Mark all read
                  </span>
                )}
              </div>

              {notifications.length === 0 ? (
                <div style={{ padding: '16px 0', textAlign: 'center', color: 'var(--text-muted)', fontSize: '12px' }}>
                  No new notifications.
                </div>
              ) : (
                <div style={{ maxHeight: '260px', overflowY: 'auto' }}>
                  {notifications.map((n) => (
                    <div key={n.id} style={{ padding: '8px 0', borderBottom: '1px solid var(--border-color)', fontSize: '12px' }}>
                      <div style={{ color: 'var(--text-primary)', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <i
                          className={`fa-solid ${
                            n.type === 'success' ? 'fa-circle-check' : 'fa-circle-info'
                          }`}
                          style={{ color: n.type === 'success' ? 'var(--success)' : 'var(--primary)' }}
                        ></i>
                        {n.text}
                      </div>
                      <div style={{ color: 'var(--text-muted)', fontSize: '10px', marginTop: '2px', marginLeft: '18px' }}>{n.time}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* User Profile Circle */}
        <div className="user-avatar-circle" title={user?.fullName || 'Admin'}>
          {user?.fullName ? user.fullName.charAt(0).toUpperCase() : 'A'}
        </div>

        {/* Logout Button (Desktop) */}
        <button
          className="btn btn-outline btn-sm desktop-only"
          onClick={logoutUser}
          title="Logout"
          style={{ display: 'flex' }}
        >
          <i className="fa-solid fa-arrow-right-from-bracket"></i>
          <span>Logout</span>
        </button>
      </div>
    </header>
  );
};
