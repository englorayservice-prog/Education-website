import React, { useState, useEffect } from 'react';
import { Sidebar } from './Sidebar';
import { Navbar } from './Navbar';
import { BottomNavigation } from './BottomNavigation';

export const AdminLayout = ({ children }) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  useEffect(() => {
    if (isMobileOpen) {
      document.body.classList.add('drawer-open');
    } else {
      document.body.classList.remove('drawer-open');
    }
  }, [isMobileOpen]);

  // Keyboard shortcut listener for Alt + Shift + M (Toggle Mobile Responsive Drawer Preview)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.altKey && e.shiftKey && (e.key === 'm' || e.key === 'M')) {
        e.preventDefault();
        setIsMobileOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const toggleCollapse = () => {
    setIsCollapsed(!isCollapsed);
  };

  const openMobileDrawer = () => {
    setIsMobileOpen(true);
  };

  const closeMobileDrawer = () => {
    setIsMobileOpen(false);
  };

  return (
    <div className="admin-container">
      {/* Sidebar with Collapsed, Expanded & Overlay Sheet Drawer modes */}
      <Sidebar
        isCollapsed={isCollapsed}
        toggleCollapse={toggleCollapse}
        isMobileOpen={isMobileOpen}
        closeMobileDrawer={closeMobileDrawer}
      />

      {/* Main Content Viewport */}
      <div className={`main-content ${isCollapsed ? 'sidebar-collapsed' : ''}`}>
        <Navbar onOpenMobileDrawer={openMobileDrawer} />

        <main className="page-body">
          {children}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation */}
      <BottomNavigation />
    </div>
  );
};
