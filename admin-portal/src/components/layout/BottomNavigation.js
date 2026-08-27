import React from 'react';
import { NavLink } from 'react-router-dom';

export const BottomNavigation = () => {
  const tabs = [
    { label: 'Home', path: '/dashboard', icon: 'fa-border-all' },
    { label: 'Submissions', path: '/submissions', icon: 'fa-file-signature' },
    { label: 'College/School', path: '/chapter-approvals', icon: 'fa-school' },
    { label: 'Courses', path: '/courses', icon: 'fa-graduation-cap' },
    { label: 'Students', path: '/students', icon: 'fa-users' },
  ];

  return (
    <nav className="bottom-nav">
      {tabs.map((tab) => (
        <NavLink
          key={tab.path}
          to={tab.path}
          className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}
        >
          <i className={`fa-solid ${tab.icon}`}></i>
          <span>{tab.label}</span>
        </NavLink>
      ))}
    </nav>
  );
};
