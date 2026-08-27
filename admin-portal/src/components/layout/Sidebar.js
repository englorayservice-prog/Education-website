import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';

export const Sidebar = ({ isCollapsed, toggleCollapse, isMobileOpen, closeMobileDrawer }) => {
  const { user, logoutUser } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const mainNav = [
    { label: 'Student Submissions', path: '/submissions', icon: 'fa-file-signature' },
    { label: 'College / School', path: '/chapter-approvals', icon: 'fa-school' },
    { label: 'Courses', path: '/courses', icon: 'fa-graduation-cap' },
    { label: 'Students', path: '/students', icon: 'fa-users' },
  ];

  const sidebarClasses = [
    'sidebar',
    isCollapsed ? 'collapsed' : '',
    isMobileOpen ? 'mobile-open' : ''
  ].filter(Boolean).join(' ');

  const getUserInitials = () => {
    if (user?.fullName) {
      const parts = user.fullName.trim().split(' ');
      if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
      return user.fullName.slice(0, 2).toUpperCase();
    }
    return 'S';
  };

  return (
    <>
      {/* Dark Overlay Backdrop Behind Drawer (Reference 3 Overlay / Sheet) */}
      <div
        className={`mobile-drawer-backdrop ${isMobileOpen ? 'active' : ''}`}
        onClick={closeMobileDrawer}
      ></div>

      <aside className={sidebarClasses}>
        {/* ===================================================================
           COLLAPSED MODE (ICON SIDEBAR - REFERENCE 3 LEFT COLUMN)
           =================================================================== */}
        {isCollapsed && (
          <div className="sidebar-collapsed-container">
            {/* Logo Icon & Toggle Down Chevron */}
            <div className="collapsed-logo-wrapper" onClick={toggleCollapse} title="Expand Sidebar">
              <img src="/logo.png" alt="Logo" className="collapsed-logo" />
              <i className="fa-solid fa-chevron-down collapsed-chevron"></i>
            </div>

            {/* Navigation Icons List */}
            <div className="collapsed-nav-list">
              {mainNav.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) => `collapsed-nav-item ${isActive ? 'active' : ''}`}
                  title={item.label}
                >
                  <i className={`fa-solid ${item.icon}`}></i>
                  <span className="collapsed-dot"></span>
                </NavLink>
              ))}
            </div>

            {/* Collapsed Bottom Action Icons */}
            <div className="collapsed-bottom-list">
              <div
                className="collapsed-icon-btn purple-bg"
                onClick={() => navigate('/analytics')}
                title="Quick Access"
              >
                <i className="fa-solid fa-bolt"></i>
              </div>

              <div
                className="collapsed-icon-btn"
                onClick={() => navigate('/profile')}
                title="Settings"
              >
                <i className="fa-solid fa-gear"></i>
              </div>

              <div
                className="collapsed-profile-avatar"
                onClick={() => navigate('/profile')}
                title={user?.fullName || 'Super Admin User'}
              >
                <span>{getUserInitials()}</span>
                <span className="online-status-dot"></span>
              </div>
            </div>
          </div>
        )}

        {/* ===================================================================
           EXPANDED & MOBILE DRAWER MODE (REFERENCE 3 MIDDLE & RIGHT COLUMN)
           =================================================================== */}
        {!isCollapsed && (
          <div className="sidebar-expanded-container">
            {/* Header: Branding Logo + Admin LMS Title + Close Button */}
            <div className="sidebar-header-row">
              <NavLink to="/dashboard" className="sidebar-brand-link" onClick={closeMobileDrawer}>
                <img src="/logo.png" alt="Logo" className="brand-logo-img" />
                <span className="brand-title">Admin LMS</span>
              </NavLink>

              {/* Mobile Close Button (X in soft blue container) */}
              <button
                className="close-drawer-btn mobile-only"
                onClick={closeMobileDrawer}
                title="Close Drawer"
              >
                <i className="fa-solid fa-xmark"></i>
              </button>

              {/* Desktop Collapse Toggle Icon Button */}
              <button
                className="sidebar-collapse-btn desktop-only"
                onClick={toggleCollapse}
                title="Collapse Sidebar"
              >
                <i className="fa-solid fa-chevron-left"></i>
              </button>
            </div>

            {/* Main Scrollable Content */}
            <div className="sidebar-scroll-content">
              {/* SECTION: MAIN MENU */}
              <div className="sidebar-section-header">MAIN MENU</div>
              <div className="nav-cards-list">
                {mainNav.map((item) => (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    className={({ isActive }) => `sidebar-nav-card ${isActive ? 'active' : ''}`}
                    onClick={closeMobileDrawer}
                  >
                    <div className="nav-card-left">
                      <div className="nav-card-icon-box">
                        <i className={`fa-solid ${item.icon}`}></i>
                      </div>
                      <span className="nav-card-title">{item.label}</span>
                    </div>
                    <i className="fa-solid fa-chevron-right nav-card-arrow"></i>
                  </NavLink>
                ))}
              </div>

              {/* SECTION: QUICK ACCESS */}
              <div className="sidebar-section-header" style={{ marginTop: '20px' }}>QUICK ACCESS</div>
              <div
                className="quick-access-card"
                onClick={() => {
                  closeMobileDrawer();
                  navigate('/analytics');
                }}
              >
                <div className="quick-access-icon-box">
                  <i className="fa-solid fa-bolt"></i>
                </div>
                <div className="quick-access-info">
                  <div className="quick-access-title">Quick Access</div>
                  <div className="quick-access-subtitle">Manage and monitor all learning activities</div>
                </div>
                <i className="fa-solid fa-chevron-right nav-card-arrow"></i>
              </div>

              {/* CARD: DARK MODE TOGGLE */}
              <div className="setting-card dark-mode-card">
                <div className="setting-card-left">
                  <div className="setting-icon-box">
                    <i className="fa-solid fa-moon"></i>
                  </div>
                  <span className="setting-card-title">Dark Mode</span>
                </div>
                <label className="toggle-switch">
                  <input
                    type="checkbox"
                    checked={theme === 'dark'}
                    onChange={toggleTheme}
                  />
                  <span className="toggle-slider"></span>
                </label>
              </div>

              {/* CARD: USER PROFILE SNIPPET */}
              <div
                className="user-profile-card"
                onClick={() => {
                  closeMobileDrawer();
                  navigate('/profile');
                }}
              >
                <div className="profile-avatar-wrapper">
                  <div className="profile-avatar-circle">
                    {getUserInitials()}
                  </div>
                  <span className="profile-status-dot"></span>
                </div>
                <div className="profile-info-column">
                  <div className="profile-user-name">
                    {user?.fullName || 'Super Admin User'}
                  </div>
                  <div className="profile-user-role">
                    {user?.role === 'super_admin' ? 'SUPER ADMIN' : (user?.role === 'ROLE_TEACHER' ? 'MENTOR' : 'ADMIN')}
                  </div>
                </div>
                <i className="fa-solid fa-chevron-right nav-card-arrow"></i>
              </div>

              {/* CARD: VERSION & SERVER STATUS */}
              <div className="server-status-card">
                <div className="status-icon-box">
                  <i className="fa-solid fa-server"></i>
                </div>
                <span className="status-text">v2.4.0 • Port 3001 Active</span>
              </div>

              {/* CARD: LOGOUT BUTTON (MODAL & MOBILE DRAWER READY) */}
              <div
                className="logout-card-btn"
                onClick={() => {
                  closeMobileDrawer();
                  logoutUser();
                }}
              >
                <div className="logout-icon-box">
                  <i className="fa-solid fa-arrow-right-from-bracket"></i>
                </div>
                <span className="logout-text">Logout</span>
              </div>
            </div>
          </div>
        )}
      </aside>
    </>
  );
};
